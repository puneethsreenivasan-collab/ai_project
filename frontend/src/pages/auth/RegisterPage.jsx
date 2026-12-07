import React, { useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Link as MuiLink
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import SchoolIcon from "@mui/icons-material/School";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const ROLES = [
  {
    value: "Admin",
    label: "Admin / CTO",
    icon: <AdminPanelSettingsIcon sx={{ fontSize: 22 }} />,
    perks: [
      "Manage organization users, trainers & mentors",
      "Create batches, courses & oversee all tasks",
      "View AI insights & organization analytics"
    ]
  },
  {
    value: "Trainer",
    label: "Trainer",
    icon: <SchoolIcon sx={{ fontSize: 22 }} />,
    perks: [
      "Create and assign learning tasks to batches",
      "Review student submissions & give feedback",
      "Generate AI quizzes & assignments"
    ]
  },
  {
    value: "Support Mentor",
    label: "Support Mentor",
    icon: <SupportAgentIcon sx={{ fontSize: 22 }} />,
    perks: [
      "Monitor assigned students & attendance",
      "Create follow-ups & resolve student blockers",
      "Get AI-powered at-risk student alerts"
    ]
  },
  {
    value: "Student",
    label: "Student",
    icon: <PersonIcon sx={{ fontSize: 22 }} />,
    perks: [
      "View and complete assigned batch tasks",
      "Get AI help, hints & debugging support",
      "Track your progress & trainer feedback"
    ]
  }
];

const LEFT_HIGHLIGHTS = [
  "Get personalized tasks",
  "Track your progress",
  "Learn with AI assistance",
  "Achieve your goals"
];

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [role, setRole] = useState("Student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const activeRoleObj = ROLES.find((r) => r.value === role) || ROLES[3];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim()) {
      setErrorMsg("Full name is required.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Password and Confirm Password do not match.");
      return;
    }

    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password, role);
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        bgcolor: "#f1f5f9"
      }}
    >
      {/* Left Branded Navy Panel */}
      <Box
        sx={{
          width: { xs: "100%", md: "44%" },
          background: "linear-gradient(145deg, #091534 0%, #102a6b 55%, #1d4ed8 100%)",
          color: "#ffffff",
          p: { xs: 3.5, sm: 5, md: 6 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between"
        }}
      >
        <Box>
          {/* Logo */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2.5,
                bgcolor: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <SchoolIcon sx={{ fontSize: 26, color: "#fff" }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.1 }}>
                EduTask <span style={{ color: "#60a5fa" }}>AI</span>
              </Typography>
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.75)", letterSpacing: 0.4 }}>
                Train · Assign · Monitor · Grow
              </Typography>
            </Box>
          </Box>

          <Typography
            variant="h3"
            fontWeight={800}
            sx={{ fontSize: { xs: "1.9rem", md: "2.35rem" }, lineHeight: 1.18, mb: 2 }}
          >
            Join <Box component="span" sx={{ color: "#60a5fa" }}>EduTask AI</Box>
          </Typography>

          <Typography
            variant="body1"
            sx={{ color: "rgba(255,255,255,0.82)", mb: 4, maxWidth: 400, lineHeight: 1.6 }}
          >
            Start your learning & training journey with smart, role-based task management.
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.6, mb: 4 }}>
            {LEFT_HIGHLIGHTS.map((item) => (
              <Box key={item} sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
                <CheckCircleIcon sx={{ color: "#38bdf8", fontSize: 20 }} />
                <Typography variant="body2" fontWeight={600} sx={{ color: "#f8fafc" }}>
                  {item}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Bottom Visual Card */}
        <Box
          sx={{
            mt: 2,
            p: 2.5,
            borderRadius: 3,
            bgcolor: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.16)",
            display: { xs: "none", sm: "flex" },
            alignItems: "center",
            gap: 2
          }}
        >
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2.5,
              bgcolor: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <RocketLaunchIcon sx={{ fontSize: 26, color: "#fff" }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: "#fff" }}>
              Let&apos;s Get Started!
            </Typography>
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.75)" }}>
              Create your account and be part of our connected learning community.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Right White Form Panel */}
      <Box
        sx={{
          flex: 1,
          bgcolor: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 3, sm: 5, md: 6 }
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 460 }}>
          {/* Header */}
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2.5,
                bgcolor: "#eff6ff",
                color: "#2563eb",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                mb: 1.5
              }}
            >
              <PersonAddIcon />
            </Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a">
              Create Account
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
              Select your role and fill in your details to register.
            </Typography>
          </Box>

          {/* 4 Role Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 1.2,
              mb: 2.5
            }}
          >
            {ROLES.map((r) => {
              const selected = role === r.value;
              return (
                <Box
                  key={r.value}
                  onClick={() => setRole(r.value)}
                  sx={{
                    cursor: "pointer",
                    py: 1.4,
                    px: 0.8,
                    borderRadius: 2.5,
                    border: selected ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    bgcolor: selected ? "#2563eb" : "#f8fafc",
                    color: selected ? "#ffffff" : "#475569",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0.6,
                    transition: "all 0.15s ease",
                    boxShadow: selected ? "0 6px 14px rgba(37, 99, 235, 0.25)" : "none",
                    "&:hover": {
                      borderColor: "#2563eb",
                      bgcolor: selected ? "#1d4ed8" : "#eff6ff"
                    }
                  }}
                >
                  {r.icon}
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    sx={{ fontSize: "0.72rem", textAlign: "center", lineHeight: 1.2 }}
                  >
                    {r.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          {/* Role Capabilities Banner */}
          <Box
            sx={{
              p: 1.8,
              mb: 2.5,
              borderRadius: 2.5,
              bgcolor: "#f5f3ff",
              border: "1px solid #ddd6fe"
            }}
          >
            <Typography variant="caption" fontWeight={700} color="#4c1d95" sx={{ display: "block", mb: 0.5 }}>
              As a {activeRoleObj.label}, you can:
            </Typography>
            {activeRoleObj.perks.map((perk) => (
              <Typography key={perk} variant="caption" color="#5b21b6" sx={{ display: "block", lineHeight: 1.5 }}>
                • {perk}
              </Typography>
            ))}
          </Box>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              sx={{ mb: 1.8 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                  </InputAdornment>
                ),
                sx: { borderRadius: 2, bgcolor: "#f8fafc" }
              }}
            />

            <TextField
              fullWidth
              placeholder="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              sx={{ mb: 1.8 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                  </InputAdornment>
                ),
                sx: { borderRadius: 2, bgcolor: "#f8fafc" }
              }}
            />

            <TextField
              fullWidth
              placeholder="Password (min. 6 characters)"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              sx={{ mb: 1.8 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
                sx: { borderRadius: 2, bgcolor: "#f8fafc" }
              }}
            />

            <TextField
              fullWidth
              placeholder="Confirm Password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              error={Boolean(confirmPassword && password !== confirmPassword)}
              helperText={
                confirmPassword && password !== confirmPassword ? "Passwords do not match" : ""
              }
              sx={{ mb: 2.5 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                      size="small"
                    >
                      {showConfirmPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
                sx: { borderRadius: 2, bgcolor: "#f8fafc" }
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              endIcon={!loading && <ArrowForwardIcon />}
              sx={{
                py: 1.4,
                borderRadius: 2,
                fontSize: "1rem",
                fontWeight: 700,
                background: "linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)",
                boxShadow: "0 8px 20px rgba(37, 99, 235, 0.25)",
                "&:hover": {
                  background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)"
                }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Register"}
            </Button>

            <Typography variant="body2" align="center" color="#64748b" sx={{ mt: 3 }}>
              Already have an account?{" "}
              <MuiLink component={Link} to="/login" fontWeight={700} underline="hover" sx={{ color: "#2563eb" }}>
                Login here
              </MuiLink>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default RegisterPage;
