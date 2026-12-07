import React, { useState } from "react";
import {
  Box,
  IconButton,
  Chip,
  Badge,
  Avatar,
  Typography,
  Menu,
  MenuItem,
  ListItemIcon,
  Divider,
  Popover,
  List,
  ListItem,
  ListItemText,
  Button,
  Fab,
  Tooltip
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationsIcon from "@mui/icons-material/Notifications";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import KeyIcon from "@mui/icons-material/Key";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar, { DRAWER_WIDTH } from "./Sidebar.jsx";
import AIChatDrawer from "../ai/AIChatDrawer.jsx";
import AISettingsDialog from "../ai/AISettingsDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotifications } from "../../context/NotificationContext.jsx";

const getRoleBadgeStyle = (role) => {
  if (role === "Admin" || role === "Reporting Manager") {
    return { label: "Admin / CTO", bgcolor: "#6d28d9", color: "#ffffff" };
  }
  if (role === "Trainer") {
    return { label: "Trainer", bgcolor: "#dcfce7", color: "#15803d" };
  }
  if (role === "Mentor" || role === "Support Mentor") {
    return { label: "Support Mentor", bgcolor: "#ffedd5", color: "#c2410c" };
  }
  return { label: "Student", bgcolor: "#dbeafe", color: "#1d4ed8" };
};

const AppLayout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);

  const badgeStyle = getRoleBadgeStyle(user?.role);

  const handleLogout = async () => {
    setUserMenuAnchor(null);
    await logout();
    navigate("/login");
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", bgcolor: "#f1f5f9" }}>
      {/* Dark Navy Left Sidebar */}
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileNavClose={() => setMobileNavOpen(false)}
      />

      {/* Right Main Area */}
      <Box
        sx={{
          flexGrow: 1,
          width: { xs: "100%", md: `calc(100% - ${DRAWER_WIDTH}px)` },
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          overflowX: "hidden"
        }}
      >
        {/* Clean Top Header Bar */}
        <Box
          component="header"
          sx={{
            px: { xs: 2, sm: 3.5 },
            py: 1.5,
            bgcolor: "#ffffff",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 100
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <IconButton
              onClick={() => setMobileNavOpen(true)}
              sx={{ display: { md: "none" }, color: "#0f172a" }}
            >
              <MenuIcon />
            </IconButton>

            <Chip
              label={badgeStyle.label}
              size="small"
              sx={{
                bgcolor: badgeStyle.bgcolor,
                color: badgeStyle.color,
                fontWeight: 700,
                fontSize: "0.78rem",
                px: 1,
                height: 28,
                borderRadius: 1.5
              }}
            />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <IconButton onClick={(e) => setNotifAnchor(e.currentTarget)} size="small">
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsIcon sx={{ color: "#475569" }} />
              </Badge>
            </IconButton>

            <Box
              onClick={(e) => setUserMenuAnchor(e.currentTarget)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                cursor: "pointer",
                py: 0.5,
                px: 1,
                borderRadius: 2,
                "&:hover": { bgcolor: "#f8fafc" }
              }}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: "#2563eb",
                  fontSize: "0.9rem",
                  fontWeight: 700
                }}
              >
                {user?.name ? user.name[0].toUpperCase() : "U"}
              </Avatar>
              <Typography
                variant="body2"
                fontWeight={600}
                color="#0f172a"
                sx={{ display: { xs: "none", sm: "block" } }}
              >
                {user?.name || "User"}
              </Typography>
              <KeyboardArrowDownIcon sx={{ fontSize: 18, color: "#64748b" }} />
            </Box>
          </Box>
        </Box>

        {/* Main Content */}
        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3, md: 3.5 } }}>
          <Outlet context={{ openAiChat: () => setChatDrawerOpen(true) }} />
        </Box>
      </Box>

      {/* Floating AI Chat Button */}
      <Tooltip title="Ask EduTask AI" placement="left">
        <Fab
          color="primary"
          onClick={() => setChatDrawerOpen(true)}
          sx={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 1000,
            background: "linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)",
            boxShadow: "0 10px 25px rgba(37, 99, 235, 0.35)"
          }}
        >
          <SmartToyIcon />
        </Fab>
      </Tooltip>

      <AIChatDrawer open={chatDrawerOpen} onClose={() => setChatDrawerOpen(false)} />
      <AISettingsDialog open={aiSettingsOpen} onClose={() => setAiSettingsOpen(false)} />

      {/* User Menu */}
      <Menu
        anchorEl={userMenuAnchor}
        open={Boolean(userMenuAnchor)}
        onClose={() => setUserMenuAnchor(null)}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        PaperProps={{ sx: { width: 220, mt: 1, borderRadius: 2 } }}
      >
        <Box sx={{ px: 2, py: 1.2 }}>
          <Typography variant="subtitle2" fontWeight={700} noWrap>
            {user?.name || "EduTask User"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {user?.email || ""}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setUserMenuAnchor(null);
            navigate("/profile");
          }}
        >
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          Profile & Settings
        </MenuItem>
        <MenuItem
          onClick={() => {
            setUserMenuAnchor(null);
            setAiSettingsOpen(true);
          }}
        >
          <ListItemIcon>
            <KeyIcon fontSize="small" color="primary" />
          </ListItemIcon>
          AI Key Settings
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
          <ListItemIcon sx={{ color: "error.main" }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>

      {/* Notifications Popover */}
      <Popover
        anchorEl={notifAnchor}
        open={Boolean(notifAnchor)}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { width: { xs: 320, sm: 380 }, maxHeight: 440, mt: 1, borderRadius: 2 } }}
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
              Mark all read
            </Button>
          )}
        </Box>

        <List sx={{ p: 0 }}>
          {notifications.length === 0 ? (
            <Box sx={{ p: 4, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                No notifications right now.
              </Typography>
            </Box>
          ) : (
            notifications.slice(0, 10).map((notif) => (
              <ListItem
                key={notif._id}
                sx={{
                  bgcolor: notif.isRead ? "transparent" : "#f0f4ff",
                  borderBottom: "1px solid #f8fafc"
                }}
                secondaryAction={
                  <Box>
                    {!notif.isRead && (
                      <IconButton size="small" onClick={() => markAsRead(notif._id)}>
                        <CheckCircleOutlineIcon fontSize="small" color="primary" />
                      </IconButton>
                    )}
                    <IconButton size="small" onClick={() => deleteNotification(notif._id)}>
                      <DeleteOutlineIcon fontSize="small" color="action" />
                    </IconButton>
                  </Box>
                }
              >
                <ListItemIcon sx={{ minWidth: 32 }}>
                  <AccessTimeIcon fontSize="small" color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={notif.isRead ? 400 : 600}>
                      {notif.message}
                    </Typography>
                  }
                  sx={{ pr: 6 }}
                />
              </ListItem>
            ))
          )}
        </List>
      </Popover>
    </Box>
  );
};

export default AppLayout;
