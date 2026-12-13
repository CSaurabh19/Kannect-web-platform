const express = require("express");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const FacultyRegistry = require("../models/FacultyRegistry");
const AlumniRegistry = require("../models/AlumniRegistry");
const StudentRegistry = require("../models/StudentRegistry"); // New import

const router = express.Router();

// ==================== SIGNUP ====================

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Check if user already exists
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    // 3. Strict Registry Check
    let role = "";
    let department = "";
    let graduationYear;

    const faculty = await FacultyRegistry.findOne({ email: normalizedEmail });
    const alumni = await AlumniRegistry.findOne({ email: normalizedEmail });
    const student = await StudentRegistry.findOne({ email: normalizedEmail });

    if (faculty) {
      role = "faculty";
      department = faculty.department;
    } else if (alumni) {
      role = "alumni";
      department = alumni.department;
      graduationYear = alumni.graduationYear;
    } else if (student) {
      role = "student";
      department = student.department;
    } else {
      // Reject if not found in any registry
      return res.status(403).json({
        message: "Account can't be created. Obtain proper credentials.",
      });
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      department,
      graduationYear,
    });

    // 6. Return safe user data
    res.status(201).json({
      message: "Account created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        graduationYear: user.graduationYear,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Signup failed",
      error: error.message,
    });
  }
});

// ==================== LOGIN ====================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Find user
    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 3. Compare entered password with hashed password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 4. Return safe user data
    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        graduationYear: user.graduationYear,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
});

module.exports = router;