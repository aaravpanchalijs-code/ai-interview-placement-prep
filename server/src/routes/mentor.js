const express = require("express");
const { listStudentPerformance } = require("../controllers/mentorController.js");
const { protect, requireRole } = require("../middleware/auth.js");

const router = express.Router();
router.use(protect, requireRole("mentor", "admin"));
router.get("/interviews", listStudentPerformance);

module.exports = router;
