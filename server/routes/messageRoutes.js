const express = require("express");
const Message = require("../models/Message");
const User = require("../models/User");

const router = express.Router();

// ==================== GET CONVERSATIONS ====================
// Returns only users with whom the current user has exchanged messages.

router.get("/conversations/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const messages = await Message.find({
      $or: [
        { sender: userId },
        { receiver: userId },
      ],
    }).sort({ createdAt: -1 });

    // Get the other person's ID from every message
    const otherUserIds = messages.map((message) => {
      if (String(message.sender) === String(userId)) {
        return String(message.receiver);
      }

      return String(message.sender);
    });

    // Remove duplicate user IDs
    const uniqueUserIds = [...new Set(otherUserIds)];

    // Fetch users
    const users = await User.find({
      _id: { $in: uniqueUserIds },
    }).select("name email role department year graduationYear company jobTitle");

    // Keep the same order as the latest conversation
    const orderedUsers = uniqueUserIds
      .map((id) =>
        users.find(
          (user) => String(user._id) === String(id)
        )
      )
      .filter(Boolean);

    res.status(200).json(orderedUsers);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch conversations",
      error: error.message,
    });
  }
});

// ==================== GET CHAT HISTORY ====================

router.get("/:userId/:otherUserId", async (req, res) => {
  try {
    const { userId, otherUserId } = req.params;

    const messages = await Message.find({
      $or: [
        {
          sender: userId,
          receiver: otherUserId,
        },
        {
          sender: otherUserId,
          receiver: userId,
        },
      ],
    })
      .sort({ createdAt: 1 })
      .populate("sender", "name")
      .populate("receiver", "name");

    res.status(200).json(messages);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch messages",
      error: error.message,
    });
  }
});

module.exports = router;