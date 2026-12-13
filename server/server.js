const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

require("dotenv").config();

const testRoutes = require("./routes/testRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const connectionRoutes = require("./routes/connectionRoutes");
const ConnectionRequest = require("./models/ConnectionRequest");
const messageRoutes = require("./routes/messageRoutes");
const Message = require("./models/Message");
const User = require("./models/User");

const app = express();
// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(express.json());

// ==================== ROUTES ====================

app.use("/api", testRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/messages", messageRoutes);

app.get("/", (req, res) => {
  res.send("KANNECT backend is running!");
});

// ==================== HTTP SERVER ====================

const PORT = process.env.PORT || 5001;

const server = http.createServer(app);

// ==================== SOCKET.IO ====================

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// ==================== SOCKET CONNECTION ====================

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // ==================== JOIN USER ROOM ====================

  socket.on("join", (userId) => {
    if (!userId) {
      return;
    }

    socket.join(String(userId));

    console.log(
      `User ${userId} joined their private room.`
    );
  });

  // ==================== SEND MESSAGE ====================
// ==================== SEND MESSAGE ====================

socket.on("send_message", async (data) => {
  try {
    const {
      senderId,
      receiverId,
      text,
    } = data;

    if (!senderId || !receiverId || !text?.trim()) {
      return;
    }

    // ==================== CHECK USERS ====================

    const sender = await User.findById(senderId);
    const receiver = await User.findById(receiverId);

    if (!sender || !receiver) {
      socket.emit("message_error", {
        message: "User not found.",
      });
      return;
    }

    // ==================== CHECK CHAT PERMISSION ====================

    let canChat = false;

    // Any connection involving faculty is direct
    if (
      sender.role === "faculty" ||
      receiver.role === "faculty"
    ) {
      canChat = true;
    } else {
      // Student/Alumni connections require acceptance
      const connection =
        await ConnectionRequest.findOne({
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
          status: "accepted",
        });

      if (connection) {
        canChat = true;
      }
    }

    if (!canChat) {
      socket.emit("message_error", {
        message:
          "You can only chat after the connection is accepted.",
      });
      return;
    }

    // ==================== SAVE MESSAGE ====================

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      text: text.trim(),
    });

    // ==================== SEND TO RECEIVER ====================

    io.to(String(receiverId)).emit(
      "receive_message",
      message
    );

    // ==================== SEND BACK TO SENDER ====================

    io.to(String(senderId)).emit(
      "receive_message",
      message
    );

    console.log(
      `Message sent from ${senderId} to ${receiverId}`
    );
  } catch (error) {
    console.error(
      "Failed to send message:",
      error.message
    );

    socket.emit("message_error", {
      message: "Failed to send message.",
    });
  }
});
  // ==================== DISCONNECT ====================

  socket.on("disconnect", () => {
    console.log(
      "A user disconnected:",
      socket.id
    );
  });
});

// ==================== DATABASE + SERVER ====================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed:",
      error.message
    );
  });