import React, { useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Link as MuiLink,
  Divider
} from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import SchoolIcon from "@mui/icons-material/School";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import PersonIcon from "@mui/icons-material/Person";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const ROLE_TABS = [
  { label: "Admin / CTO", value: "Admin", icon: <AdminPanelSettingsIcon sx={{ fontSize: 18 }} /> },
  { label: "Trainer", value: "Trainer", icon: <SchoolIcon sx={{ fontSize: 18 }} /> },
  { label: "Mentor", value: "Support Mentor", icon: <SupportAgentIcon sx={{ fontSize: 18 }} /> },
  { label: "Student", value: "Student", icon: <PersonIcon sx={{ fontSize: 18 }} /> }
];

const FEATURES = [
  "Manage Batches & Tasks",
  "Track Student Progress",
  "Get AI Assistance",
  "Boost Performance"
];

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [selectedRoleTab, setSelectedRoleTab] = useState("Student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await login(email, password);
      const role = res.user?.role;
      let target = "/dashboard";
      if (role === "Admin" || role === "Reporting Manager") {
        target = "/admin/dashboard";
      } else if (role === "Trainer") {
        target = "/trainer/dashboard";
      } else if (role === "Mentor" || role === "Support Mentor") {
        target = "/mentor/dashboard";
      } else {
        target = "/dashboard";
      }
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Failed to log in. Please check your credentials.");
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
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden"
        }}
      >
        {/* Top Logo */}
        <Box>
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
            sx={{
              fontSize: { xs: "1.9rem", md: "2.35rem" },
              lineHeight: 1.18,
              mb: 2
            }}
          >
            Smarter Learning.
            <br />
            <Box component="span" sx={{ color: "#93c5fd" }}>
              Higher Productivity.
            </Box>
          </Typography>

          <Typography
            variant="body1"
            sx={{ color: "rgba(255,255,255,0.82)", mb: 4, maxWidth: 400, lineHeight: 1.6 }}
          >
            An AI-powered task management system for seamless training, monitoring, and progress tracking.
          </Typography>

          {/* Checklist */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.6, mb: 4 }}>
            {FEATURES.map((feat) => (
              <Box key={feat} sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
                <CheckCircleIcon sx={{ color: "#38bdf8", fontSize: 20 }} />
                <Typography variant="body2" fontWeight={600} sx={{ color: "#f8fafc" }}>
                  {feat}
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
            <SmartToyIcon sx={{ fontSize: 28, color: "#fff" }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: "#fff" }}>
              Build a Better Future Together
            </Typography>
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.75)" }}>
              Powered by Google Gemini AI across Admin, Trainer, Mentor & Student panels.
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
        <Box sx={{ width: "100%", maxWidth: 440 }}>
          {/* Form Header */}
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
              <LockIcon />
            </Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a">
              Login
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
              Select your role and enter your credentials to continue.
            </Typography>
          </Box>

          {/* Role Selector Tabs */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 1,
              mb: 3
            }}
          >
            {ROLE_TABS.map((r) => {
              const active = selectedRoleTab === r.value;
              return (
                <Box
                  key={r.value}
                  onClick={() => setSelectedRoleTab(r.value)}
                  sx={{
                    cursor: "pointer",
                    py: 1.2,
                    px: 0.5,
                    borderRadius: 2,
                    border: active ? "1.5px solid #2563eb" : "1px solid #e2e8f0",
                    bgcolor: active ? "#2563eb" : "#f8fafc",
                    color: active ? "#ffffff" : "#475569",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0.5,
                    transition: "all 0.15s ease",
                    "&:hover": {
                      borderColor: "#2563eb",
                      bgcolor: active ? "#1d4ed8" : "#eff6ff"
                    }
                  }}
                >
                  {r.icon}
                  <Typography variant="caption" fontWeight={700} sx={{ fontSize: "0.7rem", textAlign: "center" }}>
                    {r.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          {infoMsg && (
            <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setInfoMsg("")}>
              {infoMsg}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              placeholder="Enter your email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              sx={{ mb: 2 }}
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
              placeholder="Enter your password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              sx={{ mb: 1.5 }}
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

            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2.5 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2" color="#475569">
                    Remember me
                  </Typography>
                }
              />
              <MuiLink
                component="button"
                type="button"
                variant="body2"
                underline="hover"
                onClick={() => setInfoMsg("Please contact your Admin / CTO to reset your password.")}
                sx={{ color: "#2563eb", fontWeight: 600 }}
              >
                Forgot Password?
              </MuiLink>
            </Box>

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
              {loading ? <CircularProgress size={24} color="inherit" /> : "Login"}
            </Button>

            <Divider sx={{ my: 2.5 }}>
              <Typography variant="caption" color="#94a3b8" fontWeight={600}>
                OR
              </Typography>
            </Divider>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2, mb: 3 }}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => setInfoMsg("SSO with Google is available in enterprise deployments. Please sign in with email & password.")}
                sx={{
                  py: 1.1,
                  borderRadius: 2,
                  borderColor: "#e2e8f0",
                  color: "#334155",
                  fontWeight: 600,
                  "&:hover": { borderColor: "#cbd5e1", bgcolor: "#f8fafc" }
                }}
              >
                Continue with Google
              </Button>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => setInfoMsg("SSO with Microsoft is available in enterprise deployments. Please sign in with email & password.")}
                sx={{
                  py: 1.1,
                  borderRadius: 2,
                  borderColor: "#e2e8f0",
                  color: "#334155",
                  fontWeight: 600,
                  "&:hover": { borderColor: "#cbd5e1", bgcolor: "#f8fafc" }
                }}
              >
                Continue with Microsoft
              </Button>
            </Box>

            <Typography variant="body2" align="center" color="#64748b">
              Don&apos;t have an account?{" "}
              <MuiLink component={Link} to="/register" fontWeight={700} underline="hover" sx={{ color: "#2563eb" }}>
                Register here
              </MuiLink>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default LoginPage;
