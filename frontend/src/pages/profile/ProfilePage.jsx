import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Alert,
  Divider,
  Avatar,
  CircularProgress
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import LockResetIcon from "@mui/icons-material/LockReset";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import KeyIcon from "@mui/icons-material/Key";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import userApi from "../../api/userApi.js";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import AISettingsDialog from "../../components/ai/AISettingsDialog.jsx";

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);

  // Profile form state
  const [name, setName] = useState(user?.name || "");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Danger zone
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setProfileLoading(true);
    try {
      const res = await userApi.updateProfile({ name });
      updateUser(res.user);
      setProfileSuccess("Profile name updated successfully!");
    } catch (err) {
      setProfileError(err.message || "Failed to update profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }

    setPasswordLoading(true);
    try {
      await userApi.changePassword({ currentPassword, newPassword });
      setPasswordSuccess("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err.message || "Failed to change password.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await userApi.deleteAccount();
      await logout();
      navigate("/login");
    } catch (err) {
      alert(err.message || "Failed to delete account.");
    } finally {
      setDeleteLoading(false);
      setDeleteConfirmOpen(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 840, mx: "auto" }}>
      <Typography variant="h4" fontWeight={800} sx={{ mb: 1 }}>
        Account & Profile
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Manage your credentials, security settings, and personal details
      </Typography>

      <Grid container spacing={3}>
        {/* Profile Card */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                <Avatar
                  sx={{
                    bgcolor: "primary.main",
                    width: 56,
                    height: 56,
                    fontSize: 22,
                    fontWeight: 700
                  }}
                >
                  {user?.name ? user.name[0].toUpperCase() : "U"}
                </Avatar>
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {user?.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {user?.email} • Role: {user?.role || "user"}
                  </Typography>
                </Box>
              </Box>

              {profileSuccess && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setProfileSuccess("")}>
                  {profileSuccess}
                </Alert>
              )}
              {profileError && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setProfileError("")}>
                  {profileError}
                </Alert>
              )}

              <Box component="form" onSubmit={handleUpdateProfile}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      disabled
                      label="Email Address"
                      value={user?.email || ""}
                      helperText="Email address cannot be modified"
                    />
                  </Grid>
                </Grid>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={profileLoading || name === user?.name}
                  sx={{ mt: 2 }}
                >
                  {profileLoading ? "Saving..." : "Save Profile"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* AI Key & Model Configuration Card */}
        <Grid item xs={12}>
          <Card sx={{ border: "1px solid #c7d2fe", bgcolor: "#f8faff" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <KeyIcon color="primary" />
                  <Typography variant="h6" fontWeight={700}>
                    Gemini AI Key & Model Settings
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => setAiSettingsOpen(true)}
                  startIcon={<KeyIcon />}
                >
                  Manage AI Key
                </Button>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Configure, update, or swap your Google Gemini API key and active model anytime.
                You can test keys in real-time or switch between Flash and Pro reasoning models.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Change Password Card */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                <LockResetIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>
                  Change Password
                </Typography>
              </Box>

              {passwordSuccess && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setPasswordSuccess("")}>
                  {passwordSuccess}
                </Alert>
              )}
              {passwordError && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setPasswordError("")}>
                  {passwordError}
                </Alert>
              )}

              <Box component="form" onSubmit={handleChangePassword}>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      required
                      type="password"
                      label="Current Password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      required
                      type="password"
                      label="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      required
                      type="password"
                      label="Confirm New Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </Grid>
                </Grid>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={passwordLoading}
                  sx={{ mt: 2 }}
                >
                  {passwordLoading ? "Updating..." : "Update Password"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Danger Zone: Delete Account */}
        <Grid item xs={12}>
          <Card sx={{ border: "1px solid #fee2e2", bgcolor: "#fffafb" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1, color: "error.main" }}>
                <DeleteForeverIcon />
                <Typography variant="h6" fontWeight={700}>
                  Danger Zone
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Permanently purge your account, tasks, AI generation histories, and notifications.
                This action is irreversible.
              </Typography>
              <Button
                variant="outlined"
                color="error"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Permanently Delete Account?"
        message="Are you absolutely sure? All your tasks, schedules, and AI history will be purged permanently from MongoDB."
        confirmText="Yes, Delete My Account"
        confirmColor="error"
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteConfirmOpen(false)}
        loading={deleteLoading}
      />

      {/* Dynamic AI Key Settings Dialog */}
      <AISettingsDialog
        open={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
      />
    </Box>
  );
};

export default ProfilePage;
