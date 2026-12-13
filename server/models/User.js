const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["student", "faculty", "alumni", "admin"],
      default: "student",
    },

    department: {
      type: String,
      default: "",
    },

    bio: {
      type: String,
      default: "",
      maxlength: 300,
    },

    profileImage: {
      type: String,
      default: "",
    },

    // Student-specific
    year: {
      type: Number,
      min: 1,
      max: 5,
    },

    // Alumni-specific
    graduationYear: {
      type: Number,
    },

    // Alumni-specific
    company: {
      type: String,
      default: "",
      trim: true,
    },

    // Alumni-specific
    jobTitle: {
      type: String,
      default: "",
      trim: true,
    },

    // Useful for students, faculty and alumni
    skills: {
      type: [String],
      default: [],
    },

    interests: {
      type: [String],
      default: [],
    },

    // Ratings given to this user (used for student <-> alumni ratings)
    ratings: [
      {
        raterId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        score: {
          type: Number,
          min: 1,
          max: 5,
          required: true,
        },
        updatedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);