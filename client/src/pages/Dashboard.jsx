import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import socket from "../socket";

function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const [activeSection, setActiveSection] = useState("home");

  const [profile, setProfile] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: "",
    department: "",
    bio: "",
    year: "",
    graduationYear: "",
    company: "",
    jobTitle: "",
    skills: "",
    interests: "",
  });

  const [users, setUsers] = useState([]);
  const [connectionStatuses, setConnectionStatuses] = useState({});
  const [connectionRequests, setConnectionRequests] = useState([]);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ==================== CHAT STATE ====================

  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");

  // Only people with whom a message has been exchanged
  const [conversationUsers, setConversationUsers] = useState([]);

  // Search inputs
  const [studentSearch, setStudentSearch] = useState("");
  const [alumniSearch, setAlumniSearch] = useState("");

  // ==================== PROFILE CHANGE ====================

  const handleProfileChange = (e) => {
    setProfileForm({
      ...profileForm,
      [e.target.name]: e.target.value,
    });
  };

  // ==================== SAVE PROFILE ====================

  const handleSaveProfile = async () => {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `http://localhost:5001/api/users/${String(user.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: profileForm.name,
            department: profileForm.department,
            bio: profileForm.bio,

            year: profileForm.year ? Number(profileForm.year) : undefined,

            graduationYear: profileForm.graduationYear
              ? Number(profileForm.graduationYear)
              : undefined,

            company: profileForm.company,
            jobTitle: profileForm.jobTitle,

            skills: profileForm.skills
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean),

            interests: profileForm.interests
              .split(",")
              .map((interest) => interest.trim())
              .filter(Boolean),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to update profile.");
        return;
      }

      setProfile(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      setIsEditingProfile(false);
      setMessage("Profile updated successfully.");
    } catch (error) {
      setError("Unable to update profile.");
    }
  };

  // ==================== FETCH USERS ====================

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch("http://localhost:5001/api/users");
        const data = await response.json();

        if (!response.ok) {
          setError("Failed to load users.");
          return;
        }

        setUsers(data);
      } catch (error) {
        setError("Unable to connect to the server.");
      }
    };

    fetchUsers();
  }, []);

  // ==================== FETCH PROFILE ====================

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const fetchProfile = async () => {
      try {
        const response = await fetch(
          `http://localhost:5001/api/users/${String(user.id)}`
        );

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load profile.");
          return;
        }

        setProfile(data);

        setProfileForm({
          name: data.name || "",
          department: data.department || "",
          bio: data.bio || "",
          year: data.year || "",
          graduationYear: data.graduationYear || "",
          company: data.company || "",
          jobTitle: data.jobTitle || "",
          skills: data.skills?.join(", ") || "",
          interests: data.interests?.join(", ") || "",
        });
      } catch (error) {
        setError("Unable to load profile.");
      }
    };

    fetchProfile();
  }, [user?.id]);

  // ==================== FETCH CONVERSATIONS ====================

  const fetchConversations = async () => {
    try {
      if (!user?.id) {
        return;
      }

      const response = await fetch(
        `http://localhost:5001/api/messages/conversations/${String(user.id)}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(data.message || "Failed to load conversations.");
        return;
      }

      setConversationUsers(data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  };

  // Load conversations whenever Messages section is opened
  useEffect(() => {
    if (activeSection === "messages" && user?.id) {
      fetchConversations();
    }
  }, [activeSection, user?.id]);

  // ==================== LOAD CONNECTION REQUESTS ====================

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const fetchConnectionRequests = async () => {
      try {
        const response = await fetch(
          `http://localhost:5001/api/connections/incoming/${String(user.id)}`
        );

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load connection requests.");
          return;
        }

        setConnectionRequests(data);
      } catch (error) {
        setError("Unable to load connection requests.");
      }
    };

    fetchConnectionRequests();
  }, [user?.id]);

  // ==================== JOIN SOCKET ROOM ====================

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    socket.emit("join", String(user.id));
    console.log("Joined Socket.IO room for user:", String(user.id));
  }, [user?.id]);

  // ==================== RECEIVE MESSAGES ====================

  useEffect(() => {
    const handleReceiveMessage = (newMessage) => {
      setChatMessages((previous) => [...previous, newMessage]);
      fetchConversations();
    };

    socket.on("receive_message", handleReceiveMessage);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
    };
  }, []);

  // ==================== MESSAGE ERROR ====================

  useEffect(() => {
    const handleMessageError = (data) => {
      setError(data.message || "Message could not be sent.");
    };

    socket.on("message_error", handleMessageError);

    return () => {
      socket.off("message_error", handleMessageError);
    };
  }, []);

  // ==================== LOAD CHAT HISTORY ====================

  useEffect(() => {
    if (!selectedChat || !user?.id) {
      setChatMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        const response = await fetch(
          `http://localhost:5001/api/messages/${String(user.id)}/${String(
            selectedChat._id
          )}`
        );

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load messages.");
          return;
        }

        setChatMessages(data);
      } catch (error) {
        setError("Unable to load messages.");
      }
    };

    fetchMessages();
  }, [selectedChat, user?.id]);

  // ==================== FETCH CONNECTION STATUSES ====================

  useEffect(() => {
    if (!user?.id || users.length === 0) {
      return;
    }

    const fetchConnectionStatuses = async () => {
      const statuses = {};

      for (const person of users) {
        if (String(person._id) === String(user.id)) {
          continue;
        }

        try {
          const response = await fetch(
            `http://localhost:5001/api/connections/status/${String(
              user.id
            )}/${String(person._id)}`
          );

          const data = await response.json();

          if (response.ok) {
            statuses[String(person._id)] = data;
          }
        } catch (error) {
          console.error("Failed to fetch connection status:", error);
        }
      }

      setConnectionStatuses(statuses);
    };

    fetchConnectionStatuses();
  }, [users, user?.id]);

  // ==================== LOGOUT ====================

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  // ==================== CONNECT ====================

  const handleConnect = async (person) => {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "http://localhost:5001/api/connections/request",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            senderId: String(user.id),
            receiverId: String(person._id),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Connection failed.");
        return;
      }

      if (data.direct) {
        setConnectionStatuses((previous) => ({
          ...previous,
          [String(person._id)]: {
            status: "connected",
            direct: true,
          },
        }));

        setMessage(`You can connect directly with ${person.name}.`);
        return;
      }

      setConnectionStatuses((previous) => ({
        ...previous,
        [String(person._id)]: {
          status: "pending",
          direct: false,
        },
      }));

      setMessage(`Connection request sent to ${person.name}.`);
    } catch (error) {
      setError("Unable to connect to the server.");
    }
  };

  // ==================== ACCEPT REQUEST ====================

  const handleAcceptRequest = async (requestId) => {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `http://localhost:5001/api/connections/accept/${requestId}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to accept request.");
        return;
      }

      const acceptedRequest = connectionRequests.find(
        (request) => String(request._id) === String(requestId)
      );

      const senderId = acceptedRequest?.sender?._id;

      if (senderId) {
        setConnectionStatuses((previous) => ({
          ...previous,
          [String(senderId)]: {
            status: "accepted",
            direct: false,
          },
        }));
      }

      setConnectionRequests((previous) =>
        previous.filter((request) => String(request._id) !== String(requestId))
      );

      setMessage("Connection request accepted.");
    } catch (error) {
      setError("Unable to connect to the server.");
    }
  };

  // ==================== REJECT REQUEST ====================

  const handleRejectRequest = async (requestId) => {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `http://localhost:5001/api/connections/reject/${requestId}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to reject request.");
        return;
      }

      setConnectionRequests((previous) =>
        previous.filter((request) => String(request._id) !== String(requestId))
      );

      setMessage("Connection request rejected.");
    } catch (error) {
      setError("Unable to connect to the server.");
    }
  };

  // ==================== SEND MESSAGE ====================

  const handleSendMessage = () => {
    if (!selectedChat || !chatText.trim() || !user?.id) {
      return;
    }

    setError("");

    socket.emit("send_message", {
      senderId: String(user.id),
      receiverId: String(selectedChat._id),
      text: chatText.trim(),
    });

    setConversationUsers((previous) => {
      const alreadyExists = previous.some(
        (person) => String(person._id) === String(selectedChat._id)
      );

      if (alreadyExists) {
        return previous;
      }

      return [selectedChat, ...previous];
    });

    setChatText("");
  };

  // ==================== RATE STUDENT OR ALUMNI ====================

  const handleRateUser = async (targetUser, score) => {
    setError("");
    setMessage("");

    const numericScore = Number(score);
    if (!user?.id || !numericScore) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5001/api/users/${String(targetUser._id)}/rate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            raterId: String(user.id),
            score: numericScore,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to submit rating.");
        return;
      }

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          String(item._id) === String(targetUser._id)
            ? { ...item, ...data.user }
            : item
        )
      );

      setMessage(`You rated ${targetUser.name} ${numericScore}/5.`);
    } catch (err) {
      setError("Unable to submit rating.");
    }
  };

  // Show rating ONLY for student/alumni when averageRating >= 4
  const canDisplayRating = (person) => {
    const isEligibleRole =
      person.role === "student" || person.role === "alumni";
    const avg = Number(person.averageRating || 0);
    const count = Number(person.ratingCount || 0);
    return isEligibleRole && count > 0 && avg >= 4;
  };

  // Higher-rated users appear first when searching names
  const sortByRatingDesc = (list) => {
    return [...list].sort((a, b) => {
      const avgDiff =
        Number(b.averageRating || 0) - Number(a.averageRating || 0);
      if (avgDiff !== 0) return avgDiff;

      const countDiff =
        Number(b.ratingCount || 0) - Number(a.ratingCount || 0);
      if (countDiff !== 0) return countDiff;

      return (a.name || "").localeCompare(b.name || "");
    });
  };

  // ==================== USER GROUPS ====================

  const students = users.filter(
    (person) =>
      person.role === "student" && String(person._id) !== String(user?.id)
  );

  const faculty = users.filter(
    (person) =>
      person.role === "faculty" && String(person._id) !== String(user?.id)
  );

  const alumni = users.filter(
    (person) =>
      person.role === "alumni" && String(person._id) !== String(user?.id)
  );

  // ==================== FILTER & RANK STUDENTS / ALUMNI ====================

  const filteredStudents = sortByRatingDesc(
    students.filter((person) =>
      person.name?.toLowerCase().includes(studentSearch.toLowerCase())
    )
  );

  const filteredAlumni = sortByRatingDesc(
    alumni.filter((person) =>
      person.name?.toLowerCase().includes(alumniSearch.toLowerCase())
    )
  );

  // ==================== RENDER USERS ====================

  const renderUsers = (userList) => {
    if (userList.length === 0) {
      return <p className="section-description">No users found.</p>;
    }

    const canCurrentUserRate =
      user?.role === "student" || user?.role === "alumni";

    return (
      <div className="people-grid">
        {userList.map((person) => {
          const connection = connectionStatuses[String(person._id)];

          const isDirect =
            user?.role === "faculty" || person.role === "faculty";
          const isConnected =
            connection?.status === "connected" ||
            connection?.status === "accepted";
          const isPending = connection?.status === "pending";

          const showRating = canDisplayRating(person);
          const canRateThisPerson =
            canCurrentUserRate &&
            (person.role === "student" || person.role === "alumni") &&
            String(person._id) !== String(user?.id);

          const existingMyRating =
            person.ratings?.find(
              (r) => String(r.raterId) === String(user?.id)
            )?.score || "";

          return (
            <div className="person-card" key={person._id}>
              <div className="person-avatar">
                {person.name?.charAt(0).toUpperCase()}
              </div>

              <div className="person-info">
                <h3>{person.name}</h3>
                <p className="person-role">{person.role}</p>
                {person.department && <p>{person.department}</p>}
                {person.bio && <p>{person.bio}</p>}
                {showRating && (
                  <p className="student-rating">
                    ★ {Number(person.averageRating).toFixed(1)} / 5 (
                    {person.ratingCount})
                  </p>
                )}
              </div>

              <div className="person-actions">
                {!isDirect && !isConnected && (
                  <button
                    className="connect-btn"
                    onClick={() => handleConnect(person)}
                    disabled={isPending}
                  >
                    {isPending ? "Request Sent" : "Connect"}
                  </button>
                )}

                {!isDirect && isConnected && (
                  <button className="secondary-btn" disabled>
                    Connected
                  </button>
                )}

                {(isDirect || isConnected) && (
                  <button
                    className="connect-btn"
                    onClick={() => {
                      setSelectedChat(person);
                      setActiveSection("messages");
                    }}
                  >
                    Message
                  </button>
                )}

                {canRateThisPerson && (
                  <select
                    aria-label={`Rate ${person.name}`}
                    value={existingMyRating}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleRateUser(person, e.target.value);
                      }
                    }}
                  >
                    <option value="">Rate (1–5)</option>
                    <option value="5">5 ★</option>
                    <option value="4">4 ★</option>
                    <option value="3">3 ★</option>
                    <option value="2">2 ★</option>
                    <option value="1">1 ★</option>
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ==================== RENDER STUDENTS ====================

  const renderStudents = (studentList) => {
    if (studentList.length === 0) {
      return (
        <div className="empty-state">
          <h3>No students found</h3>
          <p>Try searching with a different name.</p>
        </div>
      );
    }

    const canCurrentUserRate =
      user?.role === "student" || user?.role === "alumni";

    return (
      <div className="people-grid">
        {studentList.map((person) => {
          const connection = connectionStatuses[String(person._id)];

          const isDirect =
            user?.role === "faculty" || person.role === "faculty";
          const isConnected =
            connection?.status === "connected" ||
            connection?.status === "accepted";
          const isPending = connection?.status === "pending";

          let yearText = "Year not added";
          if (person.year) {
            if (person.year === 1) yearText = "1st Year";
            else if (person.year === 2) yearText = "2nd Year";
            else if (person.year === 3) yearText = "3rd Year";
            else yearText = `${person.year}th Year`;
          }

          const departmentText = person.department || "Branch not added";

          const showRating = canDisplayRating(person);
          const canRateThisPerson =
            canCurrentUserRate &&
            (person.role === "student" || person.role === "alumni") &&
            String(person._id) !== String(user?.id);

          const existingMyRating =
            person.ratings?.find(
              (r) => String(r.raterId) === String(user?.id)
            )?.score || "";

          return (
            <div className="person-card student-person-card" key={person._id}>
              <div className="person-avatar">
                {person.name?.charAt(0).toUpperCase()}
              </div>

              <div className="person-info">
                <h3>{person.name}</h3>
                <p>
                  {yearText} • {departmentText}
                </p>
                {showRating && (
                  <p className="student-rating">
                    ★ {Number(person.averageRating).toFixed(1)} / 5 (
                    {person.ratingCount})
                  </p>
                )}
              </div>

              <div className="person-actions">
                {!isDirect && !isConnected && (
                  <button
                    className="connect-btn"
                    onClick={() => handleConnect(person)}
                    disabled={isPending}
                  >
                    {isPending ? "Request Sent" : "Connect"}
                  </button>
                )}

                {!isDirect && isConnected && (
                  <button className="secondary-btn" disabled>
                    Connected
                  </button>
                )}

                {(isDirect || isConnected) && (
                  <button
                    className="connect-btn"
                    onClick={() => {
                      setSelectedChat(person);
                      setActiveSection("messages");
                    }}
                  >
                    Message
                  </button>
                )}

                {canRateThisPerson && (
                  <select
                    aria-label={`Rate ${person.name}`}
                    value={existingMyRating}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleRateUser(person, e.target.value);
                      }
                    }}
                  >
                    <option value="">Rate (1–5)</option>
                    <option value="5">5 ★</option>
                    <option value="4">4 ★</option>
                    <option value="3">3 ★</option>
                    <option value="2">2 ★</option>
                    <option value="1">1 ★</option>
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ==================== DASHBOARD ====================

  return (
    <div className="dashboard-layout">
      {/* ==================== SIDEBAR ==================== */}

      <aside className="sidebar">
        <div className="dashboard-logo">KANNECT</div>

        <nav className="sidebar-nav">
          <button
            className={activeSection === "home" ? "active" : ""}
            onClick={() => setActiveSection("home")}
          >
            Home
          </button>

          <button
            className={activeSection === "students" ? "active" : ""}
            onClick={() => setActiveSection("students")}
          >
            Students
          </button>

          <button
            className={activeSection === "faculty" ? "active" : ""}
            onClick={() => setActiveSection("faculty")}
          >
            Faculty
          </button>

          <button
            className={activeSection === "alumni" ? "active" : ""}
            onClick={() => setActiveSection("alumni")}
          >
            Alumni
          </button>

          <button
            className={activeSection === "requests" ? "active" : ""}
            onClick={() => setActiveSection("requests")}
          >
            Connection Requests
            {connectionRequests.length > 0 && (
              <span className="request-count">{connectionRequests.length}</span>
            )}
          </button>

          <button
            className={activeSection === "messages" ? "active" : ""}
            onClick={() => setActiveSection("messages")}
          >
            Messages
          </button>

          <button
            className={activeSection === "profile" ? "active" : ""}
            onClick={() => setActiveSection("profile")}
          >
            Profile
          </button>
        </nav>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* ==================== MAIN CONTENT ==================== */}

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-eyebrow">YOUR COMMUNITY</p>
            <h1>Welcome, {user?.name}</h1>
          </div>

          <div className="user-badge">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
        </header>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-success">{message}</p>}

        {/* ==================== HOME ==================== */}

        {activeSection === "home" && (
          <section className="dashboard-section">
            <div className="welcome-card">
              <p className="card-label">KANNECT</p>
              <h2>Connect with your college community.</h2>
              <p>
                Find students, faculty and alumni and start meaningful
                conversations.
              </p>
            </div>

            <div className="dashboard-cards">
              <div
                className="dashboard-card"
                onClick={() => setActiveSection("students")}
              >
                <div className="dashboard-card-icon">S</div>
                <h3>Students</h3>
                <p>{students.length} registered</p>
              </div>

              <div
                className="dashboard-card"
                onClick={() => setActiveSection("faculty")}
              >
                <div className="dashboard-card-icon">F</div>
                <h3>Faculty</h3>
                <p>{faculty.length} registered</p>
              </div>

              <div
                className="dashboard-card"
                onClick={() => setActiveSection("alumni")}
              >
                <div className="dashboard-card-icon">A</div>
                <h3>Alumni</h3>
                <p>{alumni.length} registered</p>
              </div>

              <div
                className="dashboard-card"
                onClick={() => setActiveSection("messages")}
              >
                <div className="dashboard-card-icon">M</div>
                <h3>Messages</h3>
                <p>Your conversations</p>
              </div>
            </div>
          </section>
        )}

        {/* ==================== STUDENTS ==================== */}

        {activeSection === "students" && (
          <section className="dashboard-section">
            <h2>Students</h2>
            <p className="section-description">
              Find and connect with other students.
            </p>

            <div className="student-search">
              <input
                type="text"
                placeholder="Search students by name..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>

            {renderStudents(filteredStudents)}
          </section>
        )}

        {/* ==================== FACULTY ==================== */}

        {activeSection === "faculty" && (
          <section className="dashboard-section">
            <h2>Faculty</h2>
            <p className="section-description">
              Find faculty members and connect directly.
            </p>

            {renderUsers(faculty)}
          </section>
        )}

        {/* ==================== ALUMNI ==================== */}

        {activeSection === "alumni" && (
          <section className="dashboard-section">
            <h2>Alumni</h2>
            <p className="section-description">
              Discover alumni and build connections.
            </p>

            <div className="student-search">
              <input
                type="text"
                placeholder="Search alumni by name..."
                value={alumniSearch}
                onChange={(e) => setAlumniSearch(e.target.value)}
              />
            </div>

            {renderUsers(filteredAlumni)}
          </section>
        )}

        {/* ==================== CONNECTION REQUESTS ==================== */}

        {activeSection === "requests" && (
          <section className="dashboard-section">
            <h2>Connection Requests</h2>
            <p className="section-description">
              Manage people who want to connect with you.
            </p>

            {connectionRequests.length === 0 ? (
              <div className="empty-state">
                <h3>No pending requests</h3>
                <p>You don't have any connection requests right now.</p>
              </div>
            ) : (
              <div className="people-grid">
                {connectionRequests.map((request) => (
                  <div className="person-card" key={request._id}>
                    <div className="person-avatar">
                      {request.sender?.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="person-info">
                      <h3>{request.sender?.name}</h3>
                      <p className="person-role">{request.sender?.role}</p>
                      {request.sender?.department && (
                        <p>{request.sender.department}</p>
                      )}
                    </div>

                    <div className="person-actions">
                      <button
                        className="connect-btn"
                        onClick={() => handleAcceptRequest(request._id)}
                      >
                        Accept
                      </button>

                      <button
                        className="secondary-btn"
                        onClick={() => handleRejectRequest(request._id)}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ==================== MESSAGES ==================== */}

        {activeSection === "messages" && (
          <section className="dashboard-section">
            <h2>Messages</h2>
            <p className="section-description">
              Chat with people in your KANNECT community.
            </p>

            <div className="chat-layout">
              {/* ==================== CONVERSATION LIST ==================== */}

              <div className="chat-users">
                <h3>People</h3>

                {conversationUsers.length === 0 ? (
                  <div className="no-conversations">
                    <p>No conversations yet.</p>
                    <span>
                      Start a conversation from the Students, Faculty, or
                      Alumni section.
                    </span>
                  </div>
                ) : (
                  conversationUsers.map((person) => (
                    <button
                      key={person._id}
                      className={
                        selectedChat?._id === person._id
                          ? "chat-user active"
                          : "chat-user"
                      }
                      onClick={() => setSelectedChat(person)}
                    >
                      <div className="chat-user-avatar">
                        {person.name?.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{person.name}</strong>
                        <span>{person.role}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* ==================== CHAT WINDOW ==================== */}

              <div className="chat-window">
                {!selectedChat ? (
                  <div className="chat-empty">
                    <p>Select a conversation to start chatting.</p>
                  </div>
                ) : (
                  <>
                    <div className="chat-header">
                      <div>
                        <h3>{selectedChat.name}</h3>
                        <span>{selectedChat.role}</span>
                      </div>
                    </div>

                    <div className="chat-messages">
                      {chatMessages.length === 0 ? (
                        <p className="chat-no-messages">
                          No messages yet. Start the conversation.
                        </p>
                      ) : (
                        chatMessages.map((msg, index) => {
                          const senderId =
                            typeof msg.sender === "object"
                              ? msg.sender?._id
                              : msg.sender;

                          const isSentByMe =
                            String(senderId) === String(user?.id);

                          return (
                            <div
                              key={msg._id || index}
                              className={
                                isSentByMe
                                  ? "message-bubble sent"
                                  : "message-bubble received"
                              }
                            >
                              <p>{msg.text}</p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="chat-input-area">
                      <input
                        type="text"
                        placeholder={`Message ${selectedChat.name}...`}
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleSendMessage();
                          }
                        }}
                      />
                      <button
                        className="connect-btn"
                        onClick={handleSendMessage}
                      >
                        Send
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ==================== PROFILE ==================== */}

        {activeSection === "profile" && (
          <section className="dashboard-section">
            <h2>My Profile</h2>
            <p className="section-description">
              View and update your KANNECT profile details.
            </p>

            {!profile ? (
              <p>Loading profile...</p>
            ) : (
              <div className="person-card">
                <div className="person-avatar">
                  {profile.name?.charAt(0).toUpperCase()}
                </div>

                <div className="person-info">
                  {!isEditingProfile ? (
                    <>
                      <h3>{profile.name}</h3>
                      <p className="person-role">{profile.role}</p>
                      <p>{profile.email}</p>
                      {profile.department && (
                        <p>Department: {profile.department}</p>
                      )}
                      {profile.bio && <p>Bio: {profile.bio}</p>}
                      {profile.role === "student" && profile.year && (
                        <p>Year: {profile.year}</p>
                      )}
                      {profile.role === "alumni" &&
                        profile.graduationYear && (
                          <p>Graduation Year: {profile.graduationYear}</p>
                        )}
                      {profile.role === "alumni" && profile.company && (
                        <p>Company: {profile.company}</p>
                      )}
                      {profile.role === "alumni" && profile.jobTitle && (
                        <p>Role / Title: {profile.jobTitle}</p>
                      )}
                      {profile.skills?.length > 0 && (
                        <p>Skills: {profile.skills.join(", ")}</p>
                      )}
                      {profile.interests?.length > 0 && (
                        <p>Interests: {profile.interests.join(", ")}</p>
                      )}
                      {canDisplayRating(profile) && (
                        <p className="student-rating">
                          ★ {Number(profile.averageRating).toFixed(1)} / 5 (
                          {profile.ratingCount})
                        </p>
                      )}

                      <div className="person-actions">
                        <button
                          className="connect-btn"
                          onClick={() => setIsEditingProfile(true)}
                        >
                          Edit Profile
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        name="name"
                        placeholder="Name"
                        value={profileForm.name}
                        onChange={handleProfileChange}
                      />
                      <input
                        type="text"
                        name="department"
                        placeholder="Department"
                        value={profileForm.department}
                        onChange={handleProfileChange}
                      />
                      <input
                        type="text"
                        name="bio"
                        placeholder="Bio"
                        value={profileForm.bio}
                        onChange={handleProfileChange}
                      />
                      {profile.role === "student" && (
                        <input
                          type="number"
                          name="year"
                          placeholder="Year (1-5)"
                          value={profileForm.year}
                          onChange={handleProfileChange}
                        />
                      )}
                      {profile.role === "alumni" && (
                        <>
                          <input
                            type="number"
                            name="graduationYear"
                            placeholder="Graduation Year"
                            value={profileForm.graduationYear}
                            onChange={handleProfileChange}
                          />
                          <input
                            type="text"
                            name="company"
                            placeholder="Company"
                            value={profileForm.company}
                            onChange={handleProfileChange}
                          />
                          <input
                            type="text"
                            name="jobTitle"
                            placeholder="Job Title"
                            value={profileForm.jobTitle}
                            onChange={handleProfileChange}
                          />
                        </>
                      )}
                      <input
                        type="text"
                        name="skills"
                        placeholder="Skills (comma separated)"
                        value={profileForm.skills}
                        onChange={handleProfileChange}
                      />
                      <input
                        type="text"
                        name="interests"
                        placeholder="Interests (comma separated)"
                        value={profileForm.interests}
                        onChange={handleProfileChange}
                      />

                      <div className="person-actions">
                        <button
                          className="connect-btn"
                          onClick={handleSaveProfile}
                        >
                          Save
                        </button>
                        <button
                          className="secondary-btn"
                          onClick={() => setIsEditingProfile(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default Dashboard;