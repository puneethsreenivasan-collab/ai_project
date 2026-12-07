import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Avatar,
  Chip,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  LinearProgress
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import PhoneCallbackIcon from "@mui/icons-material/PhoneCallback";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import EventRepeatIcon from "@mui/icons-material/EventRepeat";
import AssessmentIcon from "@mui/icons-material/Assessment";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import dashboardApi from "../../api/dashboardApi.js";
import taskApi from "../../api/taskApi.js";

const MentorDashboard = () => {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuth();
  const [liveStats, setLiveStats] = useState(null);
  const [attentionTasks, setAttentionTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRealtimeData = useCallback(async () => {
    try {
      const [statsRes, overdueRes, tasksRes] = await Promise.all([
        dashboardApi.getStats().catch(() => null),
        dashboardApi.getOverdueTasks().catch(() => null),
        taskApi.getTasks({ limit: 20 }).catch(() => null)
      ]);
      if (statsRes?.stats) setLiveStats(statsRes.stats);

      const combined = [
        ...(overdueRes?.tasks || []),
        ...(tasksRes?.tasks || []).filter((t) =>
          ["Under Review", "Needs Revision"].includes(t.status)
        )
      ];
      const unique = [];
      const seen = new Set();
      for (const t of combined) {
        if (!seen.has(t._id)) {
          seen.add(t._id);
          unique.push(t);
        }
      }
      setAttentionTasks(unique.slice(0, 5));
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

  const totalTasks = liveStats?.totalTasks ?? 0;
  const completedTasks = liveStats?.completedTasks ?? 0;
  const pendingFollowups =
    (liveStats?.underReviewTasks ?? 0) + (liveStats?.needsRevisionTasks ?? 0);
  const overdueCount = liveStats?.overdueTasks ?? 0;
  const completionRate = liveStats?.completionRate ?? 0;
  const studentCount = liveStats?.roleCounts?.students ?? 0;
  const batchStats = liveStats?.batchStats || [];

  const statCards = [
    {
      label: "Active Students",
      value: studentCount,
      sub: `${totalTasks} visible tasks`,
      icon: <PeopleIcon sx={{ color: "#0d9488" }} />,
      iconBg: "#f0fdfa"
    },
    {
      label: "Pending Reviews",
      value: pendingFollowups,
      sub: `${liveStats?.underReviewTasks ?? 0} under review`,
      icon: <PhoneCallbackIcon sx={{ color: "#ea580c" }} />,
      iconBg: "#fff7ed"
    },
    {
      label: "Overdue Tasks",
      value: overdueCount,
      sub: `${liveStats?.needsRevisionTasks ?? 0} needs revision`,
      icon: <WarningAmberIcon sx={{ color: "#dc2626" }} />,
      iconBg: "#fef2f2"
    },
    {
      label: "Completion Rate",
      value: `${completionRate}%`,
      sub: `${completedTasks} completed`,
      icon: <FactCheckIcon sx={{ color: "#2563eb" }} />,
      iconBg: "#eff6ff"
    }
  ];

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto" }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#0f172a">
            Welcome, {user?.name || "Mentor"}!
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
            Real-time student progress, reviews, and support queue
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

      {/* Middle 2 Columns: Live Batch Progress & Tasks Needing Attention */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
                Live Batch Progress
              </Typography>

              {batchStats.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 5, textAlign: "center" }}>
                  No batch tasks found yet.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {batchStats.map((b) => (
                    <Box key={b.batch}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
                        <Typography variant="body2" fontWeight={700} color="#1e293b">
                          {b.batch} ({b.completed}/{b.total} done)
                        </Typography>
                        <Typography variant="body2" fontWeight={700} color="#0f172a">
                          {b.completionRate}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={b.completionRate}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          bgcolor: "#f1f5f9",
                          "& .MuiLinearProgress-bar": {
                            bgcolor: b.completionRate >= 70 ? "#10b981" : "#3b82f6",
                            borderRadius: 4
                          }
                        }}
                      />
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Submissions & Overdue Queue
                </Typography>
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
                  onClick={() => navigate("/tasks")}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  View All
                </Button>
              </Box>

              {attentionTasks.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No overdue tasks or pending reviews right now.
                </Typography>
              ) : (
                <List sx={{ p: 0 }}>
                  {attentionTasks.map((t, idx) => {
                    const person = t.assignedTo?.name || t.userId?.name || "Student";
                    return (
                      <ListItem
                        key={t._id}
                        sx={{
                          px: 0,
                          py: 1.1,
                          borderBottom: idx < attentionTasks.length - 1 ? "1px solid #f1f5f9" : "none"
                        }}
                        secondaryAction={
                          <Chip
                            label={t.status}
                            size="small"
                            color={t.status === "Under Review" ? "warning" : "error"}
                            sx={{ fontWeight: 700, fontSize: "0.7rem", height: 22 }}
                          />
                        }
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ width: 34, height: 34, bgcolor: "#2563eb", fontSize: "0.82rem" }}>
                            {person[0]?.toUpperCase() || "S"}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography variant="body2" fontWeight={700} color="#1e293b" noWrap sx={{ maxWidth: 180 }}>
                              {t.title}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="#64748b">
                              {person} • {t.batch || "All Batches"}
                            </Typography>
                          }
                        />
                      </ListItem>
                    );
                  })}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Bottom 2 Columns: Quick Actions & AI Suggestion */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
                Quick Actions
              </Typography>
              <Grid container spacing={1.5}>
                <Grid item xs={6} sm={3}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.5, borderRadius: 2, flexDirection: "column", gap: 0.6, bgcolor: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8", fontWeight: 600, fontSize: "0.75rem" }}
                  >
                    <NotificationsActiveIcon fontSize="small" />
                    Review Queue
                  </Button>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.5, borderRadius: 2, flexDirection: "column", gap: 0.6, bgcolor: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d", fontWeight: 600, fontSize: "0.75rem" }}
                  >
                    <EventRepeatIcon fontSize="small" />
                    Create Task
                  </Button>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate("/ai")}
                    sx={{ py: 1.5, borderRadius: 2, flexDirection: "column", gap: 0.6, bgcolor: "#f5f3ff", borderColor: "#ddd6fe", color: "#6d28d9", fontWeight: 600, fontSize: "0.75rem" }}
                  >
                    <AssessmentIcon fontSize="small" />
                    AI Summary
                  </Button>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                    sx={{ py: 1.5, borderRadius: 2, flexDirection: "column", gap: 0.6, bgcolor: "#fff7ed", borderColor: "#fed7aa", color: "#c2410c", fontWeight: 600, fontSize: "0.75rem" }}
                  >
                    <SupportAgentIcon fontSize="small" />
                    Ask AI
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card
            sx={{
              borderRadius: 3,
              boxShadow: "0 2px 10px rgba(15,23,42,0.04)",
              border: "1px solid #bbf7d0",
              bgcolor: "#f0fdf4",
              height: "100%"
            }}
          >
            <CardContent sx={{ p: 3, display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 1.5 }}>
                <LightbulbIcon sx={{ color: "#eab308" }} />
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  AI Suggestion
                </Typography>
              </Box>
              <Typography variant="body2" color="#334155" sx={{ mb: 2 }}>
                {overdueCount > 0 || pendingFollowups > 0
                  ? `${pendingFollowups} submission(s) await review and ${overdueCount} task(s) are overdue. You can ask AI to validate submission URLs automatically.`
                  : "All student tasks are on track! Use AI Assistant to plan upcoming mentorship sessions."}
              </Typography>
              <Box>
                <Button
                  variant="outlined"
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                  sx={{ borderRadius: 2, bgcolor: "#ffffff", textTransform: "none", fontWeight: 600 }}
                >
                  Open AI Assistant
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default MentorDashboard;
