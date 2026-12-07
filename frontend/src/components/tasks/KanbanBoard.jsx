import React, { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Chip,
  IconButton,
  Button,
  Avatar,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  Link as MuiLink
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import LinkIcon from "@mui/icons-material/Link";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SendIcon from "@mui/icons-material/Send";
import RateReviewIcon from "@mui/icons-material/RateReview";
import { useAuth } from "../../context/AuthContext.jsx";

const COLUMNS = [
  {
    status: "Todo",
    title: "To do",
    dotColor: "#64748b",
    headerBg: "#f8fafc",
    dropBg: "#f1f5f9",
    dropBorder: "#64748b"
  },
  {
    status: "In Progress",
    title: "In Progress",
    dotColor: "#4f46e5",
    headerBg: "#eef2ff",
    dropBg: "#e0e7ff",
    dropBorder: "#4f46e5"
  },
  {
    status: "Under Review",
    title: "Under Review",
    dotColor: "#f59e0b",
    headerBg: "#fffbeb",
    dropBg: "#fef3c7",
    dropBorder: "#f59e0b"
  },
  {
    status: "Needs Revision",
    title: "Needs Revision",
    dotColor: "#ef4444",
    headerBg: "#fef2f2",
    dropBg: "#fee2e2",
    dropBorder: "#ef4444"
  },
  {
    status: "Completed",
    title: "Done",
    dotColor: "#10b981",
    headerBg: "#ecfdf5",
    dropBg: "#d1fae5",
    dropBorder: "#10b981"
  }
];

const PRIORITY_BAR = {
  High: "#ef4444",
  Medium: "#f59e0b",
  Low: "#06b6d4"
};

const KanbanCard = ({
  task,
  isDragging,
  onDragStart,
  onDragEnd,
  onEdit,
  onDelete,
  onOpenSubmit,
  onOpenReview
}) => {
  const { user } = useAuth();
  const [menuAnchor, setMenuAnchor] = useState(null);

  const isCompleted = task.status === "Completed";
  const isOverdue = !isCompleted && new Date(task.dueDate).getTime() < Date.now();
  const assigneeName =
    typeof task.assignedTo === "object" && task.assignedTo?.name
      ? task.assignedTo.name
      : typeof task.userId === "object" && task.userId?.name
      ? task.userId.name
      : "U";

  const canReview =
    user?.role &&
    ["Admin", "Reporting Manager", "Trainer", "Mentor", "Support Mentor"].includes(user.role);

  const isStudent = user?.role === "Student";

  const canSubmit =
    isStudent ||
    task.assignedRole === "Student" ||
    (user?.id && task.assignedTo?._id === user.id);

  return (
    <Paper
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      elevation={0}
      sx={{
        p: 1.75,
        borderRadius: 2.5,
        bgcolor: "#ffffff",
        border: "1px solid #e2e8f0",
        cursor: "grab",
        opacity: isDragging ? 0.45 : 1,
        transform: isDragging ? "rotate(1.5deg) scale(0.98)" : "none",
        transition: "all 0.16s ease",
        "&:hover": {
          borderColor: "#cbd5e1",
          boxShadow: "0 6px 18px rgba(15, 23, 42, 0.08)",
          transform: isDragging ? "rotate(1.5deg) scale(0.98)" : "translateY(-1px)"
        },
        "&:active": {
          cursor: "grabbing"
        }
      }}
    >
      {/* Top Priority Accent Bar + Drag Handle + Menu */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <Box
            sx={{
              width: 34,
              height: 5,
              borderRadius: 99,
              bgcolor: PRIORITY_BAR[task.priority] || PRIORITY_BAR.Medium
            }}
          />
          <Typography variant="caption" sx={{ fontSize: "0.68rem", fontWeight: 700, color: "text.secondary" }}>
            {task.priority}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center" }}>
          <DragIndicatorIcon sx={{ fontSize: 16, color: "#94a3b8", mr: 0.25 }} />
          {!isStudent && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setMenuAnchor(e.currentTarget);
              }}
              sx={{ p: 0.3 }}
            >
              <MoreHorizIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </Box>

      {/* Title */}
      <Typography
        variant="subtitle2"
        fontWeight={700}
        sx={{
          lineHeight: 1.35,
          mb: 0.6,
          textDecoration: isCompleted ? "line-through" : "none",
          color: isCompleted ? "text.secondary" : "text.primary"
        }}
      >
        {task.title}
      </Typography>

      {/* Description snippet */}
      {task.description && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            lineHeight: 1.45,
            mb: 1.2
          }}
        >
          {task.description}
        </Typography>
      )}

      {/* Role / Batch / Overdue Chips */}
      <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mb: 1.2 }}>
        {task.assignedRole && task.assignedRole !== "General" && (
          <Chip
            label={task.assignedRole}
            size="small"
            sx={{ height: 20, fontSize: "0.67rem", fontWeight: 600, bgcolor: "#eef2ff", color: "#3730a3" }}
          />
        )}
        {task.batch && (
          <Chip
            label={task.batch}
            size="small"
            sx={{ height: 20, fontSize: "0.67rem", fontWeight: 600, bgcolor: "#f1f5f9", color: "#334155" }}
          />
        )}
        {isOverdue && (
          <Chip
            label="Overdue"
            size="small"
            sx={{ height: 20, fontSize: "0.67rem", fontWeight: 700, bgcolor: "#fee2e2", color: "#b91c1c" }}
          />
        )}
      </Box>

      {/* Submission URL & Uploaded Files Indicator */}
      {(task.submissionUrl || task.submissionFiles?.length > 0) && (
        <Box
          sx={{
            mb: 1.2,
            px: 1,
            py: 0.6,
            borderRadius: 1.5,
            bgcolor: "#f8fafc",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            gap: 0.4
          }}
        >
          {task.submissionUrl && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <LinkIcon sx={{ fontSize: 13, color: "primary.main" }} />
              <MuiLink
                href={task.submissionUrl}
                target="_blank"
                rel="noreferrer"
                variant="caption"
                noWrap
                sx={{ fontSize: "0.7rem", fontWeight: 600 }}
              >
                {task.submissionUrl}
              </MuiLink>
            </Box>
          )}
          {task.submissionFiles?.length > 0 && (
            <Box sx={{ display: "flex", gap: 0.4, flexWrap: "wrap" }}>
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
                  sx={{ height: 19, fontSize: "0.65rem" }}
                />
              ))}
            </Box>
          )}
        </Box>
      )}

      {/* Quick Action Button */}
      {canReview && task.status === "Under Review" && onOpenReview && (
        <Button
          fullWidth
          size="small"
          variant="contained"
          color="warning"
          startIcon={<RateReviewIcon sx={{ fontSize: 14 }} />}
          onClick={() => onOpenReview(task)}
          sx={{ mb: 1.2, py: 0.35, fontSize: "0.72rem", fontWeight: 700, textTransform: "none" }}
        >
          Review & Verify
        </Button>
      )}

      {canSubmit && ["Todo", "In Progress", "Under Review", "Needs Revision"].includes(task.status) && onOpenSubmit && (
        <Button
          fullWidth
          size="small"
          variant="outlined"
          color={task.status === "Needs Revision" ? "error" : "primary"}
          startIcon={<SendIcon sx={{ fontSize: 13 }} />}
          onClick={() => onOpenSubmit(task)}
          sx={{ mb: 1.2, py: 0.3, fontSize: "0.72rem", fontWeight: 700, textTransform: "none" }}
        >
          {task.status === "Needs Revision" ? "Re-Submit Work" : task.status === "Under Review" ? "Update Submission" : "Submit Work"}
        </Button>
      )}

      {/* Card Footer: Due Date + Assignee Avatar */}
      <Box
        sx={{
          pt: 1,
          borderTop: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            color: isOverdue ? "error.main" : "text.secondary"
          }}
        >
          <AccessTimeIcon sx={{ fontSize: 13 }} />
          <Typography variant="caption" sx={{ fontSize: "0.72rem", fontWeight: isOverdue ? 700 : 500 }}>
            {new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
            {task.estimatedHours ? ` • ${task.estimatedHours}h` : ""}
          </Typography>
        </Box>

        <Tooltip title={assigneeName}>
          <Avatar
            sx={{
              width: 24,
              height: 24,
              fontSize: "0.7rem",
              fontWeight: 700,
              bgcolor: "#4f46e5"
            }}
          >
            {assigneeName[0]?.toUpperCase() || "U"}
          </Avatar>
        </Tooltip>
      </Box>

      {/* Card Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        {canReview && onOpenReview && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              onOpenReview(task);
            }}
          >
            <ListItemIcon>
              <RateReviewIcon fontSize="small" color="warning" />
            </ListItemIcon>
            Review Task
          </MenuItem>
        )}
        {canSubmit && onOpenSubmit && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              onOpenSubmit(task);
            }}
          >
            <ListItemIcon>
              <SendIcon fontSize="small" color="primary" />
            </ListItemIcon>
            Submit Work
          </MenuItem>
        )}
        {!isStudent && onEdit && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              onEdit(task);
            }}
          >
            <ListItemIcon>
              <EditOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Edit Task
          </MenuItem>
        )}
        {!isStudent && onDelete && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              onDelete(task._id);
            }}
            sx={{ color: "error.main" }}
          >
            <ListItemIcon sx={{ color: "error.main" }}>
              <DeleteOutlineIcon fontSize="small" />
            </ListItemIcon>
            Delete Task
          </MenuItem>
        )}
      </Menu>
    </Paper>
  );
};

const KanbanBoard = ({
  tasks,
  onStatusChange,
  onEdit,
  onDelete,
  onOpenSubmit,
  onOpenReview,
  onAddTaskInColumn
}) => {
  const [draggedTask, setDraggedTask] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task._id);
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTask?._id;
    const sourceStatus = draggedTask?.status;

    setDragOverStatus(null);
    setDraggedTask(null);

    if (taskId && targetStatus && sourceStatus !== targetStatus) {
      onStatusChange(taskId, targetStatus);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        gap: 2,
        overflowX: "auto",
        pb: 2,
        alignItems: "flex-start",
        minHeight: 540
      }}
    >
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.status);
        const isOver = dragOverStatus === col.status && draggedTask?.status !== col.status;

        return (
          <Box
            key={col.status}
            onDragOver={(e) => handleDragOver(e, col.status)}
            onDragLeave={() => {
              if (dragOverStatus === col.status) setDragOverStatus(null);
            }}
            onDrop={(e) => handleDrop(e, col.status)}
            sx={{
              minWidth: 280,
              width: 295,
              flex: "1 0 280px",
              borderRadius: 3,
              p: 1.5,
              bgcolor: isOver ? col.dropBg : "#f8fafc",
              border: isOver ? `2px dashed ${col.dropBorder}` : "1px solid #e2e8f0",
              transition: "background-color 0.15s ease, border-color 0.15s ease",
              display: "flex",
              flexDirection: "column",
              gap: 1.25
            }}
          >
            {/* Column Header */}
            <Box
              sx={{
                px: 1,
                py: 0.75,
                borderRadius: 2,
                bgcolor: col.headerBg,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: col.dotColor
                  }}
                />
                <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                  {col.title}
                </Typography>
              </Box>
              <Chip
                label={columnTasks.length}
                size="small"
                sx={{
                  height: 22,
                  minWidth: 24,
                  fontWeight: 700,
                  fontSize: "0.72rem",
                  bgcolor: "#ffffff",
                  border: "1px solid #e2e8f0"
                }}
              />
            </Box>

            {/* Cards Stack */}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25, minHeight: 60 }}>
              {columnTasks.length === 0 ? (
                <Box
                  sx={{
                    py: 3,
                    px: 2,
                    borderRadius: 2,
                    border: "1px dashed #cbd5e1",
                    textAlign: "center"
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {isOver ? "Drop task here" : "Drag tasks here"}
                  </Typography>
                </Box>
              ) : (
                columnTasks.map((task) => (
                  <KanbanCard
                    key={task._id}
                    task={task}
                    isDragging={draggedTask?._id === task._id}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onOpenSubmit={onOpenSubmit}
                    onOpenReview={onOpenReview}
                  />
                ))
              )}
            </Box>

            {/* + Add Task Footer Button */}
            {onAddTaskInColumn && (
              <Button
                fullWidth
                size="small"
                startIcon={<AddIcon />}
                onClick={() => onAddTaskInColumn(col.status)}
                sx={{
                  mt: 0.5,
                  py: 0.75,
                  color: "text.secondary",
                  justifyContent: "flex-start",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                  "&:hover": { bgcolor: "#e2e8f0", color: "text.primary" }
                }}
              >
                Add task
              </Button>
            )}
          </Box>
        );
      })}
    </Box>
  );
};

export default KanbanBoard;
