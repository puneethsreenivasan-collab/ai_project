import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Chip,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Checkbox,
  CircularProgress
} from "@mui/material";
import AssignmentIcon from "@mui/icons-material/Assignment";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import dashboardApi from "../../api/dashboardApi.js";
import taskApi from "../../api/taskApi.js";

const StudentDashboard = () => {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuth();
  const [liveStats, setLiveStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [nextDeadlineLabel, setNextDeadlineLabel] = useState("None");
  const [loading, setLoading] = useState(true);

  const loadRealtimeData = useCallback(async () => {
    try {
      const [statsRes, recentRes, upcomingRes] = await Promise.all([
        dashboardApi.getStats().catch(() => null),
        dashboardApi.getRecentTasks().catch(() => null),
        dashboardApi.getUpcomingTasks().catch(() => null)
      ]);
      if (statsRes?.stats) setLiveStats(statsRes.stats);
      if (recentRes?.tasks) {
        setTasks(
          recentRes.tasks.slice(0, 5).map((t) => ({
            _id: t._id,
            title: t.title,
            status: t.status,
            dueLabel: t.dueDate
              ? `Due: ${new Date(t.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}`
              : "No due date",
            priority: t.priority || "Medium",
            done: t.status === "Completed"
          }))
        );
      }
      const nextTask = upcomingRes?.tasks?.[0];
      if (nextTask?.dueDate) {
        setNextDeadlineLabel(
          new Date(nextTask.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })
        );
      } else {
        setNextDeadlineLabel("None");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRealtimeData();
    const timer = setInterval(loadRealtimeData, 15000);
    window.addEventListener("taskflow:tasks-updated", loadRealtimeData);
    return () => {
      clearInterval(timer);
      window.removeEventListener("taskflow:tasks-updated", loadRealtimeData);
    };
  }, [loadRealtimeData]);

  const handleToggleDone = async (task) => {
    const nextStatus = task.done ? "Todo" : "Completed";
    setTasks((prev) =>
      prev.map((t) => (t._id === task._id ? { ...t, done: !task.done, status: nextStatus } : t))
    );
    try {
      await taskApi.updateTaskStatus(task._id, nextStatus);
      loadRealtimeData();
    } catch {
      loadRealtimeData();
    }
  };

  const firstName = (user?.name || "Student").split(" ")[0];
  const progressPct = liveStats?.completionRate ?? 0;

  const statCards = [
    {
      label: "My Tasks",
      value: liveStats?.totalTasks ?? 0,
      sub: `${liveStats?.pendingTasks ?? 0} pending`,
      icon: <AssignmentIcon sx={{ color: "#7c3aed" }} />,
      iconBg: "#f5f3ff"
    },
    {
      label: "Completed",
      value: liveStats?.completedTasks ?? 0,
      sub: `${liveStats?.underReviewTasks ?? 0} under review`,
      icon: <CheckCircleIcon sx={{ color: "#16a34a" }} />,
      iconBg: "#f0fdf4"
    },
    {
      label: "Overall Progress",
      value: `${progressPct}%`,
      sub: `${liveStats?.inProgressTasks ?? 0} in progress`,
      icon: <TrackChangesIcon sx={{ color: "#ea580c" }} />,
      iconBg: "#fff7ed"
    },
    {
      label: "Next Deadline",
      value: nextDeadlineLabel,
      sub: `${liveStats?.overdueTasks ?? 0} overdue`,
      icon: <CalendarTodayIcon sx={{ color: "#2563eb" }} />,
      iconBg: "#eff6ff"
    }
  ];

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto" }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#0f172a">
            Hi {firstName}! 👋
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
            Real-time overview of your assignments and progress
          </Typography>
        </Box>
        <Chip
          icon={<FiberManualRecordIcon sx={{ fontSize: 10, color: "#10b981 !important" }} />}
          label={loading ? "Syncing..." : "Live Data"}
          size="small"
          sx={{ bgcolor: "#ecfdf5", color: "#065f46", fontWeight: 700 }}
        />
      </Box>

      {/* 4 Stat Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0" }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      bgcolor: card.iconBg,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }}
                  >
                    {card.icon}
                  </Box>
                  <Box>
                    <Typography variant="caption" color="#64748b" fontWeight={600}>
                      {card.label}
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="#0f172a">
                      {loading && !liveStats ? "—" : card.value}
                    </Typography>
                    <Typography variant="caption" fontWeight={600} color="#16a34a">
                      {card.sub}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main 2 Columns */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={7} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  My Tasks
                </Typography>
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
                  onClick={() => navigate("/tasks")}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  Open Kanban Board
                </Button>
              </Box>

              {loading && tasks.length === 0 ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : tasks.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
                  No tasks assigned yet. Ask the AI Assistant to create one!
                </Typography>
              ) : (
                <List sx={{ p: 0 }}>
                  {tasks.map((task, idx) => (
                    <ListItem
                      key={task._id}
                      sx={{
                        px: 0,
                        py: 1.1,
                        borderBottom: idx < tasks.length - 1 ? "1px solid #f1f5f9" : "none"
                      }}
                      secondaryAction={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                          <Typography variant="caption" color="#ea580c" fontWeight={600} sx={{ display: { xs: "none", sm: "block" } }}>
                            {task.dueLabel}
                          </Typography>
                          <Chip
                            label={task.priority}
                            size="small"
                            color={
                              task.priority === "High"
                                ? "error"
                                : task.priority === "Medium"
                                ? "warning"
                                : "info"
                            }
                            sx={{ fontWeight: 700, fontSize: "0.7rem", height: 22 }}
                          />
                        </Box>
                      }
                    >
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Checkbox checked={task.done} onChange={() => handleToggleDone(task)} size="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            color="#1e293b"
                            sx={{ textDecoration: task.done ? "line-through" : "none" }}
                          >
                            {task.title}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="#64748b">
                            {task.status}
                          </Typography>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Your Progress
                </Typography>
                <Typography variant="body2" fontWeight={800} color="#16a34a">
                  {progressPct}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={progressPct}
                sx={{
                  height: 10,
                  borderRadius: 5,
                  bgcolor: "#e2e8f0",
                  "& .MuiLinearProgress-bar": {
                    bgcolor: "#10b981",
                    borderRadius: 5
                  }
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Right: Ask AI Assistant + Status Summary */}
        <Grid item xs={12} md={5} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Card
            sx={{
              borderRadius: 3,
              boxShadow: "0 2px 10px rgba(15,23,42,0.04)",
              border: "1px solid #dbeafe",
              background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
              flex: 1
            }}
          >
            <CardContent sx={{ p: 3, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%" }}>
              <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
                Ask AI Assistant
              </Typography>
              <Avatar sx={{ width: 68, height: 68, bgcolor: "#2563eb", mb: 2 }}>
                <SmartToyIcon sx={{ fontSize: 38 }} />
              </Avatar>
              <Typography variant="body2" color="#475569" sx={{ mb: 2.5, maxWidth: 260 }}>
                Create tasks, update status, or submit your GitHub URL directly in AI chat!
              </Typography>
              <Button
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                sx={{
                  borderRadius: 2,
                  px: 3,
                  py: 1,
                  fontWeight: 700,
                  background: "linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)"
                }}
              >
                Start Chat
              </Button>
            </CardContent>
          </Card>

          <Card
            sx={{
              borderRadius: 3,
              boxShadow: "0 2px 10px rgba(15,23,42,0.04)",
              border: "1px solid #fde68a",
              bgcolor: "#fefce8"
            }}
          >
            <CardContent sx={{ p: 2.5, display: "flex", alignItems: "center", gap: 2 }}>
              <Avatar sx={{ width: 48, height: 48, bgcolor: "#fef08a", color: "#ca8a04" }}>
                <EmojiEventsIcon />
              </Avatar>
              <Box>
                <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                  {liveStats?.completedTasks > 0 ? "Keep Going!" : "Ready to Start"}
                </Typography>
                <Typography variant="caption" color="#475569">
                  {liveStats?.completedTasks ?? 0} of {liveStats?.totalTasks ?? 0} tasks completed ({progressPct}%).
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StudentDashboard;
