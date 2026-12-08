const jwt = require("jsonwebtoken");
const User = require("../models/User.js");

const protect = async (req, res, next) => {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.trim().split(/\s+/);
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required." });
  }
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not configured.");
    return res.status(500).json({ message: "Server configuration error." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof decoded === "string" || !decoded.userId || !decoded.sessionId) {
      return res.status(401).json({ message: "Invalid or expired token." });
    }

    const user = await User.findById(decoded.userId).select("role email emailVerified name +sessions");
    const session = user?.sessions.find((item) => item.sessionId === decoded.sessionId && item.expiresAt > new Date());
    if (!user || !session) return res.status(401).json({ message: "This session has expired or was signed out." });
    if (!user.emailVerified) return res.status(403).json({ message: "Verify your email before using this feature." });

    req.userId = user._id.toString();
    req.sessionId = decoded.sessionId;
    req.user = { id: req.userId, name: user.name, email: user.email, role: user.role };
    return next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError" || err.name === "NotBeforeError") {
      return res.status(401).json({ message: "Invalid or expired token." });
    }
    console.error("Authentication error:", err.message);
    return res.status(500).json({ message: "Could not authenticate this request." });
  }
};

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to access this resource." });
  }
  return next();
};

module.exports = { protect, requireRole };
