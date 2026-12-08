require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User.js");

const run = async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD before creating an admin.");
  }
  if (ADMIN_PASSWORD.length < 10 || !/[A-Z]/.test(ADMIN_PASSWORD) || !/[a-z]/.test(ADMIN_PASSWORD) || !/\d/.test(ADMIN_PASSWORD) || !/[^A-Za-z0-9]/.test(ADMIN_PASSWORD)) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters and include uppercase, lowercase, number, and symbol characters.");
  }

  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const user = await User.findOne({ email }).select("+password");
  if (user) {
    user.name = ADMIN_NAME.trim();
    user.password = ADMIN_PASSWORD;
    user.role = "admin";
    user.emailVerified = true;
    await user.save();
    console.log(`Administrator updated for ${email}`);
  } else {
    await User.create({ name: ADMIN_NAME.trim(), email, password: ADMIN_PASSWORD, role: "admin", emailVerified: true });
    console.log(`Administrator created for ${email}`);
  }
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
