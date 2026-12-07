import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Chip
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import aiApi from "../../api/aiApi.js";

const DailyPlanDialog = ({ open, onClose }) => {
  const [availableHours, setAvailableHours] = useState(6);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [planResult, setPlanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGenerate = async () => {
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await aiApi.generateDailyPlan(Number(availableHours), date);
      setPlanResult(res.dailySchedule);
    } catch (err) {
      setErrorMsg(err.message || "Failed to generate daily schedule.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 700 }}>
        <CalendarMonthIcon color="primary" />
        AI Daily Schedule Optimizer
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Gemini will analyze your pending tasks, priorities, and deadlines to generate a realistic,
          time-blocked schedule for your day.
        </Typography>

        {errorMsg && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
            {errorMsg}
          </Alert>
        )}

        <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap", alignItems: "center" }}>
          <TextField
            type="number"
            size="small"
            label="Available Working Hours"
            inputProps={{ min: 1, max: 24, step: 0.5 }}
            value={availableHours}
            onChange={(e) => setAvailableHours(e.target.value)}
            sx={{ width: 200 }}
          />
          <TextField
            type="date"
            size="small"
            label="Schedule Date"
            InputLabelProps={{ shrink: true }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            sx={{ width: 180 }}
          />
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} /> : <AccessTimeIcon />}
          >
            {loading ? "Optimizing..." : "Generate Schedule"}
          </Button>
        </Box>

        {/* Schedule Display */}
        {planResult && (
          <Box sx={{ mt: 2 }}>
            <Box sx={{ mb: 2, p: 2, bgcolor: "#f0fdf4", borderRadius: 2, border: "1px solid #bbf7d0" }}>
              <Typography variant="subtitle2" fontWeight={700} color="success.dark">
                {planResult.dailySummary || "Optimal daily plan generated!"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Total Allocated Time: {planResult.totalAllocatedHours || availableHours} hours
              </Typography>
            </Box>

            <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #e2e8f0" }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Time Slot</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Scheduled Task</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Focus Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Strategy & Advice</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {planResult.schedule?.map((item, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ fontWeight: 600, color: "primary.main" }}>
                        {item.timeSlot}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>{item.task}</TableCell>
                      <TableCell>
                        <Chip
                          label={item.type || "Focus"}
                          size="small"
                          sx={{ fontSize: "0.7rem", height: 22 }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: "0.82rem", color: "text.secondary" }}>
                        {item.focusAdvice || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DailyPlanDialog;
