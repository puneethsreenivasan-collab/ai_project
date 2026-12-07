import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  MenuItem,
  Box,
  CircularProgress,
  Alert
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import aiApi from "../../api/aiApi.js";
import adminApi from "../../api/adminApi.js";
import { useAuth } from "../../context/AuthContext.jsx";

const DEFAULT_FORM = {
  title: "",
  description: "",
  category: "Work",
  priority: "Medium",
  status: "Todo",
  assignedRole: "General",
  assignedTo: "",
  batch: "",
  taskType: "General",
  dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  estimatedHours: 2,
  tags: ""
};

const ROLE_OPTIONS = [
  "General",
  "Reporting Manager",
  "Admin",
  "CTO",
  "Trainer",
  "Mentor",
  "Support Mentor",
  "Placement Team",
  "Student"
];

const BATCH_OPTIONS = [
  "",
  "Batch 2026-A",
  "Batch 2026-B",
  "Batch 2026-C",
  "All Batches"
];

const TASK_TYPE_OPTIONS = [
  "General",
  "Curriculum",
  "Student Assignment",
  "Mock Interview",
  "Placement Drive",
  "Mentorship",
  "Support Session"
];

const TaskDialog = ({ open, taskToEdit, defaultStatus = "Todo", onClose, onSave, loading }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  const canAssignToUsers =
    user?.role &&
    ["Admin", "Reporting Manager", "Trainer", "Mentor", "Support Mentor", "Placement Team"].includes(
      user.role
    );

  useEffect(() => {
    if (open && canAssignToUsers) {
      adminApi
        .getAssignableUsers()
        .then((res) => setAssignableUsers(res.users || []))
        .catch(() => setAssignableUsers([]));
    }
  }, [open, canAssignToUsers]);

  useEffect(() => {
    if (taskToEdit) {
      const assignedToId =
        typeof taskToEdit.assignedTo === "object" && taskToEdit.assignedTo !== null
          ? taskToEdit.assignedTo._id
          : taskToEdit.assignedTo || "";

      setFormData({
        title: taskToEdit.title || "",
        description: taskToEdit.description || "",
        category: taskToEdit.category || "Work",
        priority: taskToEdit.priority || "Medium",
        status: taskToEdit.status || "Todo",
        assignedRole: taskToEdit.assignedRole || "General",
        assignedTo: assignedToId,
        batch: taskToEdit.batch || "",
        taskType: taskToEdit.taskType || "General",
        dueDate: taskToEdit.dueDate
          ? new Date(taskToEdit.dueDate).toISOString().split("T")[0]
          : DEFAULT_FORM.dueDate,
        estimatedHours: taskToEdit.estimatedHours || 2,
        tags: taskToEdit.tags ? taskToEdit.tags.join(", ") : ""
      });
    } else {
      setFormData({
        ...DEFAULT_FORM,
        status: defaultStatus || "Todo",
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0]
      });
    }
    setErrorMsg("");
  }, [taskToEdit, defaultStatus, open]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // AI Description & Breakdown Generator using Gemini
  const handleAIAssist = async () => {
    if (!formData.title.trim()) {
      setErrorMsg("Please enter a task title first so Gemini can analyze it.");
      return;
    }
    setErrorMsg("");
    setAiGenerating(true);
    try {
      const res = await aiApi.generateDescription(formData.title.trim());
      const aiData = res.result;

      if (aiData) {
        let enhancedDescription = aiData.description || "";
        if (aiData.actionableSteps && aiData.actionableSteps.length > 0) {
          enhancedDescription +=
            "\n\nActionable Checklist:\n" +
            aiData.actionableSteps.map((s) => `• ${s}`).join("\n");
        }

        setFormData((prev) => ({
          ...prev,
          description: enhancedDescription,
          estimatedHours: aiData.estimatedHours || prev.estimatedHours,
          priority: aiData.suggestedPriority || prev.priority,
          category: aiData.suggestedCategory || prev.category,
          tags: aiData.suggestedTags ? aiData.suggestedTags.join(", ") : prev.tags
        }));
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to generate AI breakdown. Please try again.");
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setErrorMsg("Task title is required.");
      return;
    }
    if (!formData.dueDate) {
      setErrorMsg("Valid due date is required.");
      return;
    }

    const processedTags = formData.tags
      ? formData.tags
          .split(",")
          .map((t) => t.trim().replace(/^#/, ""))
          .filter((t) => t.length > 0)
      : [];

    onSave({
      ...formData,
      assignedTo: formData.assignedTo || null,
      tags: processedTags,
      estimatedHours: Number(formData.estimatedHours) || 0
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
          {taskToEdit ? "Edit Task" : "Create & Assign Task"}
        </DialogTitle>

        <DialogContent dividers sx={{ pt: 2 }}>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          <Grid container spacing={2}>
            {/* Title & AI Assist Button */}
            <Grid item xs={12}>
              <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                <TextField
                  fullWidth
                  required
                  label="Task Title"
                  placeholder="e.g. Batch 2026-A: Build Express Auth API"
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                />
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={handleAIAssist}
                  disabled={aiGenerating || !formData.title.trim()}
                  startIcon={aiGenerating ? <CircularProgress size={16} /> : <AutoAwesomeIcon />}
                  sx={{
                    whiteSpace: "nowrap",
                    height: 54,
                    px: 2,
                    fontWeight: 700,
                    borderColor: "#0891b2"
                  }}
                >
                  {aiGenerating ? "Thinking..." : "AI Breakdown"}
                </Button>
              </Box>
            </Grid>

            {/* Description */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description & Notes"
                placeholder="Details, acceptance criteria, or AI-generated action steps..."
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
            </Grid>

            {/* Assign To Role & Batch */}
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Assign To Role"
                value={formData.assignedRole}
                onChange={(e) => handleChange("assignedRole", e.target.value)}
              >
                {ROLE_OPTIONS.map((role) => (
                  <MenuItem key={role} value={role}>
                    {role}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Target Batch"
                value={formData.batch}
                onChange={(e) => handleChange("batch", e.target.value)}
              >
                <MenuItem value="">No Specific Batch</MenuItem>
                {BATCH_OPTIONS.filter(Boolean).map((b) => (
                  <MenuItem key={b} value={b}>
                    {b}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Specific User Assignment (Visible to Staff / Managers) */}
            {canAssignToUsers && (
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Assign To Specific User (Optional)"
                  value={formData.assignedTo}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const matchedUser = assignableUsers.find((u) => u._id === selectedId);
                    setFormData((prev) => ({
                      ...prev,
                      assignedTo: selectedId,
                      assignedRole: matchedUser?.role || prev.assignedRole,
                      batch: matchedUser?.batch || prev.batch
                    }));
                  }}
                >
                  <MenuItem value="">Anyone in Role / Batch</MenuItem>
                  {assignableUsers.map((u) => (
                    <MenuItem key={u._id} value={u._id}>
                      {u.name} ({u.role}{u.batch ? ` • ${u.batch}` : ""})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            {/* Workflow Task Type */}
            <Grid item xs={12} sm={canAssignToUsers ? 6 : 12}>
              <TextField
                select
                fullWidth
                label="Workflow Task Type"
                value={formData.taskType}
                onChange={(e) => handleChange("taskType", e.target.value)}
              >
                {TASK_TYPE_OPTIONS.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Category & Priority */}
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Category"
                value={formData.category}
                onChange={(e) => handleChange("category", e.target.value)}
              >
                <MenuItem value="Work">Work</MenuItem>
                <MenuItem value="Personal">Personal</MenuItem>
                <MenuItem value="Study">Study</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Priority"
                value={formData.priority}
                onChange={(e) => handleChange("priority", e.target.value)}
              >
                <MenuItem value="Low">Low</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="High">High</MenuItem>
              </TextField>
            </Grid>

            {/* Status & Estimated Hours */}
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Status"
                value={formData.status}
                onChange={(e) => handleChange("status", e.target.value)}
              >
                <MenuItem value="Todo">Todo</MenuItem>
                <MenuItem value="In Progress">In Progress</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Estimated Hours"
                inputProps={{ min: 0, step: 0.5 }}
                value={formData.estimatedHours}
                onChange={(e) => handleChange("estimatedHours", e.target.value)}
              />
            </Grid>

            {/* Due Date & Tags */}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="date"
                label="Due Date"
                InputLabelProps={{ shrink: true }}
                value={formData.dueDate}
                onChange={(e) => handleChange("dueDate", e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Tags (Comma separated)"
                placeholder="react, api, urgent"
                value={formData.tags}
                onChange={(e) => handleChange("tags", e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={loading} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" color="primary" disabled={loading}>
            {loading ? "Saving..." : taskToEdit ? "Update Task" : "Create Task"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default TaskDialog;
