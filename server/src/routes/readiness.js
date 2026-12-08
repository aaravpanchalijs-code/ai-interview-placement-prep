const express = require("express");
const { getReadiness } = require("../controllers/readinessController.js");
const { protect } = require("../middleware/auth.js");

const router = express.Router();
router.get("/", protect, getReadiness);

module.exports = router;
