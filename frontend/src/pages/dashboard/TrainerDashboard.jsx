import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  LinearProgress,
  Avatar,
  Chip
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PeopleIcon from "@mui/icons-material/People";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import StarIcon from "@mui/icons-material/Star";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AddTaskIcon from "@mui/icons-material/AddTask";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import RateReviewIcon from "@mui/icons-material/RateReview";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import dashboardApi from "../../api/dashboardApi.js";

const TrainerDashboard = () => {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuth();
  const [liveStats, setLiveStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRealtimeData = useCallback(async () => {
    try {
      const res = await dashboardApi.getStats().catch(() => null);
      if (res?.stats) setLiveStats(res.stats);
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
  const inProgressTasks = liveStats?.inProgressTasks ?? 0;
  const pendingTasks = liveStats?.pendingTasks ?? 0;
  const underReviewTasks = liveStats?.underReviewTasks ?? 0;
  const completionRate = liveStats?.completionRate ?? 0;
  const studentCount = liveStats?.roleCounts?.students ?? 0;
  const batchStats = liveStats?.batchStats || [];

  const completedPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const inProgressPct = totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0;
  const pendingPct = Math.max(0, 100 - completedPct - inProgressPct);

  const statCards = [
    {
      label: "Total Tasks",
      value: totalTasks,
      sub: `${inProgressTasks} in progress`,
      icon: <CheckCircleIcon sx={{ color: "#7c3aed" }} />,
      iconBg: "#f5f3ff"
    },
    {
      label: "Active Students",
      value: studentCount,
      sub: `${batchStats.length} active batch(es)`,
      icon: <PeopleIcon sx={{ color: "#16a34a" }} />,
      iconBg: "#f0fdf4"
    },
    {
      label: "Pending Reviews",
      value: underReviewTasks,
      sub: `${liveStats?.needsRevisionTasks ?? 0} needs revision`,
      icon: <PendingActionsIcon sx={{ color: "#ea580c" }} />,
      iconBg: "#fff7ed"
    },
    {
      label: "Completion Rate",
      value: `${completionRate}%`,
      sub: `${completedTasks} completed`,
      icon: <StarIcon sx={{ color: "#2563eb" }} />,
      iconBg: "#eff6ff"
    }
  ];

  const donutBg =
    totalTasks > 0
      ? `conic-gradient(#10b981 0% ${completedPct}%, #3b82f6 ${completedPct}% ${completedPct + inProgressPct}%, #f59e0b ${completedPct + inProgressPct}% 100%)`
      : "#e2e8f0";

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto" }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#0f172a">
            Welcome, {user?.name || "Trainer"}!
          </Typography>
          <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
            Real-time overview of assignments, batches, and student submissions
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

      {/* Middle 2 Columns: Live Task Overview Donut & Live Batches */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2.5 }}>
                Task Overview
              </Typography>

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-around", flexWrap: "wrap", gap: 3 }}>
                <Box
                  sx={{
                    width: 150,
                    height: 150,
                    borderRadius: "50%",
                    background: donutBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Box
                    sx={{
                      width: 96,
                      height: 96,
                      borderRadius: "50%",
                      bgcolor: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <Typography variant="h5" fontWeight={800} color="#0f172a">
                      {completionRate}%
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 12, color: "#10b981" }} />
                    <Typography variant="body2" fontWeight={600} color="#334155">
                      Completed ({completedPct}%)
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 12, color: "#3b82f6" }} />
                    <Typography variant="body2" fontWeight={600} color="#334155">
                      In Progress ({inProgressPct}%)
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <FiberManualRecordIcon sx={{ fontSize: 12, color: "#f59e0b" }} />
                    <Typography variant="body2" fontWeight={600} color="#334155">
                      Todo / Review ({totalTasks > 0 ? pendingPct : 0}%)
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 10px rgba(15,23,42,0.04)", border: "1px solid #e2e8f0", height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Your Batches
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

              {batchStats.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                  No batch tasks yet. Create tasks to track batch progress.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.2 }}>
                  {batchStats.slice(0, 4).map((b) => (
                    <Box key={b.batch}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.6 }}>
                        <Box>
                          <Typography variant="body2" fontWeight={700} color="#1e293b">
                            {b.batch}
                          </Typography>
                          <Typography variant="caption" color="#64748b">
                            {b.completed} / {b.total} tasks completed
                          </Typography>
                        </Box>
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
                            bgcolor: b.completionRate >= 70 ? "#10b981" : "#06b6d4",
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
      </Grid>

      {/* Bottom 2 Columns: Quick Actions & Ask AI Assistant */}
      <Grid container spacing={2.5}>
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
                    startIcon={<AddTaskIcon />}
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.3, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8", fontWeight: 600 }}
                  >
                    Create Task
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<GroupAddIcon />}
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.3, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d", fontWeight: 600 }}
                  >
                    Assign to Batch
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<RateReviewIcon />}
                    onClick={() => navigate("/tasks")}
                    sx={{ py: 1.3, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#f5f3ff", borderColor: "#ddd6fe", color: "#6d28d9", fontWeight: 600 }}
                  >
                    View Submissions
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<AutoAwesomeIcon />}
                    onClick={() => navigate("/ai")}
                    sx={{ py: 1.3, borderRadius: 2, justifyContent: "flex-start", bgcolor: "#fff7ed", borderColor: "#fed7aa", color: "#c2410c", fontWeight: 600 }}
                  >
                    AI Studio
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
              border: "1px solid #dbeafe",
              background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
              height: "100%"
            }}
          >
            <CardContent sx={{ p: 3, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, height: "100%" }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Avatar sx={{ width: 56, height: 56, bgcolor: "#2563eb" }}>
                  <SmartToyIcon sx={{ fontSize: 30 }} />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                    Ask AI Assistant
                  </Typography>
                  <Typography variant="body2" color="#475569">
                    Create, update, or verify student submissions directly via chat.
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="contained"
                onClick={() => (outletCtx.openAiChat ? outletCtx.openAiChat() : navigate("/ai"))}
                sx={{ minWidth: 44, height: 44, borderRadius: 2.5 }}
              >
                <ArrowForwardIcon />
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TrainerDashboard;
