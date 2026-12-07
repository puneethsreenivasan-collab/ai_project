import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Chip
} from "@mui/material";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import aiApi from "../../api/aiApi.js";

const PrioritizeModal = ({ open, onClose }) => {
  const [rankedTasks, setRankedTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchPriorities = async () => {
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await aiApi.prioritizeTasks();
      setRankedTasks(res.rankedTasks || []);
    } catch (err) {
      setErrorMsg(err.message || "Failed to prioritize tasks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchPriorities();
    }
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 700 }}>
        <FormatListNumberedIcon color="primary" />
        AI Task Prioritization Matrix
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Gemini has evaluated your pending tasks based on deadlines, effort, and importance
          to suggest your optimal execution order.
        </Typography>

        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", p: 4, gap: 1.5, alignItems: "center" }}>
            <CircularProgress size={24} />
            <Typography variant="body2" color="text.secondary">
              Consulting Gemini 2.5 Flash...
            </Typography>
          </Box>
        )}

        {errorMsg && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMsg}
          </Alert>
        )}

        {!loading && rankedTasks.length === 0 && !errorMsg && (
          <Alert severity="info">
            No pending tasks found to prioritize. Create a few tasks first!
          </Alert>
        )}

        {!loading && rankedTasks.length > 0 && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            {rankedTasks.map((item, index) => (
              <Card
                key={index}
                elevation={0}
                sx={{
                  border: "1px solid #e2e8f0",
                  bgcolor: index === 0 ? "#f0fdf4" : "#ffffff",
                  borderLeft: index === 0 ? "4px solid #10b981" : "4px solid #4f46e5"
                }}
              >
                <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.8 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Chip
                        label={`#${item.rank || index + 1}`}
                        size="small"
                        color={index === 0 ? "success" : "primary"}
                        sx={{ fontWeight: 700, height: 22 }}
                      />
                      <Typography variant="subtitle2" fontWeight={700}>
                        {item.title}
                      </Typography>
                    </Box>
                    {item.suggestedPriority && (
                      <Chip
                        label={item.suggestedPriority}
                        size="small"
                        sx={{ fontSize: "0.7rem", height: 20 }}
                      />
                    )}
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {item.reasoning}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={fetchPriorities} disabled={loading} color="secondary">
          Re-Analyze
        </Button>
        <Button onClick={onClose} color="primary" variant="contained">
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PrioritizeModal;
