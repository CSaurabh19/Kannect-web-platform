const express = require("express");
const User = require("../models/User");

const router = express.Router();

const ALLOWED_RATING_ROLES = ["student", "alumni"];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function recalculateRatings(user) {
  const validRatings = Array.isArray(user.ratings) ? user.ratings : [];
  user.ratingCount = validRatings.length;

  if (validRatings.length === 0) {
    user.averageRating = 0;
    return;
  }

  const sum = validRatings.reduce((acc, item) => acc + Number(item.score || 0), 0);
  user.averageRating = Number((sum / validRatings.length).toFixed(1));
}

// ==================== GET ALL USERS (WITH OPTIONAL SEARCH & RATING SORT) ====================

router.get("/", async (req, res) => {
  try {
    const searchTerm = (req.query.search || "").trim();
    const filter = {};

    if (searchTerm) {
      filter.name = { $regex: escapeRegex(searchTerm), $options: "i" };
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ averageRating: -1, ratingCount: -1, name: 1 });

    res.status(200).json(users);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message,
    });
  }
});

// ==================== RATE A STUDENT OR ALUMNI ====================

router.post("/:targetUserId/rate", async (req, res) => {
  try {
    const { targetUserId } = req.params;
    const { raterId, score } = req.body;

    const numericScore = Number(score);
    if (!raterId) {
      return res.status(400).json({ message: "raterId is required" });
    }

    if (!Number.isInteger(numericScore) || numericScore < 1 || numericScore > 5) {
      return res.status(400).json({
        message: "Rating score must be a whole number from 1 to 5",
      });
    }

    if (String(raterId) === String(targetUserId)) {
      return res.status(400).json({
        message: "You cannot rate your own profile",
      });
    }

    const [rater, targetUser] = await Promise.all([
      User.findById(raterId).select("role name"),
      User.findById(targetUserId).select("-password"),
    ]);

    if (!rater || !targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    if (
      !ALLOWED_RATING_ROLES.includes(rater.role) ||
      !ALLOWED_RATING_ROLES.includes(targetUser.role)
    ) {
      return res.status(403).json({
        message: "Ratings are only allowed between students and alumni",
      });
    }

    if (!Array.isArray(targetUser.ratings)) {
      targetUser.ratings = [];
    }

    const existingIndex = targetUser.ratings.findIndex(
      (item) => String(item.raterId) === String(raterId)
    );

    if (existingIndex !== -1) {
      targetUser.ratings[existingIndex].score = numericScore;
      targetUser.ratings[existingIndex].updatedAt = new Date();
    } else {
      targetUser.ratings.push({
        raterId,
        score: numericScore,
        updatedAt: new Date(),
      });
    }

    recalculateRatings(targetUser);
    await targetUser.save();

    const updatedUser = targetUser.toObject();
    delete updatedUser.password;

    res.status(200).json({
      message: "Rating saved successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to submit rating",
      error: error.message,
    });
  }
});

// ==================== GET USER PROFILE ====================

router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json(user);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch profile",
      error: error.message,
    });
  }
});

// ==================== UPDATE USER PROFILE ====================

router.patch("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const {
      name,
      department,
      bio,
      year,
      graduationYear,
      company,
      jobTitle,
      skills,
      interests,
    } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (name !== undefined) {
      user.name = name.trim();
    }

    if (department !== undefined) {
      user.department = department.trim();
    }

    if (bio !== undefined) {
      user.bio = bio.trim();
    }

    if (year !== undefined) {
      user.year = year;
    }

    if (graduationYear !== undefined) {
      user.graduationYear = graduationYear;
    }

    if (company !== undefined) {
      user.company = company.trim();
    }

    if (jobTitle !== undefined) {
      user.jobTitle = jobTitle.trim();
    }

    if (skills !== undefined) {
      user.skills = skills;
    }

    if (interests !== undefined) {
      user.interests = interests;
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        bio: user.bio,
        year: user.year,
        graduationYear: user.graduationYear,
        company: user.company,
        jobTitle: user.jobTitle,
        skills: user.skills,
        interests: user.interests,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update profile",
      error: error.message,
    });
  }
});

module.exports = router;