import { useEffect } from "react";
import socket from "./socket";
import Dashboard from "./pages/Dashboard";
import { Routes, Route, Link } from "react-router-dom";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import "./App.css";

function Home() {
  return (
    <div className="landing-page">
      <div className="background-shape shape-one"></div>
<div className="background-shape shape-two"></div>
      <main className="hero">
        <div className="hero-content">

          <div className="logo">KANNECT</div>

          <p className="eyebrow">
            CONNECT • COMMUNICATE • COLLABORATE
          </p>

          <h1>
            Connect with your
            <span> community.</span>
          </h1>

          <p className="hero-description">
            A simple platform to connect, communicate and build
            meaningful relationships across your college community.
          </p>

          <div className="hero-buttons">
            <Link to="/signup">
              <button className="primary-btn">
                Create Account
              </button>
            </Link>

            <Link to="/login">
              <button className="secondary-btn">
                Sign In
              </button>
            </Link>
          </div>

        </div>
      </main>
    </div>
  );
}
function App() {
  useEffect(() => {
  const handleConnect = () => {
    console.log("SOCKET CONNECTED:", socket.id);
  };

  const handleDisconnect = () => {
    console.log("SOCKET DISCONNECTED");
  };

  const handleConnectError = (error) => {
    console.error(
      "SOCKET ERROR:",
      error.message
    );
  };

  socket.on("connect", handleConnect);
  socket.on("disconnect", handleDisconnect);
  socket.on("connect_error", handleConnectError);

  return () => {
    socket.off("connect", handleConnect);
    socket.off("disconnect", handleDisconnect);
    socket.off("connect_error", handleConnectError);
  };
}, []);
  return (
    <Routes>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}

export default App;