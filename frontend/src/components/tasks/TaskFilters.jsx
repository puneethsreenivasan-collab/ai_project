import React from "react";
import {
  TextField,
  MenuItem,
  InputAdornment,
  Button,
  Paper
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

const TaskFilters = ({ filters, onFilterChange, onReset }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        mb: 3,
        border: "1px solid #e2e8f0",
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        alignItems: "center"
      }}
    >
      {/* Search Input */}
      <TextField
        size="small"
        placeholder="Search tasks, descriptions, or #tags..."
        value={filters.search || ""}
        onChange={(e) => onFilterChange("search", e.target.value)}
        sx={{ flexGrow: 1, minWidth: { xs: "100%", sm: 220 } }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" color="action" />
            </InputAdornment>
          )
        }}
      />

      {/* Status Filter */}
      <TextField
        select
        size="small"
        label="Status"
        value={filters.status || ""}
        onChange={(e) => onFilterChange("status", e.target.value)}
        sx={{ minWidth: 130 }}
      >
        <MenuItem value="">All Statuses</MenuItem>
        <MenuItem value="Todo">Todo</MenuItem>
        <MenuItem value="In Progress">In Progress</MenuItem>
        <MenuItem value="Under Review">Under Review</MenuItem>
        <MenuItem value="Needs Revision">Needs Revision</MenuItem>
        <MenuItem value="Completed">Completed / Approved</MenuItem>
      </TextField>

      {/* Priority Filter */}
      <TextField
        select
        size="small"
        label="Priority"
        value={filters.priority || ""}
        onChange={(e) => onFilterChange("priority", e.target.value)}
        sx={{ minWidth: 125 }}
      >
        <MenuItem value="">All Priorities</MenuItem>
        <MenuItem value="High">High</MenuItem>
        <MenuItem value="Medium">Medium</MenuItem>
        <MenuItem value="Low">Low</MenuItem>
      </TextField>

      {/* Role Filter */}
      <TextField
        select
        size="small"
        label="Role"
        value={filters.assignedRole || ""}
        onChange={(e) => onFilterChange("assignedRole", e.target.value)}
        sx={{ minWidth: 145 }}
      >
        <MenuItem value="">All Roles</MenuItem>
        <MenuItem value="Reporting Manager">Reporting Manager</MenuItem>
        <MenuItem value="Admin">Admin</MenuItem>
        <MenuItem value="Trainer">Trainer</MenuItem>
        <MenuItem value="Mentor">Mentor</MenuItem>
        <MenuItem value="Support Mentor">Support Mentor</MenuItem>
        <MenuItem value="Placement Team">Placement Team</MenuItem>
        <MenuItem value="Student">Student</MenuItem>
      </TextField>

      {/* Batch Filter */}
      <TextField
        select
        size="small"
        label="Batch"
        value={filters.batch || ""}
        onChange={(e) => onFilterChange("batch", e.target.value)}
        sx={{ minWidth: 140 }}
      >
        <MenuItem value="">All Batches</MenuItem>
        <MenuItem value="Batch 2026-A">Batch 2026-A</MenuItem>
        <MenuItem value="Batch 2026-B">Batch 2026-B</MenuItem>
        <MenuItem value="Batch 2026-C">Batch 2026-C</MenuItem>
        <MenuItem value="All Batches">Organization-wide</MenuItem>
      </TextField>

      {/* Reset Filter Button */}
      <Button
        variant="outlined"
        color="inherit"
        size="medium"
        onClick={onReset}
        startIcon={<RestartAltIcon />}
        sx={{ borderColor: "#cbd5e1" }}
      >
        Reset
      </Button>
    </Paper>
  );
};

export default TaskFilters;
