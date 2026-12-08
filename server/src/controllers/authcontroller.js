const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User.js");

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const normalizeEmail = (email) => email.trim().toLowerCase();
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const getRequestDetails = (req) => ({
  ipAddress: req.ip || req.socket?.remoteAddress || "",
  device: String(req.get("user-agent") || "Unknown device").slice(0, 240),
});

const validatePassword = (password) => {
  if (typeof password !== "string" || password.length < 10) return "Use at least 10 characters.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return "Include an uppercase letter, lowercase letter, number, and symbol.";
  }
  return null;
};

const sendEmail = async ({ to, subject, html }) => {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
    }
    console.info(`[Development email] To: ${to} | Subject: ${subject}\n${html}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html }),
  });
  if (!response.ok) throw new Error(`Email delivery failed (${response.status})`);
};

const createActionToken = () => crypto.randomBytes(32).toString("hex");
const getAppUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const signToken = (userId, sessionId) => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ userId, sessionId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};
const addActivity = (user, type, details) => {
  user.activity.push({ type, ...details });
  if (user.activity.length > 30) user.activity.splice(0, user.activity.length - 30);
};
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  emailVerified: user.emailVerified,
});

const issueVerification = async (user) => {
  const token = createActionToken();
  user.emailVerificationTokenHash = hashToken(token);
  user.emailVerificationExpiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
  await user.save();
  const url = `${getAppUrl()}/verify-email?token=${token}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your MockInterview account",
    html: `<p>Hi ${user.name},</p><p><a href="${url}">Verify your email address</a>. This link expires in 24 hours.</p>`,
  });
  return process.env.NODE_ENV === "production" ? undefined : url;
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name.trim() || !email.trim()) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ message: passwordError });

    const normalizedEmail = normalizeEmail(email);
    const exists = await User.exists({ email: normalizedEmail });
    if (exists) return res.status(409).json({ message: "An account with this email already exists." });

    const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: "student" });
    const verificationUrl = await issueVerification(user);
    return res.status(201).json({
      message: "Account created. Verify your email before signing in.",
      verificationRequired: true,
      ...(verificationUrl ? { verificationUrl } : {}),
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    console.error("Registration error:", err.message);
    return res.status(500).json({ message: "Could not create your account. Please try again." });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const token = String(req.body.token || req.query.token || "");
    if (!token) return res.status(400).json({ message: "Verification token is required." });
    const user = await User.findOne({
      emailVerificationTokenHash: hashToken(token),
      emailVerificationExpiresAt: { $gt: new Date() },
    }).select("+emailVerificationTokenHash +emailVerificationExpiresAt +activity");
    if (!user) return res.status(400).json({ message: "This verification link is invalid or expired." });

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    addActivity(user, "email_verified", getRequestDetails(req));
    await user.save();
    return res.json({ message: "Email verified. You can now sign in." });
  } catch (err) {
    console.error("Email verification error:", err.message);
    return res.status(500).json({ message: "Could not verify your email." });
  }
};

const resendVerification = async (req, res) => {
  try {
    const normalizedEmail = typeof req.body.email === "string" ? normalizeEmail(req.body.email) : "";
    const user = await User.findOne({ email: normalizedEmail });
    let verificationUrl;
    if (user && !user.emailVerified) verificationUrl = await issueVerification(user);
    return res.json({
      message: "If the account needs verification, a new link has been sent.",
      ...(verificationUrl ? { verificationUrl } : {}),
    });
  } catch (err) {
    console.error("Resend verification error:", err.message);
    return res.status(500).json({ message: "Could not resend the verification email." });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    const user = await User.findOne({ email: normalizeEmail(email) })
      .select("+password +failedLoginAttempts +lockUntil +sessions +activity");
    if (!user) return res.status(401).json({ message: "Invalid email or password." });

    const details = getRequestDetails(req);
    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        message: "Your account is temporarily locked after several failed sign-in attempts.",
        retryAfterSeconds: Math.ceil((user.lockUntil.getTime() - Date.now()) / 1000),
      });
    }
    if (user.lockUntil && user.lockUntil <= new Date()) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
    }

    if (!(await user.comparePassword(password))) {
      user.failedLoginAttempts += 1;
      addActivity(user, "login_failed", details);
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      await user.save();
      return res.status(user.lockUntil ? 423 : 401).json({
        message: user.lockUntil ? "Too many attempts. Your account is locked for 15 minutes." : "Invalid email or password.",
      });
    }

    if (!user.emailVerified) {
      const verificationUrl = await issueVerification(user);
      return res.status(403).json({
        message: "Verify your email before signing in.",
        code: "EMAIL_NOT_VERIFIED",
        ...(verificationUrl ? { verificationUrl } : {}),
      });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    const sessionId = crypto.randomUUID();
    const existingDevices = user.activity.filter((entry) => entry.type === "login").map((entry) => entry.device);
    const isNewDevice = existingDevices.length > 0 && !existingDevices.includes(details.device);
    user.sessions = user.sessions.filter((session) => session.expiresAt > now);
    user.sessions.push({ sessionId, device: details.device, ipAddress: details.ipAddress, createdAt: now, expiresAt });
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLoginAt = now;
    addActivity(user, "login", details);
    await user.save();

    if (isNewDevice && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
      sendEmail({ to: user.email, subject: "New sign-in to your account", html: `<p>A new sign-in was detected from ${details.device}.</p>` })
        .catch((err) => console.error("Security alert email failed:", err.message));
    }

    return res.json({ token: signToken(user._id.toString(), sessionId), user: publicUser(user) });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ message: "Could not sign in. Please try again." });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password -sessions -activity");
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Get profile error:", err.message);
    return res.status(500).json({ message: "Could not load your profile." });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = typeof req.body.email === "string" ? normalizeEmail(req.body.email) : "";
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordResetTokenHash +passwordResetExpiresAt");
    let resetUrl;
    if (user) {
      const token = createActionToken();
      user.passwordResetTokenHash = hashToken(token);
      user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
      await user.save();
      resetUrl = `${getAppUrl()}/reset-password?token=${token}`;
      await sendEmail({
        to: user.email,
        subject: "Reset your MockInterview password",
        html: `<p><a href="${resetUrl}">Choose a new password</a>. This link expires in 30 minutes. If you didn't request this, ignore this email.</p>`,
      });
    }
    return res.json({
      message: "If an account exists for that email, password reset instructions have been sent.",
      ...(resetUrl && process.env.NODE_ENV !== "production" ? { resetUrl } : {}),
    });
  } catch (err) {
    console.error("Password reset request error:", err.message);
    return res.status(500).json({ message: "Could not send password reset instructions." });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    const passwordError = validatePassword(password);
    if (!token || passwordError) return res.status(400).json({ message: passwordError || "Reset token is required." });
    const user = await User.findOne({
      passwordResetTokenHash: hashToken(token),
      passwordResetExpiresAt: { $gt: new Date() },
    }).select("+password +passwordResetTokenHash +passwordResetExpiresAt +sessions +activity");
    if (!user) return res.status(400).json({ message: "This password reset link is invalid or expired." });

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.sessions = [];
    addActivity(user, "password_reset", getRequestDetails(req));
    await user.save();
    return res.json({ message: "Password updated. Sign in with your new password." });
  } catch (err) {
    console.error("Password reset error:", err.message);
    return res.status(500).json({ message: "Could not reset your password." });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const passwordError = validatePassword(newPassword);
    if (!currentPassword || passwordError) return res.status(400).json({ message: passwordError || "Current password is required." });
    const user = await User.findById(req.userId).select("+password +sessions +activity");
    if (!user || !(await user.comparePassword(currentPassword))) return res.status(400).json({ message: "Current password is incorrect." });

    user.password = newPassword;
    user.sessions = user.sessions.filter((session) => session.sessionId === req.sessionId);
    addActivity(user, "password_reset", getRequestDetails(req));
    await user.save();
    return res.json({ message: "Password changed. Other active sessions have been signed out." });
  } catch (err) {
    console.error("Password change error:", err.message);
    return res.status(500).json({ message: "Could not change your password." });
  }
};

const logout = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("+sessions +activity");
    if (user) {
      user.sessions = user.sessions.filter((session) => session.sessionId !== req.sessionId);
      addActivity(user, "logout", getRequestDetails(req));
      await user.save();
    }
    return res.json({ message: "Signed out." });
  } catch (err) {
    console.error("Logout error:", err.message);
    return res.status(500).json({ message: "Could not sign out." });
  }
};

const listSessions = async (req, res) => {
  const user = await User.findById(req.userId).select("+sessions");
  if (!user) return res.status(404).json({ message: "User not found." });
  return res.json({ sessions: user.sessions.map((session) => ({ ...session.toObject(), current: session.sessionId === req.sessionId })) });
};

const revokeSession = async (req, res) => {
  const user = await User.findById(req.userId).select("+sessions");
  if (!user) return res.status(404).json({ message: "User not found." });
  const initialLength = user.sessions.length;
  user.sessions = user.sessions.filter((session) => session.sessionId !== req.params.sessionId);
  if (user.sessions.length === initialLength) return res.status(404).json({ message: "Session not found." });
  await user.save();
  return res.json({ message: "Session revoked." });
};

const listActivity = async (req, res) => {
  const user = await User.findById(req.userId).select("+activity");
  if (!user) return res.status(404).json({ message: "User not found." });
  return res.json({ activity: [...user.activity].reverse() });
};

module.exports = {
  register,
  login,
  getMe,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  logout,
  listSessions,
  revokeSession,
  listActivity,
};
