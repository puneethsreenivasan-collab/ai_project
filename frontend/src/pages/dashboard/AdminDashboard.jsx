import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Chip,
  CircularProgress
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import SchoolIcon from "@mui/icons-material/School";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import AddBoxIcon from "@mui/icons-material/AddBox";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import AssessmentIcon from "@mui/icons-material/Assessment";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import { useNavigate, useOutletContext } from "react-router-dom";
import adminApi from "../../api/adminApi.js";
import dashboardApi from "../../api/dashboardApi.js";

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return "Recently";
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(dateStr).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
};

const getStatusColor = (status) => {
  if (status === "Completed") return "#10b981";
  if (status === "Under Review") return "#f59e0b";
  if (status === "Needs Revision") return "#ef4444";
  if (status === "In Progress") return "#3b82f6";
  return "#64748b";
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const [adminStats, setAdminStats] = useState(null);
  const [dashStats, setDashStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRealtimeData = useCallback(async () => {
    try {
      const [adminRes, dashRes, recentRes] = await Promise.all([
        adminApi.getStats().catch(() => null),
        dashboardApi.getStats().catch(() => null),
        dashboardApi.getRecentTasks().catch(() => null)
      ]);
      if (adminRes?.stats) setAdminStats(adminRes.stats);
      if (dashRes?.stats) setDashStats(dashRes.stats);
      if (recentRes?.tasks) setRecentTasks(recentRes.tasks.slice(0, 5));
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

  const roleCounts = dashStats?.roleCounts || {};
  const batchStats = dashStats?.batchStats || [];
  const maxBatchTotal = Math.max(1, ...batchStats.map((b) => b.total || 0));

  const usersByRoleMap = {};
  for (const r of adminStats?.usersByRole || []) {
    usersByRoleMap[r._id] = r.count;
  }

  const studentCount = usersByRoleMap["Student"] ?? roleCounts.students ?? 0;
  const trainerCount = usersByRoleMap["Trainer"] ?? roleCounts.trainers ?? 0;
  const mentorCount =
    ((usersByRoleMap["Mentor"] || 0) + (usersByRoleMap["Support Mentor"] || 0)) ||
    roleCounts.mentors ||
    0;
  const totalTasks = adminStats?.totalTasks ?? dashStats?.totalTasks ?? 0;
  const completionRate = adminStats?.completionRate ?? dashStats?.completionRate ?? 0;
  const overdueTasks = adminStats?.overdueTasks ?? dashStats?.overdueTasks ?? 0;

  const statCards = [
    {
      label: "Total Students",
      value: studentCount.toLocaleString(),
      sub: `${adminStats?.totalUsers ?? roleCounts.totalUsers ?? 0} total users`,
      icon: <PeopleIcon sx={{ color: "#2563eb" }} />,
      iconBg: "#eff6ff"
    },
    {
      label: "Total Trainers",
      value: trainerCount.toLocaleString(),
      sub: "Active faculty",
      icon: <SchoolIcon sx={{ color: "#16a34a" }} />,
      iconBg: "#f0fdf4"
    },
    {
      label: "Total Mentors",
      value: mentorCount.toLocaleString(),
      sub: "Mentors & Support",
      icon: <SupervisorAccountIcon sx={{ color: "#ea580c" }} />,
      iconBg: "#fff7ed"
    },
    {
      label: "Total Tasks",
      value: totalTasks.toLocaleString(),
      sub: `${completionRate}% completed`,
      icon: <AssignmentTurnedInIcon sx={{ color: "#0d9488" }} />,
      iconBg: "#f0fdfa"
    }
  ];

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto" }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#0f172a">
            Organization Overview
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
            Real-time metrics across users, batches, and tasks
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
                      {loading && !adminStats ? "—" : card.value}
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

      {/* Middle 2 Columns: Live Batch Performance Chart & Recent Activities */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Live Batch Performance
                </Typography>
                <Box sx={{ display: "flex", gap: 2 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 10, color: "#3b82f6" }} />
                    <Typography variant="caption" color="#64748b" fontWeight={600}>
                      Completed
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 10, color: "#f59e0b" }} />
                    <Typography variant="caption" color="#64748b" fontWeight={600}>
                      Pending
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 10, color: "#ef4444" }} />
                    <Typography variant="caption" color="#64748b" fontWeight={600}>
                      Overdue
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {batchStats.length === 0 ? (
                <Box sx={{ py: 7, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    No batch task data yet. Create tasks to see live batch analytics.
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-around", height: 190, pt: 2, borderBottom: "1px solid #e2e8f0" }}>
                    {batchStats.map((item) => {
                      const scale = 140 / maxBatchTotal;
                      return (
                        <Box key={item.batch} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                          <Box sx={{ display: "flex", alignItems: "flex-end", gap: 0.8, height: 150 }}>
                            <Box
                              title={`Completed: ${item.completed}`}
                              sx={{
                                width: 18,
                                height: `${Math.max(4, item.completed * scale)}px`,
                                bgcolor: "#3b82f6",
                                borderRadius: "4px 4px 0 0"
                              }}
                            />
                            <Box
                              title={`Pending: ${item.pending}`}
                              sx={{
                                width: 18,
                                height: `${Math.max(4, item.pending * scale)}px`,
                                bgcolor: "#f59e0b",
                                borderRadius: "4px 4px 0 0"
                              }}
                            />
                            <Box
                              title={`Overdue: ${item.overdue}`}
                              sx={{
                                width: 18,
                                height: `${Math.max(4, item.overdue * scale)}px`,
                                bgcolor: "#ef4444",
                                borderRadius: "4px 4px 0 0",
                                opacity: 0.85
                              }}
                            />
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "space-around", pt: 1.2 }}>
                    {batchStats.map((item) => (
                      <Typography key={item.batch} variant="caption" fontWeight={600} color="#475569">
                        {item.batch} ({item.total})
                      </Typography>
                    ))}
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Recent Task Activity
                </Typography>
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
                  onClick={() => navigate("/admin")}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  View All
                </Button>
              </Box>

              {loading && recentTasks.length === 0 ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : recentTasks.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No recent task activity yet.
                </Typography>
              ) : (
                <List sx={{ p: 0 }}>
                  {recentTasks.map((t, idx) => {
                    const dotColor = getStatusColor(t.status);
                    return (
                      <ListItem
                        key={t._id}
                        sx={{
                          px: 0,
                          py: 1.1,
                          borderBottom: idx < recentTasks.length - 1 ? "1px solid #f1f5f9" : "none"
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              bgcolor: `${dotColor}18`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center"
                            }}
                          >
                            <FiberManualRecordIcon sx={{ fontSize: 10, color: dotColor }} />
                          </Box>
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" fontWeight={600} color="#1e293b" noWrap>
                              {t.title}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="#94a3b8">
                              {t.status} • {t.batch || t.assignedRole || "General"} • {formatRelativeTime(t.updatedAt || t.createdAt)}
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

      {/* Bottom 2 Columns: AI Insights & Quick Actions */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                <AutoAwesomeIcon sx={{ color: "#ec4899", fontSize: 20 }} />
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  AI Insights
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, flex: 1 }}>
                  <Avatar sx={{ width: 48, height: 48, bgcolor: "#eff6ff", color: "#2563eb" }}>
                    <SmartToyIcon />
                  </Avatar>
                  <Typography variant="body2" color="#334155" fontWeight={500}>
                    Overall completion rate is <strong>{completionRate}%</strong> across {totalTasks} task(s), with <strong>{overdueTasks}</strong> overdue.
                  </Typography>
                </Box>
                <Button
                  variant="outlined"
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                  sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
                >
                  View Details
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
                Quick Actions
              </Typography>
              <Grid container spacing={1.5}>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<AddBoxIcon />}
                    onClick={() => navigate("/admin")}
                    sx={{ py: 1.2, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#f8fafc", borderColor: "#e2e8f0", color: "#1e293b", fontWeight: 600 }}
                  >
                    Manage Users
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<AssignmentIndIcon />}
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.2, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#f8fafc", borderColor: "#e2e8f0", color: "#1e293b", fontWeight: 600 }}
                  >
                    Assign Task
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<AssessmentIcon />}
                    onClick={() => navigate("/admin")}
                    sx={{ py: 1.2, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#f8fafc", borderColor: "#e2e8f0", color: "#1e293b", fontWeight: 600 }}
                  >
                    Cross-Check
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<SmartToyIcon />}
                    onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                    sx={{ py: 1.2, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8", fontWeight: 600 }}
                  >
                    Ask AI
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AdminDashboard;
