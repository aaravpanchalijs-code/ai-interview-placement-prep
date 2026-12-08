const User = require("../models/User.js");

const listUsers = async (req, res) => {
  try {
    const users = await User.find().select("name email role emailVerified createdAt lastLoginAt").sort({ createdAt: -1 }).limit(500);
    return res.json({ users });
  } catch (err) {
    console.error("Admin user list error:", err.message);
    return res.status(500).json({ message: "Could not load users." });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["student", "mentor", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be student, mentor, or admin." });
    }
    if (req.params.userId === req.userId && role !== "admin") {
      return res.status(400).json({ message: "You cannot remove your own administrator role." });
    }

    const user = await User.findById(req.params.userId).select("role +activity");
    if (!user) return res.status(404).json({ message: "User not found." });
    if (user.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) return res.status(409).json({ message: "The last administrator cannot be demoted." });
    }

    user.role = role;
    user.activity.push({ type: "role_changed", device: `Role changed to ${role} by ${req.user.email}` });
    if (user.activity.length > 30) user.activity.splice(0, user.activity.length - 30);
    await user.save();
    return res.json({ message: "User role updated.", user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error("Admin role update error:", err.message);
    return res.status(500).json({ message: "Could not update user role." });
  }
};

module.exports = { listUsers, updateUserRole };
