import React from "react";
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  Button,
  Link as MuiLink,
  Alert
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import SchoolIcon from "@mui/icons-material/School";
import BadgeIcon from "@mui/icons-material/Badge";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RateReviewIcon from "@mui/icons-material/RateReview";
import SendIcon from "@mui/icons-material/Send";
import { useAuth } from "../../context/AuthContext.jsx";

const PRIORITY_COLORS = {
  High: { bg: "#fee2e2", text: "#b91c1c" },
  Medium: { bg: "#fef3c7", text: "#b45309" },
  Low: { bg: "#e0f2fe", text: "#0369a1" }
};

const STATUS_CONFIG = {
  Todo: { label: "Todo", bg: "#f1f5f9", text: "#475569", border: "#94a3b8" },
  "In Progress": { label: "In Progress", bg: "#e0e7ff", text: "#3730a3", border: "#4f46e5" },
  "Under Review": { label: "Under Review", bg: "#fef3c7", text: "#b45309", border: "#f59e0b" },
  "Needs Revision": { label: "Needs Revision", bg: "#fee2e2", text: "#b91c1c", border: "#ef4444" },
  Completed: { label: "Approved / Completed", bg: "#dcfce7", text: "#15803d", border: "#10b981" }
};

const ROLE_COLORS = {
  "Reporting Manager": { bg: "#f3e8ff", text: "#6b21a8" },
  Admin: { bg: "#f3e8ff", text: "#6b21a8" },
  CTO: { bg: "#f3e8ff", text: "#6b21a8" },
  Trainer: { bg: "#e0e7ff", text: "#3730a3" },
  Mentor: { bg: "#cffafe", text: "#0e7490" },
  "Support Mentor": { bg: "#ccfbf1", text: "#0f766e" },
  "Placement Team": { bg: "#ffedd5", text: "#c2410c" },
  Student: { bg: "#dcfce7", text: "#15803d" },
  General: { bg: "#f1f5f9", text: "#475569" }
};

const TaskCard = ({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  onOpenSubmit,
  onOpenReview
}) => {
  const { user } = useAuth();
  const [menuAnchor, setMenuAnchor] = React.useState(null);

  const handleOpenMenu = (e) => setMenuAnchor(e.currentTarget);
  const handleCloseMenu = () => setMenuAnchor(null);

  const isCompleted = task.status === "Completed";
  const isOverdue =
    !isCompleted && new Date(task.dueDate).getTime() < new Date().getTime();

  const statusStyle = STATUS_CONFIG[task.status] || STATUS_CONFIG.Todo;
  const priorityStyle = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.Medium;
  const roleStyle = ROLE_COLORS[task.assignedRole] || ROLE_COLORS.General;

  const creatorName =
    typeof task.userId === "object" && task.userId?.name ? task.userId.name : null;
  const assigneeName =
    typeof task.assignedTo === "object" && task.assignedTo?.name ? task.assignedTo.name : null;
  const reviewerName =
    typeof task.reviewedBy === "object" && task.reviewedBy?.name ? task.reviewedBy.name : null;

  const canReview =
    user?.role &&
    ["Admin", "Reporting Manager", "Trainer", "Mentor", "Support Mentor"].includes(user.role);

  const isStudent = user?.role === "Student";

  const canSubmit =
    isStudent ||
    task.assignedRole === "Student" ||
    (user?.id && task.assignedTo?._id === user.id);

  // Status icon click
  const handleToggleStatus = () => {
    let nextStatus = "Todo";
    if (task.status === "Todo") nextStatus = "In Progress";
    else if (task.status === "In Progress") nextStatus = "Under Review";
    else if (task.status === "Under Review") nextStatus = "Completed";
    else if (task.status === "Completed") nextStatus = "Todo";
    else nextStatus = "In Progress";

    onStatusChange(task._id, nextStatus);
  };

  return (
    <Card
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        borderLeft: `5px solid ${statusStyle.border}`,
        opacity: isCompleted ? 0.88 : 1,
        position: "relative"
      }}
    >
      <CardContent sx={{ pb: 1.5 }}>
        {/* Top Header: Status, Priority, Role, Batch Chips + Menu */}
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1.5 }}>
          <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap", alignItems: "center" }}>
            <Chip
              label={statusStyle.label}
              size="small"
              sx={{
                bgcolor: statusStyle.bg,
                color: statusStyle.text,
                fontSize: "0.7rem",
                fontWeight: 700
              }}
            />
            <Chip
              label={task.priority}
              size="small"
              sx={{
                bgcolor: priorityStyle.bg,
                color: priorityStyle.text,
                fontSize: "0.7rem",
                fontWeight: 700
              }}
            />
            {task.assignedRole && task.assignedRole !== "General" && (
              <Chip
                icon={<BadgeIcon sx={{ fontSize: 13 }} />}
                label={task.assignedRole}
                size="small"
                sx={{
                  bgcolor: roleStyle.bg,
                  color: roleStyle.text,
                  fontSize: "0.7rem",
                  fontWeight: 600
                }}
              />
            )}
            {task.batch && (
              <Chip
                icon={<SchoolIcon sx={{ fontSize: 13 }} />}
                label={task.batch}
                size="small"
                sx={{
                  bgcolor: "#f1f5f9",
                  color: "#334155",
                  fontSize: "0.7rem",
                  fontWeight: 600
                }}
              />
            )}
            {isOverdue && (
              <Chip
                label="Overdue"
                size="small"
                sx={{ bgcolor: "#fee2e2", color: "#b91c1c", fontSize: "0.7rem", fontWeight: 700 }}
              />
            )}
          </Box>

          {!isStudent && (
            <IconButton size="small" onClick={handleOpenMenu}>
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )}
        </Box>

        {/* Task Title & Status Toggle */}
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 1 }}>
          <Tooltip title={`Status: ${task.status}. Click to cycle.`}>
            <IconButton
              size="small"
              onClick={handleToggleStatus}
              sx={{ mt: -0.3, p: 0.5, color: isCompleted ? "success.main" : "text.secondary" }}
            >
              {isCompleted ? (
                <CheckCircleOutlineIcon color="success" />
              ) : task.status === "In Progress" ? (
                <AutorenewIcon color="primary" />
              ) : task.status === "Under Review" ? (
                <HourglassTopIcon sx={{ color: "#b45309" }} />
              ) : task.status === "Needs Revision" ? (
                <ErrorOutlineIcon color="error" />
              ) : (
                <RadioButtonUncheckedIcon />
              )}
            </IconButton>
          </Tooltip>

          <Typography
            variant="h6"
            sx={{
              fontSize: "0.98rem",
              fontWeight: 600,
              textDecoration: isCompleted ? "line-through" : "none",
              color: isCompleted ? "text.secondary" : "text.primary",
              lineHeight: 1.3
            }}
          >
            {task.title}
          </Typography>
        </Box>

        {/* Description */}
        {task.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden"
            }}
          >
            {task.description}
          </Typography>
        )}

        {/* Submission Link / Files (if submitted) */}
        {(task.submissionUrl || task.submissionFiles?.length > 0) && (
          <Box sx={{ mb: 1.2, p: 1, bgcolor: "#f8fafc", borderRadius: 1.5, border: "1px solid #e2e8f0" }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block">
              Student Project Submission:
            </Typography>
            {task.submissionUrl && (
              <MuiLink
                href={task.submissionUrl}
                target="_blank"
                rel="noreferrer"
                variant="caption"
                fontWeight={600}
                sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, wordBreak: "break-all" }}
              >
                {task.submissionUrl} <OpenInNewIcon sx={{ fontSize: 13 }} />
              </MuiLink>
            )}
            {task.submissionFiles?.length > 0 && (
              <Box sx={{ mt: 0.6, display: "flex", gap: 0.5, flexWrap: "wrap" }}>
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
                    sx={{ height: 22, fontSize: "0.7rem" }}
                  />
                ))}
              </Box>
            )}
            {task.submissionNotes && (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                Note: {task.submissionNotes}
              </Typography>
            )}
          </Box>
        )}

        {/* Reviewer Feedback / Revision Notice */}
        {task.reviewFeedback && (
          <Alert
            severity={task.status === "Needs Revision" ? "warning" : "success"}
            sx={{ mb: 1.2, py: 0.3, px: 1.2, fontSize: "0.76rem" }}
          >
            <strong>Reviewer Feedback:</strong> {task.reviewFeedback}
          </Alert>
        )}

        {/* Cross-user assignment attribution */}
        {(assigneeName || creatorName || reviewerName) && (
          <Box sx={{ mb: 1, display: "flex", flexDirection: "column", gap: 0.2 }}>
            {assigneeName && (
              <Typography variant="caption" color="primary.main" fontWeight={600}>
                Assigned to: {assigneeName}
              </Typography>
            )}
            {creatorName && (
              <Typography variant="caption" color="text.secondary">
                Assigned by: {creatorName}
              </Typography>
            )}
            {reviewerName && (
              <Typography variant="caption" color="success.dark" fontWeight={600}>
                Reviewed by: {reviewerName}
              </Typography>
            )}
          </Box>
        )}

        {/* Action Buttons: Review or Submit */}
        <Box sx={{ mt: 1, display: "flex", gap: 1, flexWrap: "wrap" }}>
          {/* Trainer / Support Mentor Review Action */}
          {canReview && task.status === "Under Review" && onOpenReview && (
            <Button
              size="small"
              variant="contained"
              color="warning"
              startIcon={<RateReviewIcon />}
              onClick={() => onOpenReview(task)}
              sx={{ py: 0.4, px: 1.5, fontSize: "0.75rem", fontWeight: 700 }}
            >
              Review & Grade
            </Button>
          )}

          {/* Student Submit / Re-submit Action */}
          {canSubmit &&
            ["Todo", "In Progress", "Under Review", "Needs Revision"].includes(task.status) &&
            onOpenSubmit && (
              <Button
                size="small"
                variant="outlined"
                color={task.status === "Needs Revision" ? "error" : "primary"}
                startIcon={<SendIcon />}
                onClick={() => onOpenSubmit(task)}
                sx={{ py: 0.4, px: 1.5, fontSize: "0.75rem", fontWeight: 700 }}
              >
                {task.status === "Needs Revision" ? "Re-Submit for Review" : task.status === "Under Review" ? "Update Submission" : "Submit Work"}
              </Button>
            )}
        </Box>
      </CardContent>

      {/* Footer Info: Due Date + Estimated Hours */}
      <Box
        sx={{
          px: 2,
          py: 1,
          borderTop: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#fafbfd"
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
          <AccessTimeIcon sx={{ fontSize: 14 }} />
          <Typography variant="caption" fontWeight={isOverdue ? 600 : 500}>
            {new Date(task.dueDate).toLocaleDateString([], {
              month: "short",
              day: "numeric"
            })}
          </Typography>
        </Box>

        <Typography variant="caption" color="text.secondary" fontWeight={500}>
          {task.taskType && task.taskType !== "General" ? `${task.taskType} • ` : ""}
          {task.estimatedHours ? `${task.estimatedHours} hrs` : ""}
        </Typography>
      </Box>

      {/* Action Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        {canReview && onOpenReview && (
          <MenuItem
            onClick={() => {
              handleCloseMenu();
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
              handleCloseMenu();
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
              handleCloseMenu();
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
              handleCloseMenu();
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
    </Card>
  );
};

export default TaskCard;
