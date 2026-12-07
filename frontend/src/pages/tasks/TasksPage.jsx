import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  Grid,
  Pagination,
  CircularProgress,
  Alert,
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
  MenuItem,
  TextField,
  Link as MuiLink,
  Collapse
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ViewKanbanIcon from "@mui/icons-material/ViewKanban";
import TableRowsIcon from "@mui/icons-material/TableRows";
import GridViewIcon from "@mui/icons-material/GridView";
import FilterListIcon from "@mui/icons-material/FilterList";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { useOutletContext } from "react-router-dom";
import TaskCard from "../../components/tasks/TaskCard.jsx";
import KanbanBoard from "../../components/tasks/KanbanBoard.jsx";
import TaskFilters from "../../components/tasks/TaskFilters.jsx";
import TaskDialog from "../../components/tasks/TaskDialog.jsx";
import SubmissionDialog from "../../components/tasks/SubmissionDialog.jsx";
import ReviewDialog from "../../components/tasks/ReviewDialog.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import taskApi from "../../api/taskApi.js";
import { useAuth } from "../../context/AuthContext.jsx";

const STATUS_OPTIONS = ["Todo", "In Progress", "Under Review", "Needs Revision", "Completed"];

const TasksPage = () => {
  const { user } = useAuth();
  const isStudent = user?.role === "Student";
  const outletCtx = useOutletContext() || {};
  const [viewMode, setViewMode] = useState("kanban"); // "kanban" | "table" | "grid"
  const [showFilters, setShowFilters] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filter & Pagination state
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    category: "",
    assignedRole: "",
    batch: "",
    page: 1,
    limit: 50
  });

  // Modal states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState("Todo");
  const [selectedTask, setSelectedTask] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [submitTaskItem, setSubmitTaskItem] = useState(null);
  const [reviewTaskItem, setReviewTaskItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taskApi.getTasks({
        ...filters,
        limit: viewMode === "kanban" ? 100 : filters.limit
      });
      setTasks(res.tasks || []);
      setTotalTasks(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error("Failed to load tasks:", err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, viewMode]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const handleExternalUpdate = () => {
      fetchTasks();
    };
    window.addEventListener("taskflow:tasks-updated", handleExternalUpdate);
    return () => window.removeEventListener("taskflow:tasks-updated", handleExternalUpdate);
  }, [fetchTasks]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      status: "",
      priority: "",
      category: "",
      assignedRole: "",
      batch: "",
      page: 1,
      limit: 50
    });
  };

  const handlePageChange = (event, value) => {
    setFilters((prev) => ({ ...prev, page: value }));
  };

  const handleOpenCreate = (status = "Todo") => {
    setSelectedTask(null);
    setDefaultStatus(typeof status === "string" ? status : "Todo");
    setDialogOpen(true);
  };

  const handleOpenEdit = (task) => {
    setSelectedTask(task);
    setDialogOpen(true);
  };

  const handleSaveTask = async (taskData) => {
    setActionLoading(true);
    try {
      if (selectedTask) {
        await taskApi.updateTask(selectedTask._id, taskData);
      } else {
        await taskApi.createTask(taskData);
      }
      setDialogOpen(false);
      fetchTasks();
    } catch (err) {
      alert(err.message || "Failed to save task.");
    } finally {
      setActionLoading(false);
    }
  };

  // Optimistic status update for smooth Drag & Drop and quick status changes
  const handleStatusChange = async (taskId, nextStatus) => {
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: nextStatus } : t))
    );
    try {
      await taskApi.updateTaskStatus(taskId, nextStatus);
    } catch (err) {
      setTasks(previousTasks);
      setFeedbackBanner({
        severity: "error",
        text: err.message || "Failed to move task."
      });
    }
  };

  const handleSubmitWork = async (taskId, payload) => {
    setActionLoading(true);
    try {
      const res = await taskApi.submitTask(taskId, payload);
      setSubmitTaskItem(null);
      setFeedbackBanner({
        severity: res?.aiVerification?.overallVerdict === "Needs Revision" ? "warning" : "success",
        text: res?.message || "Task submitted successfully!"
      });
      fetchTasks();
    } catch (err) {
      alert(err.message || "Failed to submit assignment.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewWork = async (taskId, payload) => {
    setActionLoading(true);
    try {
      await taskApi.reviewTask(taskId, payload);
      setReviewTaskItem(null);
      fetchTasks();
    } catch (err) {
      alert(err.message || "Failed to review assignment.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    setActionLoading(true);
    try {
      await taskApi.deleteTask(deleteId);
      setDeleteId(null);
      fetchTasks();
    } catch (err) {
      alert(err.message || "Failed to delete task.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1440, mx: "auto" }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          mb: 2
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Task Workspace
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Drag and drop tasks across workflow stages or switch views ({totalTasks} total)
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
          {outletCtx.openAiChat && (
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<SmartToyIcon />}
              onClick={outletCtx.openAiChat}
              sx={{ fontWeight: 700 }}
            >
              Ask AI Assistant
            </Button>
          )}
          {!isStudent && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenCreate("Todo")}
              sx={{ py: 1, px: 2.5, fontWeight: 700 }}
            >
              Create Task
            </Button>
          )}
        </Box>
      </Box>

      {/* View Switcher Bar (Kanban | Table | Grid) + Filter Toggle */}
      <Paper
        elevation={0}
        sx={{
          px: 2,
          mb: 2.5,
          borderRadius: 2.5,
          border: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1
        }}
      >
        <Tabs
          value={viewMode}
          onChange={(_, val) => setViewMode(val)}
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab
            value="kanban"
            icon={<ViewKanbanIcon fontSize="small" />}
            iconPosition="start"
            label="Kanban"
            sx={{ fontWeight: 700, minHeight: 48 }}
          />
          <Tab
            value="table"
            icon={<TableRowsIcon fontSize="small" />}
            iconPosition="start"
            label="Table"
            sx={{ fontWeight: 700, minHeight: 48 }}
          />
          <Tab
            value="grid"
            icon={<GridViewIcon fontSize="small" />}
            iconPosition="start"
            label="Cards"
            sx={{ fontWeight: 700, minHeight: 48 }}
          />
        </Tabs>

        <Button
          size="small"
          variant={showFilters ? "contained" : "outlined"}
          color="inherit"
          startIcon={<FilterListIcon />}
          onClick={() => setShowFilters((prev) => !prev)}
          sx={{ my: 1, fontWeight: 600 }}
        >
          {showFilters ? "Hide Filters" : "Filter"}
        </Button>
      </Paper>

      {/* Collapsible Filter Bar */}
      <Collapse in={showFilters}>
        <TaskFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />
      </Collapse>

      {feedbackBanner && (
        <Alert
          severity={feedbackBanner.severity}
          sx={{ mb: 2.5, borderRadius: 2 }}
          onClose={() => setFeedbackBanner(null)}
        >
          {feedbackBanner.text}
        </Alert>
      )}

      {/* Main Content */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : viewMode === "kanban" ? (
        <KanbanBoard
          tasks={tasks}
          onStatusChange={handleStatusChange}
          onEdit={!isStudent ? handleOpenEdit : undefined}
          onDelete={!isStudent ? (id) => setDeleteId(id) : undefined}
          onOpenSubmit={(t) => setSubmitTaskItem(t)}
          onOpenReview={(t) => setReviewTaskItem(t)}
          onAddTaskInColumn={!isStudent ? (status) => handleOpenCreate(status) : undefined}
        />
      ) : tasks.length === 0 ? (
        <Alert severity="info" sx={{ p: 3, borderRadius: 2 }}>
          No tasks found matching your filter criteria. Try clearing filters or create a new task!
        </Alert>
      ) : viewMode === "table" ? (
        <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 2.5 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: "#f8fafc" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Task</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Priority</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Role / Batch</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Submission URL</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task._id} hover>
                  <TableCell sx={{ maxWidth: 260 }}>
                    <Typography variant="body2" fontWeight={700} noWrap>
                      {task.title}
                    </Typography>
                    {task.description && (
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {task.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      sx={{ minWidth: 145 }}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <MenuItem key={s} value={s}>
                          {s}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={task.priority}
                      size="small"
                      color={task.priority === "High" ? "error" : task.priority === "Medium" ? "warning" : "info"}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" fontWeight={600} display="block">
                      {task.assignedRole || "General"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {task.batch || "All"}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    {task.submissionUrl ? (
                      <MuiLink
                        href={task.submissionUrl}
                        target="_blank"
                        rel="noreferrer"
                        variant="caption"
                        sx={{ display: "inline-flex", alignItems: "center", gap: 0.4 }}
                      >
                        View Link <OpenInNewIcon sx={{ fontSize: 13 }} />
                      </MuiLink>
                    ) : (
                      <Typography variant="caption" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" fontWeight={600}>
                      {new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    {isStudent ? (
                      ["Todo", "In Progress", "Under Review", "Needs Revision"].includes(task.status) ? (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setSubmitTaskItem(task)}
                        >
                          {task.status === "Under Review" ? "Update Submission" : "Submit Work"}
                        </Button>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          {task.status}
                        </Typography>
                      )
                    ) : (
                      <>
                        <IconButton size="small" onClick={() => handleOpenEdit(task)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => setDeleteId(task._id)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Grid container spacing={2.5}>
          {tasks.map((task) => (
            <Grid item xs={12} sm={6} md={4} key={task._id}>
              <TaskCard
                task={task}
                onEdit={!isStudent ? handleOpenEdit : undefined}
                onDelete={!isStudent ? (id) => setDeleteId(id) : undefined}
                onStatusChange={handleStatusChange}
                onOpenSubmit={(t) => setSubmitTaskItem(t)}
                onOpenReview={(t) => setReviewTaskItem(t)}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Pagination (Table / Grid views) */}
      {viewMode !== "kanban" && totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <Pagination
            count={totalPages}
            page={filters.page}
            onChange={handlePageChange}
            color="primary"
            shape="rounded"
          />
        </Box>
      )}

      {/* Create / Edit Dialog */}
      <TaskDialog
        open={dialogOpen}
        taskToEdit={selectedTask}
        defaultStatus={defaultStatus}
        onClose={() => setDialogOpen(false)}
        onSave={handleSaveTask}
        loading={actionLoading}
      />

      {/* Student Assignment Submission Dialog */}
      <SubmissionDialog
        open={Boolean(submitTaskItem)}
        task={submitTaskItem}
        onClose={() => setSubmitTaskItem(null)}
        onSubmit={handleSubmitWork}
        loading={actionLoading}
      />

      {/* Trainer / Support Mentor Review Dialog */}
      <ReviewDialog
        open={Boolean(reviewTaskItem)}
        task={reviewTaskItem}
        onClose={() => setReviewTaskItem(null)}
        onReview={handleReviewWork}
        loading={actionLoading}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Task"
        message="Are you sure you want to delete this task? This action cannot be undone."
        confirmText="Delete Task"
        confirmColor="error"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        loading={actionLoading}
      />
    </Box>
  );
};

export default TasksPage;
