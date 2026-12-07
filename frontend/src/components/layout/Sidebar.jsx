import React from "react";
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import SchoolIcon from "@mui/icons-material/School";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import AssignmentIcon from "@mui/icons-material/Assignment";
import WorkIcon from "@mui/icons-material/Work";
import AssessmentIcon from "@mui/icons-material/Assessment";
import SettingsIcon from "@mui/icons-material/Settings";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import LogoutIcon from "@mui/icons-material/Logout";
import AddTaskIcon from "@mui/icons-material/AddTask";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import RateReviewIcon from "@mui/icons-material/RateReview";
import EventRepeatIcon from "@mui/icons-material/EventRepeat";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export const DRAWER_WIDTH = 240;

const getNavItemsForRole = (role) => {
  if (role === "Admin" || role === "Reporting Manager") {
    return [
      { label: "Dashboard", path: "/admin/dashboard", matchPaths: ["/", "/admin/dashboard"], icon: <DashboardIcon fontSize="small" /> },
      { label: "Users", path: "/admin", icon: <PeopleIcon fontSize="small" /> },
      { label: "Batches", path: "/admin", icon: <ViewModuleIcon fontSize="small" /> },
      { label: "Trainers", path: "/admin", icon: <SchoolIcon fontSize="small" /> },
      { label: "Mentors", path: "/admin", icon: <SupervisorAccountIcon fontSize="small" /> },
      { label: "Tasks", path: "/tasks", icon: <AssignmentIcon fontSize="small" /> },
      { label: "Projects", path: "/tasks", icon: <WorkIcon fontSize="small" /> },
      { label: "Reports", path: "/admin", icon: <AssessmentIcon fontSize="small" /> },
      { label: "Settings", path: "/profile", icon: <SettingsIcon fontSize="small" /> },
      { label: "AI Assistant", path: "/ai", icon: <SmartToyIcon fontSize="small" /> }
    ];
  }

  if (role === "Trainer") {
    return [
      { label: "Dashboard", path: "/trainer/dashboard", matchPaths: ["/", "/trainer/dashboard"], icon: <DashboardIcon fontSize="small" /> },
      { label: "My Batches", path: "/tasks", icon: <ViewModuleIcon fontSize="small" /> },
      { label: "Create Task", path: "/tasks", icon: <AddTaskIcon fontSize="small" /> },
      { label: "Submissions", path: "/tasks", icon: <CloudUploadIcon fontSize="small" /> },
      { label: "Feedback", path: "/tasks", icon: <RateReviewIcon fontSize="small" /> },
      { label: "Reports", path: "/trainer/dashboard", icon: <AssessmentIcon fontSize="small" /> },
      { label: "AI Assistant", path: "/ai", icon: <SmartToyIcon fontSize="small" /> },
      { label: "Settings", path: "/profile", icon: <SettingsIcon fontSize="small" /> }
    ];
  }

  if (role === "Mentor" || role === "Support Mentor") {
    return [
      { label: "Dashboard", path: "/mentor/dashboard", matchPaths: ["/", "/mentor/dashboard"], icon: <DashboardIcon fontSize="small" /> },
      { label: "My Students", path: "/tasks", icon: <PeopleIcon fontSize="small" /> },
      { label: "Follow-ups", path: "/tasks", icon: <EventRepeatIcon fontSize="small" /> },
      { label: "Attendance", path: "/mentor/dashboard", icon: <FactCheckIcon fontSize="small" /> },
      { label: "Reports", path: "/mentor/dashboard", icon: <AssessmentIcon fontSize="small" /> },
      { label: "AI Assistant", path: "/ai", icon: <SmartToyIcon fontSize="small" /> },
      { label: "Settings", path: "/profile", icon: <SettingsIcon fontSize="small" /> }
    ];
  }

  // Student (default)
  return [
    { label: "Dashboard", path: "/dashboard", matchPaths: ["/", "/dashboard"], icon: <DashboardIcon fontSize="small" /> },
    { label: "My Tasks", path: "/tasks", icon: <AssignmentIcon fontSize="small" /> },
    { label: "Learning", path: "/tasks", icon: <MenuBookIcon fontSize="small" /> },
    { label: "Submissions", path: "/tasks", icon: <CloudUploadIcon fontSize="small" /> },
    { label: "My Progress", path: "/dashboard", icon: <TrendingUpIcon fontSize="small" /> },
    { label: "Ask AI", path: "/ai", icon: <SmartToyIcon fontSize="small" /> },
    { label: "Settings", path: "/profile", icon: <SettingsIcon fontSize="small" /> }
  ];
};

const Sidebar = ({ mobileOpen, onMobileNavClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const role = user?.role || "Student";
  const navItems = getNavItemsForRole(role);

  const handleNavClick = (path) => {
    navigate(path);
    if (onMobileNavClose) {
      onMobileNavClose();
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        bgcolor: "#0b1a30",
        color: "#ffffff",
        py: 2.5,
        px: 1.5
      }}
    >
      <Box>
        {/* Brand Logo */}
        <Box
          onClick={() => handleNavClick("/")}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.4,
            px: 1.5,
            mb: 3,
            cursor: "pointer"
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.4)"
            }}
          >
            <SchoolIcon sx={{ fontSize: 20, color: "#fff" }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ color: "#ffffff", lineHeight: 1.1 }}>
              EduTask <span style={{ color: "#60a5fa" }}>AI</span>
            </Typography>
          </Box>
        </Box>

        {/* Nav List */}
        <List component="nav" sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
          {navItems.map((item, idx) => {
            const isSelected = item.matchPaths
              ? item.matchPaths.includes(location.pathname) && idx === 0
              : location.pathname === item.path && idx === navItems.findIndex((i) => i.path === item.path);

            return (
              <ListItemButton
                key={`${item.label}-${idx}`}
                selected={isSelected}
                onClick={() => handleNavClick(item.path)}
                sx={{
                  borderRadius: 2,
                  py: 1.05,
                  px: 1.6,
                  color: isSelected ? "#ffffff" : "#94a3b8",
                  background: isSelected
                    ? "linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)"
                    : "transparent",
                  boxShadow: isSelected ? "0 4px 12px rgba(37, 99, 235, 0.35)" : "none",
                  "&.Mui-selected": {
                    background: "linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)",
                    color: "#ffffff",
                    "&:hover": {
                      background: "linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)"
                    }
                  },
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.06)",
                    color: "#ffffff"
                  }
                }}
              >
                <ListItemIcon
                  sx={{
                    color: isSelected ? "#ffffff" : "#94a3b8",
                    minWidth: 34
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={isSelected ? 700 : 500}>
                      {item.label}
                    </Typography>
                  }
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      {/* Bottom Logout */}
      <Box>
        <Divider sx={{ borderColor: "rgba(255,255,255,0.08)", mb: 1.5 }} />
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: 2,
            py: 1.05,
            px: 1.6,
            color: "#94a3b8",
            "&:hover": {
              bgcolor: "rgba(239, 68, 68, 0.14)",
              color: "#fca5a5"
            }
          }}
        >
          <ListItemIcon sx={{ color: "inherit", minWidth: 34 }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={
              <Typography variant="body2" fontWeight={600}>
                Logout
              </Typography>
            }
          />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileNavClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: DRAWER_WIDTH,
            borderRight: "none"
          }
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            borderRight: "none"
          }
        }}
      >
        {drawerContent}
      </Drawer>
    </>
  );
};

export default Sidebar;
