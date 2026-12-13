const express = require("express");
const User = require("../models/User");

const router = express.Router();

router.post("/test-user", async (req, res) => {
  try {
    const user = await User.create({
      name: "Test User",
      email: "test@kannect.com",
      password: "test123",
      role: "student",
      department: "CSE",
      year: 3,
      bio: "Testing KANNECT user model",
    });

    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({
      message: "Failed to create test user",
      error: error.message,
    });
  }
});

module.exports = router;