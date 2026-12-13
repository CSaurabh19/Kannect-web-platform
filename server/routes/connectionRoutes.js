const express = require("express");

const User = require("../models/User");
const ConnectionRequest = require("../models/ConnectionRequest");

const router = express.Router();

// ==================== SEND CONNECTION REQUEST ====================

router.post("/request", async (req, res) => {
  try {
    const { senderId, receiverId } = req.body;

    if (!senderId || !receiverId) {
      return res.status(400).json({
        message: "Sender ID and receiver ID are required",
      });
    }

    if (senderId === receiverId) {
      return res.status(400).json({
        message: "You cannot connect with yourself",
      });
    }

    const sender = await User.findById(senderId);
    const receiver = await User.findById(receiverId);

    if (!sender || !receiver) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Faculty connections are direct
    if (
      sender.role === "faculty" ||
      receiver.role === "faculty"
    ) {
      return res.status(200).json({
        message: "Direct connection allowed",
        direct: true,
      });
    }

    const existingRequest = await ConnectionRequest.findOne({
      $or: [
        {
          sender: senderId,
          receiver: receiverId,
        },
        {
          sender: receiverId,
          receiver: senderId,
        },
      ],
    });

    if (existingRequest) {
      return res.status(409).json({
        message: `Connection already exists with status: ${existingRequest.status}`,
      });
    }

    const connectionRequest =
      await ConnectionRequest.create({
        sender: senderId,
        receiver: receiverId,
      });

    res.status(201).json({
      message: "Connection request sent",
      request: connectionRequest,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to send connection request",
      error: error.message,
    });
  }
});

// ==================== GET INCOMING CONNECTION REQUESTS ====================

router.get("/incoming/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const requests = await ConnectionRequest.find({
      receiver: userId,
      status: "pending",
    })
      .populate("sender", "name email role department")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch connection requests",
      error: error.message,
    });
  }
});

// ==================== ACCEPT CONNECTION REQUEST ====================

router.patch("/accept/:requestId", async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await ConnectionRequest.findById(
      requestId
    );

    if (!request) {
      return res.status(404).json({
        message: "Connection request not found",
      });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: `Request is already ${request.status}`,
      });
    }

    request.status = "accepted";

    await request.save();

    res.status(200).json({
      message: "Connection request accepted",
      request,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to accept connection request",
      error: error.message,
    });
  }
});

// ==================== REJECT CONNECTION REQUEST ====================

router.patch("/reject/:requestId", async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await ConnectionRequest.findById(
      requestId
    );

    if (!request) {
      return res.status(404).json({
        message: "Connection request not found",
      });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: `Request is already ${request.status}`,
      });
    }

    request.status = "rejected";

    await request.save();

    res.status(200).json({
      message: "Connection request rejected",
      request,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to reject connection request",
      error: error.message,
    });
  }
});
// ==================== CHECK CONNECTION STATUS ====================

router.get("/status/:userId/:otherUserId", async (req, res) => {
  try {
    const { userId, otherUserId } = req.params;

    const user = await User.findById(userId);
    const otherUser = await User.findById(otherUserId);

    if (!user || !otherUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Faculty connections are always direct
    if (
      user.role === "faculty" ||
      otherUser.role === "faculty"
    ) {
      return res.status(200).json({
        status: "connected",
        direct: true,
      });
    }

    const request = await ConnectionRequest.findOne({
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
    });

    if (!request) {
      return res.status(200).json({
        status: "none",
        direct: false,
      });
    }

    return res.status(200).json({
      status: request.status,
      direct: false,
      requestId: request._id,
      sender: request.sender,
      receiver: request.receiver,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to check connection status",
      error: error.message,
    });
  }
});

module.exports = router;