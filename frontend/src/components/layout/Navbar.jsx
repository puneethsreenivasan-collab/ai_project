import React, { useState, useEffect } from "react";
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Badge,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  Popover,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  Chip,
  Tooltip
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationsIcon from "@mui/icons-material/Notifications";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DnsIcon from "@mui/icons-material/Dns";
import RefreshIcon from "@mui/icons-material/Refresh";
import KeyIcon from "@mui/icons-material/Key";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotifications } from "../../context/NotificationContext.jsx";
import axiosClient from "../../api/axiosClient.js";
import AISettingsDialog from "../ai/AISettingsDialog.jsx";

const Navbar = ({ onMobileNavToggle }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications();

  // Profile Menu State
  const [userMenuAnchor, setUserMenuAnchor] = useState(null);
  // Notification Popover State
  const [notifAnchor, setNotifAnchor] = useState(null);
  // Backend Diagnostics Popover State
  const [healthAnchor, setHealthAnchor] = useState(null);
  const [serverHealth, setServerHealth] = useState({
    status: "checking", // 'online' | 'db_error' | 'offline'
    dbConnected: false,
    host: null,
    error: null
  });

  const checkHealth = async () => {
    try {
      const res = await axiosClient.get("/health");
      if (res.database?.connected) {
        setServerHealth({
          status: "online",
          dbConnected: true,
          host: res.database?.host,
          error: null
        });
      } else {
        setServerHealth({
          status: "db_error",
          dbConnected: false,
          host: null,
          error: res.database?.error || "MongoDB not connected."
        });
      }
    } catch (err) {
      setServerHealth({
        status: "offline",
        dbConnected: false,
        host: null,
        error: "Backend server is unreachable on port 5000."
      });
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenUserMenu = (e) => setUserMenuAnchor(e.currentTarget);
  const handleCloseUserMenu = () => setUserMenuAnchor(null);

  const handleOpenNotif = (e) => setNotifAnchor(e.currentTarget);
  const handleCloseNotif = () => setNotifAnchor(null);

  const handleLogout = async () => {
    handleCloseUserMenu();
    await logout();
    navigate("/login");
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: "background.paper",
        color: "text.primary",
        borderBottom: "1px solid #e2e8f0",
        zIndex: (theme) => theme.zIndex.drawer + 1
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between", px: { xs: 2, sm: 3 } }}>
        {/* Left Side: Mobile Menu + Brand Logo */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={onMobileNavToggle}
            sx={{ display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              cursor: "pointer"
            }}
            onClick={() => navigate("/")}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                backgroundColor: "primary.main",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 4px 10px rgba(79, 70, 229, 0.3)"
              }}
            >
              <SmartToyIcon fontSize="small" />
            </Box>
            <Typography
              variant="h6"
              fontWeight={700}
              color="primary.main"
              sx={{ display: { xs: "none", sm: "block" } }}
            >
              TaskFlow <span style={{ color: "#06b6d4" }}>AI</span>
            </Typography>
          </Box>
        </Box>

        {/* Right Side: Health Chip + Notifications + User Avatar */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          {/* Live Backend Connection Indicator */}
          <Tooltip title="Click to view server & database connection diagnostics">
            <Chip
              icon={<DnsIcon style={{ fontSize: 16 }} />}
              label={
                serverHealth.status === "online"
                  ? "System Online"
                  : serverHealth.status === "db_error"
                  ? "DB Issue"
                  : serverHealth.status === "checking"
                  ? "Checking..."
                  : "Server Offline"
              }
              size="small"
              onClick={(e) => setHealthAnchor(e.currentTarget)}
              sx={{
                cursor: "pointer",
                fontWeight: 600,
                fontSize: "0.75rem",
                height: 28,
                backgroundColor:
                  serverHealth.status === "online"
                    ? "#dcfce7"
                    : serverHealth.status === "db_error"
                    ? "#fef3c7"
                    : "#fee2e2",
                color:
                  serverHealth.status === "online"
                    ? "#15803d"
                    : serverHealth.status === "db_error"
                    ? "#b45309"
                    : "#b91c1c",
                border: "1px solid",
                borderColor:
                  serverHealth.status === "online"
                    ? "#86efac"
                    : serverHealth.status === "db_error"
                    ? "#fde68a"
                    : "#fca5a5"
              }}
            />
          </Tooltip>

          {/* User Role Badge */}
          {user?.role && (
            <Chip
              label={`${user.role}${user.batch ? ` • ${user.batch}` : ""}`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                fontWeight: 700,
                fontSize: "0.72rem",
                height: 26
              }}
            />
          )}

          {/* Notifications Trigger */}
          <IconButton color="inherit" onClick={handleOpenNotif}>
            <Badge badgeContent={unreadCount} color="error">
              <NotificationsIcon color="action" />
            </Badge>
          </IconButton>

          {/* User Avatar & Menu */}
          <IconButton onClick={handleOpenUserMenu} sx={{ p: 0.5 }}>
            <Avatar
              sx={{
                bgcolor: "primary.main",
                width: 36,
                height: 36,
                fontSize: 15,
                fontWeight: 600
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : "U"}
            </Avatar>
          </IconButton>
        </Box>
      </Toolbar>

      {/* Backend Health Diagnostics Popover */}
      <Popover
        anchorEl={healthAnchor}
        open={Boolean(healthAnchor)}
        onClose={() => setHealthAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { width: 340, p: 2.5, mt: 1.5, borderRadius: 2 } }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700}>
            Connection Status
          </Typography>
          <IconButton size="small" onClick={checkHealth} title="Refresh connection">
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ mb: 1.5 }}>
          <Typography variant="caption" color="text.secondary">
            Express Server (Port 5000):
          </Typography>
          <Typography variant="body2" fontWeight={600} color={serverHealth.status !== "offline" ? "success.main" : "error.main"}>
            {serverHealth.status !== "offline" ? "Connected & Active" : "Offline / Unreachable"}
          </Typography>
        </Box>

        <Box sx={{ mb: 1.5 }}>
          <Typography variant="caption" color="text.secondary">
            MongoDB Database:
          </Typography>
          <Typography variant="body2" fontWeight={600} color={serverHealth.dbConnected ? "success.main" : "error.main"}>
            {serverHealth.dbConnected ? `Connected (${serverHealth.host || "Atlas"})` : "Disconnected"}
          </Typography>
        </Box>

        {serverHealth.error && (
          <Box sx={{ p: 1.5, bgcolor: "#fee2e2", borderRadius: 1.5, mt: 1 }}>
            <Typography variant="caption" color="error.dark" sx={{ display: "block", wordBreak: "break-word" }}>
              <strong>Notice:</strong> {serverHealth.error}
            </Typography>
          </Box>
        )}
      </Popover>

      {/* User Dropdown Menu */}
      <Menu
        anchorEl={userMenuAnchor}
        open={Boolean(userMenuAnchor)}
        onClose={handleCloseUserMenu}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        PaperProps={{ sx: { width: 220, mt: 1.5, p: 0.5 } }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700} noWrap>
            {user?.name || "TaskFlow User"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {user?.email || ""}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            handleCloseUserMenu();
            navigate("/profile");
          }}
          sx={{ py: 1 }}
        >
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          Profile Settings
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleCloseUserMenu();
            setAiSettingsOpen(true);
          }}
          sx={{ py: 1 }}
        >
          <ListItemIcon>
            <KeyIcon fontSize="small" color="primary" />
          </ListItemIcon>
          AI Key Settings
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ py: 1, color: "error.main" }}>
          <ListItemIcon sx={{ color: "error.main" }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Log Out
        </MenuItem>
      </Menu>

      {/* Notifications Popover */}
      <Popover
        anchorEl={notifAnchor}
        open={Boolean(notifAnchor)}
        onClose={handleCloseNotif}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { width: { xs: 320, sm: 380 }, maxHeight: 460, mt: 1.5 } }}
      >
        <Box
          sx={{
            p: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #f1f5f9"
          }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={markAllAsRead}>
              Mark all as read
            </Button>
          )}
        </Box>

        <List sx={{ p: 0 }}>
          {notifications.length === 0 ? (
            <Box sx={{ p: 4, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                No notifications right now! You are all caught up.
              </Typography>
            </Box>
          ) : (
            notifications.slice(0, 10).map((notif) => (
              <ListItem
                key={notif._id}
                sx={{
                  bgcolor: notif.isRead ? "transparent" : "#f0f4ff",
                  borderBottom: "1px solid #f8fafc",
                  alignItems: "flex-start",
                  py: 1.5
                }}
                secondaryAction={
                  <Box>
                    {!notif.isRead && (
                      <IconButton
                        size="small"
                        title="Mark as read"
                        onClick={() => markAsRead(notif._id)}
                      >
                        <CheckCircleOutlineIcon fontSize="small" color="primary" />
                      </IconButton>
                    )}
                    <IconButton
                      size="small"
                      title="Delete"
                      onClick={() => deleteNotification(notif._id)}
                    >
                      <DeleteOutlineIcon fontSize="small" color="action" />
                    </IconButton>
                  </Box>
                }
              >
                <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                  <AccessTimeIcon fontSize="small" color={notif.type === "deadline" ? "error" : "primary"} />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={notif.isRead ? 400 : 600}>
                      {notif.message}
                    </Typography>
                  }
                  secondary={
                    <Typography variant="caption" color="text.secondary">
                      {new Date(notif.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </Typography>
                  }
                  sx={{ pr: 6 }}
                />
              </ListItem>
            ))
          )}
        </List>
      </Popover>

      {/* Dynamic AI Key Settings Dialog */}
      <AISettingsDialog
        open={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
      />
    </AppBar>
  );
};

export default Navbar;
