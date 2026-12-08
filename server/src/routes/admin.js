const express = require("express");
const { listUsers, updateUserRole } = require("../controllers/adminController.js");
const { protect, requireRole } = require("../middleware/auth.js");

const router = express.Router();
router.use(protect, requireRole("admin"));
router.get("/users", listUsers);
router.patch("/users/:userId/role", updateUserRole);

module.exports = router;
