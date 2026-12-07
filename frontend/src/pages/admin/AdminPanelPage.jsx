import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Tabs,
  Tab,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  TextField,
  MenuItem,
  Button,
  CircularProgress,
  Alert,
  Tooltip,
  InputAdornment,
  Snackbar
} from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PeopleIcon from "@mui/icons-material/People";
import AssignmentIcon from "@mui/icons-material/Assignment";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import SearchIcon from "@mui/icons-material/Search";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import AddIcon from "@mui/icons-material/Add";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RateReviewIcon from "@mui/icons-material/RateReview";
import adminApi from "../../api/adminApi.js";
import taskApi from "../../api/taskApi.js";
import aiApi from "../../api/aiApi.js";
import { useAuth } from "../../context/AuthContext.jsx";
import TaskCard from "../../components/tasks/TaskCard.jsx";
import TaskDialog from "../../components/tasks/TaskDialog.jsx";
import ReviewDialog from "../../components/tasks/ReviewDialog.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";

const ALL_ROLES = [
  "Admin",
  "Reporting Manager",
  "Trainer",
  "Mentor",
  "Support Mentor",
  "Placement Team",
  "Student"
];

const BATCH_OPTIONS = ["", "Batch 2026-A", "Batch 2026-B", "Batch 2026-C", "All Batches"];

const AdminPanelPage = () => {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [snackMsg, setSnackMsg] = useState("");

  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
    usersByRole: [],
    tasksByRole: []
  });

  // Users state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("All");
  const [deleteUserId, setDeleteUserId] = useState(null);

  // All Tasks state
  const [tasks, setTasks] = useState([]);
  const [taskSearch, setTaskSearch] = useState("");
  const [taskRoleFilter, setTaskRoleFilter] = useState("All");
  const [taskBatchFilter, setTaskBatchFilter] = useState("All");
  const [taskStatusFilter, setTaskStatusFilter] = useState("All");

  // Task Modal state
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [deleteTaskId, setDeleteTaskId] = useState(null);
  const [reviewTaskItem, setReviewTaskItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const isManager =
    currentUser?.role === "Admin" || currentUser?.role === "Reporting Manager";

  const fetchOverviewAndUsers = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const [statsRes, usersRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({
          role: userRoleFilter !== "All" ? userRoleFilter : undefined,
          search: userSearch || undefined
        })
      ]);
      setStats(statsRes.stats || {});
      setUsers(usersRes.users || []);
    } catch (err) {
      setErrorMsg(err.message || "Failed to load admin panel data.");
    } finally {
      setLoading(false);
    }
  }, [userRoleFilter, userSearch]);

  const fetchAllTasks = useCallback(async () => {
    try {
      const res = await adminApi.getAllTasks({
        assignedRole: taskRoleFilter !== "All" ? taskRoleFilter : undefined,
        batch: taskBatchFilter !== "All" ? taskBatchFilter : undefined,
        status: taskStatusFilter !== "All" ? taskStatusFilter : undefined,
        search: taskSearch || undefined
      });
      setTasks(res.tasks || []);
    } catch (err) {
      setErrorMsg(err.message || "Failed to load organization tasks.");
    }
  }, [taskRoleFilter, taskBatchFilter, taskStatusFilter, taskSearch]);

  useEffect(() => {
    if (isManager) {
      fetchOverviewAndUsers();
    }
  }, [isManager, fetchOverviewAndUsers]);

  useEffect(() => {
    if (isManager) {
      fetchAllTasks();
    }
  }, [isManager, fetchAllTasks]);

  if (!isManager) {
    return (
      <Box sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>
        <Alert severity="error">
          Access Restricted: Only <strong>Admin</strong> or <strong>Reporting Manager</strong> accounts can access the Organization Control Panel.
        </Alert>
      </Box>
    );
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminApi.updateUserRole(userId, { role: newRole });
      setSnackMsg(`User role updated to ${newRole}`);
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to update role");
    }
  };

  const handleBatchChange = async (userId, currentRole, newBatch) => {
    try {
      await adminApi.updateUserRole(userId, { role: currentRole, batch: newBatch });
      setSnackMsg(`User batch updated to ${newBatch || "None"}`);
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to update batch");
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      const res = await adminApi.toggleUserStatus(userId);
      setSnackMsg(res.message || "User status updated");
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to update user status");
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    setActionLoading(true);
    try {
      await adminApi.deleteUser(deleteUserId);
      setDeleteUserId(null);
      setSnackMsg("User and their tasks deleted");
      fetchOverviewAndUsers();
      fetchAllTasks();
    } catch (err) {
      setErrorMsg(err.message || "Failed to delete user");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveTask = async (taskData) => {
    setActionLoading(true);
    try {
      if (selectedTask) {
        await taskApi.updateTask(selectedTask._id, taskData);
        setSnackMsg("Task updated successfully");
      } else {
        await taskApi.createTask(taskData);
        setSnackMsg("Task assigned successfully");
      }
      setTaskDialogOpen(false);
      setSelectedTask(null);
      fetchOverviewAndUsers();
      fetchAllTasks();
    } catch (err) {
      setErrorMsg(err.message || "Failed to save task");
    } finally {
      setActionLoading(false);
    }
  };

  const handleTaskStatusChange = async (taskId, nextStatus) => {
    try {
      await taskApi.updateTaskStatus(taskId, nextStatus);
      fetchAllTasks();
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to update task status");
    }
  };

  const handleReviewTaskWork = async (taskId, payload) => {
    setActionLoading(true);
    try {
      await taskApi.reviewTask(taskId, payload);
      setReviewTaskItem(null);
      setSnackMsg(
        payload.status === "Completed"
          ? "Task approved & marked Completed!"
          : "Revision requested from student."
      );
      fetchAllTasks();
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to review task");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTaskId) return;
    setActionLoading(true);
    try {
      await taskApi.deleteTask(deleteTaskId);
      setDeleteTaskId(null);
      setSnackMsg("Task deleted");
      fetchAllTasks();
      fetchOverviewAndUsers();
    } catch (err) {
      setErrorMsg(err.message || "Failed to delete task");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSeedDemo = async () => {
    setActionLoading(true);
    try {
      await taskApi.seedEnterpriseDemo();
      setSnackMsg("Enterprise multi-role workflow demo tasks loaded!");
      fetchOverviewAndUsers();
      fetchAllTasks();
    } catch (err) {
      setErrorMsg(err.message || "Failed to seed demo data");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto" }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          mb: 3
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <AdminPanelSettingsIcon color="primary" sx={{ fontSize: 36 }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>
              Reporting Manager & Admin Panel
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Central oversight across Students, Mentors, Support Mentors, Trainers & Placement Team
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            startIcon={<RocketLaunchIcon />}
            onClick={handleSeedDemo}
            disabled={actionLoading}
          >
            Load Demo Workflow
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setSelectedTask(null);
              setTaskDialogOpen(true);
            }}
          >
            Assign New Task
          </Button>
        </Box>
      </Box>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg("")}>
          {errorMsg}
        </Alert>
      )}

      {/* Platform KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: "4px solid #7c3aed" }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  TOTAL USERS
                </Typography>
                <PeopleIcon sx={{ color: "#7c3aed", fontSize: 20 }} />
              </Box>
              <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>
                {stats.totalUsers || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Registered across all roles
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: "4px solid #4f46e5" }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  ORGANIZATION TASKS
                </Typography>
                <AssignmentIcon color="primary" fontSize="small" />
              </Box>
              <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>
                {stats.totalTasks || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stats.inProgressTasks || 0} actively in progress
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: "4px solid #10b981" }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  COMPLETED
                </Typography>
                <CheckCircleIcon color="success" fontSize="small" />
              </Box>
              <Typography variant="h4" fontWeight={800} color="success.dark" sx={{ mt: 0.5 }}>
                {stats.completedTasks || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stats.completionRate || 0}% overall completion
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: "4px solid #ef4444" }}>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  OVERDUE TASKS
                </Typography>
                <WarningAmberIcon color="error" fontSize="small" />
              </Box>
              <Typography variant="h4" fontWeight={800} color="error.main" sx={{ mt: 0.5 }}>
                {stats.overdueTasks || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Requires manager follow-up
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Role Distribution Summary */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, border: "1px solid #e2e8f0", borderRadius: 2 }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
          Team Breakdown by Role
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {(stats.usersByRole || []).map((item) => (
            <Chip
              key={item._id || "Unknown"}
              label={`${item._id || "Unassigned"}: ${item.count} user(s)`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 600 }}
            />
          ))}
          {(stats.tasksByRole || []).map((item) => (
            <Chip
              key={`task-${item._id}`}
              label={`${item._id || "General"} Tasks: ${item.count}`}
              size="small"
              sx={{ bgcolor: "#f1f5f9", fontWeight: 600 }}
            />
          ))}
        </Box>
      </Paper>

      {/* Tabs: Users Management | All Organization Tasks | Cross-Check Submissions */}
      <Paper elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 2, overflow: "hidden" }}>
        <Tabs
          value={tab}
          onChange={(_, val) => setTab(val)}
          sx={{ borderBottom: "1px solid #e2e8f0", px: 2, bgcolor: "#f8fafc" }}
        >
          <Tab label={`Users & Roles (${users.length})`} sx={{ fontWeight: 700 }} />
          <Tab label={`All Team Tasks (${tasks.length})`} sx={{ fontWeight: 700 }} />
          <Tab
            label={`Cross-Check Submissions (${tasks.filter((t) => Boolean(t.submissionUrl) || (t.submissionFiles?.length > 0) || t.status === "Under Review").length})`}
            sx={{ fontWeight: 700 }}
          />
        </Tabs>

        {/* TAB 0: USERS MANAGEMENT */}
        {tab === 0 && (
          <Box sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 2.5 }}>
              <TextField
                size="small"
                placeholder="Search by name, email, or batch..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                sx={{ flexGrow: 1, minWidth: 240 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  )
                }}
              />
              <TextField
                select
                size="small"
                label="Filter by Role"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="All">All Roles</MenuItem>
                {ALL_ROLES.map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                      <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((u) => {
                      const isSelf = u._id === currentUser?.id;
                      return (
                        <TableRow key={u._id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {u.name} {isSelf && "(You)"}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="text.secondary">
                              {u.email}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <TextField
                              select
                              size="small"
                              value={u.role || "Student"}
                              onChange={(e) => handleRoleChange(u._id, e.target.value)}
                              sx={{ minWidth: 160 }}
                            >
                              {ALL_ROLES.map((r) => (
                                <MenuItem key={r} value={r}>
                                  {r}
                                </MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                          <TableCell>
                            <TextField
                              select
                              size="small"
                              value={u.batch || ""}
                              onChange={(e) => handleBatchChange(u._id, u.role, e.target.value)}
                              sx={{ minWidth: 135 }}
                            >
                              {BATCH_OPTIONS.map((b) => (
                                <MenuItem key={b || "none"} value={b}>
                                  {b || "None"}
                                </MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={u.isActive !== false ? "Active" : "Inactive"}
                              size="small"
                              color={u.isActive !== false ? "success" : "default"}
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Tooltip title={u.isActive !== false ? "Deactivate" : "Activate"}>
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={isSelf}
                                  onClick={() => handleToggleStatus(u._id)}
                                  color={u.isActive !== false ? "warning" : "success"}
                                >
                                  {u.isActive !== false ? (
                                    <BlockIcon fontSize="small" />
                                  ) : (
                                    <CheckCircleOutlineIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Delete User">
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={isSelf}
                                  onClick={() => setDeleteUserId(u._id)}
                                  color="error"
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}

        {/* TAB 1: ALL ORGANIZATION TASKS */}
        {tab === 1 && (
          <Box sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mb: 3 }}>
              <TextField
                size="small"
                placeholder="Search all tasks..."
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                sx={{ flexGrow: 1, minWidth: 200 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  )
                }}
              />
              <TextField
                select
                size="small"
                label="Assigned Role"
                value={taskRoleFilter}
                onChange={(e) => setTaskRoleFilter(e.target.value)}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="All">All Roles</MenuItem>
                {ALL_ROLES.map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Batch"
                value={taskBatchFilter}
                onChange={(e) => setTaskBatchFilter(e.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="All">All Batches</MenuItem>
                <MenuItem value="Batch 2026-A">Batch 2026-A</MenuItem>
                <MenuItem value="Batch 2026-B">Batch 2026-B</MenuItem>
                <MenuItem value="Batch 2026-C">Batch 2026-C</MenuItem>
                <MenuItem value="All Batches">Organization-wide</MenuItem>
              </TextField>
              <TextField
                select
                size="small"
                label="Status"
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                sx={{ minWidth: 135 }}
              >
                <MenuItem value="All">All Statuses</MenuItem>
                <MenuItem value="Todo">Todo</MenuItem>
                <MenuItem value="In Progress">In Progress</MenuItem>
                <MenuItem value="Under Review">Under Review</MenuItem>
                <MenuItem value="Needs Revision">Needs Revision</MenuItem>
                <MenuItem value="Completed">Completed / Approved</MenuItem>
              </TextField>
            </Box>

            {tasks.length === 0 ? (
              <Alert severity="info">
                No tasks match your filters. Click "Assign New Task" or "Load Demo Workflow" to populate.
              </Alert>
            ) : (
              <Grid container spacing={2.5}>
                {tasks.map((task) => (
                  <Grid item xs={12} sm={6} md={4} key={task._id}>
                    <TaskCard
                      task={task}
                      onEdit={(t) => {
                        setSelectedTask(t);
                        setTaskDialogOpen(true);
                      }}
                      onDelete={(id) => setDeleteTaskId(id)}
                      onStatusChange={handleTaskStatusChange}
                      onOpenReview={(t) => setReviewTaskItem(t)}
                    />
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}

        {/* TAB 2: ADMIN CROSS-CHECK SUBMISSIONS */}
        {tab === 2 && (
          <Box sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
              Admin Submission Cross-Check & AI Verification
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Inspect student submission URLs, run AI URL/code verification, or manually approve/request revisions.
            </Typography>

            {tasks.filter((t) => Boolean(t.submissionUrl) || (t.submissionFiles?.length > 0) || t.status === "Under Review").length === 0 ? (
              <Alert severity="info">No student submissions found yet.</Alert>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                      <TableCell sx={{ fontWeight: 700 }}>Task</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Role / Batch</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Submission URL & Files</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Review Feedback</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Cross-Check Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tasks
                      .filter((t) => Boolean(t.submissionUrl) || (t.submissionFiles?.length > 0) || t.status === "Under Review")
                      .map((task) => (
                        <TableRow key={task._id} hover>
                          <TableCell sx={{ maxWidth: 220 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {task.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {task.assignedTo?.name || task.userId?.name || "Student"}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" display="block" fontWeight={600}>
                              {task.assignedRole || "Student"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {task.batch || "All Batches"}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 240 }}>
                            {task.submissionUrl && (
                              <Button
                                size="small"
                                href={task.submissionUrl}
                                target="_blank"
                                rel="noreferrer"
                                endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                                sx={{ textTransform: "none", justifyContent: "flex-start" }}
                              >
                                {task.submissionUrl.length > 32
                                  ? `${task.submissionUrl.slice(0, 32)}...`
                                  : task.submissionUrl}
                              </Button>
                            )}
                            {task.submissionFiles?.length > 0 && (
                              <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 0.4 }}>
                                {task.submissionFiles.map((f, idx) => (
                                  <Chip
                                    key={`${f.fileName}-${idx}`}
                                    component="a"
                                    href={f.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    clickable
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    label={f.fileName}
                                    sx={{ height: 20, fontSize: "0.68rem" }}
                                  />
                                ))}
                              </Box>
                            )}
                            {!task.submissionUrl && !(task.submissionFiles?.length > 0) && (
                              <Typography variant="caption" color="text.secondary">
                                No URL / Files
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={task.status}
                              size="small"
                              color={
                                task.status === "Completed"
                                  ? "success"
                                  : task.status === "Needs Revision"
                                  ? "error"
                                  : "warning"
                              }
                              sx={{ fontWeight: 700 }}
                            />
                          </TableCell>
                          <TableCell sx={{ maxWidth: 240 }}>
                            <Typography variant="caption" color="text.secondary">
                              {task.reviewFeedback || "—"}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                              <Button
                                size="small"
                                variant="outlined"
                                color="secondary"
                                startIcon={<SmartToyIcon />}
                                disabled={(!task.submissionUrl && !(task.submissionFiles?.length > 0)) || actionLoading}
                                onClick={async () => {
                                  setActionLoading(true);
                                  try {
                                    const res = await aiApi.verifySubmission(task._id);
                                    setSnackMsg(res?.message || "AI cross-check completed!");
                                    fetchAllTasks();
                                    fetchOverviewAndUsers();
                                  } catch (err) {
                                    setErrorMsg(err.message || "AI verification failed.");
                                  } finally {
                                    setActionLoading(false);
                                  }
                                }}
                              >
                                AI Verify
                              </Button>
                              <Button
                                size="small"
                                variant="contained"
                                color="warning"
                                startIcon={<RateReviewIcon />}
                                onClick={() => setReviewTaskItem(task)}
                              >
                                Review
                              </Button>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}
      </Paper>

      {/* Task Creation / Edit Modal */}
      <TaskDialog
        open={taskDialogOpen}
        taskToEdit={selectedTask}
        onClose={() => {
          setTaskDialogOpen(false);
          setSelectedTask(null);
        }}
        onSave={handleSaveTask}
        loading={actionLoading}
      />

      {/* Review Dialog */}
      <ReviewDialog
        open={Boolean(reviewTaskItem)}
        task={reviewTaskItem}
        onClose={() => setReviewTaskItem(null)}
        onReview={handleReviewTaskWork}
        loading={actionLoading}
      />

      {/* Delete User Confirm */}
      <ConfirmDialog
        open={Boolean(deleteUserId)}
        title="Delete User"
        message="Are you sure you want to delete this user and all tasks they created? This cannot be undone."
        confirmText="Delete User"
        confirmColor="error"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteUserId(null)}
        loading={actionLoading}
      />

      {/* Delete Task Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTaskId)}
        title="Delete Task"
        message="Are you sure you want to delete this task?"
        confirmText="Delete Task"
        confirmColor="error"
        onConfirm={handleDeleteTask}
        onCancel={() => setDeleteTaskId(null)}
        loading={actionLoading}
      />

      <Snackbar
        open={Boolean(snackMsg)}
        autoHideDuration={3500}
        onClose={() => setSnackMsg("")}
        message={snackMsg}
      />
    </Box>
  );
};

export default AdminPanelPage;
