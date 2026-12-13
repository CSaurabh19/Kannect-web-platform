const mongoose = require("mongoose");

const studentRegistrySchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  department: {
    type: String,
    default: "",
  },
  enrollmentYear: {
    type: Number,
  }
});

module.exports = mongoose.model("StudentRegistry", studentRegistrySchema);