import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Alert,
  Paper,
  Link as MuiLink,
  RadioGroup,
  FormControlLabel,
  Radio,
  CircularProgress,
  Chip
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import EditNoteIcon from "@mui/icons-material/EditNote";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import aiApi from "../../api/aiApi.js";

const ReviewDialog = ({ open, task, onClose, onReview, loading }) => {
  const [decision, setDecision] = useState("Completed");
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [aiVerifying, setAiVerifying] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const handleAIVerify = async () => {
    if (!task?._id) return;
    setAiVerifying(true);
    setAiResult(null);
    setErrorMsg("");
    try {
      const res = await aiApi.verifySubmission(task._id);
      setAiResult(res.verification);
      // Auto-fill the decision and feedback based on AI
      if (res.verification) {
        const isApproved = res.verification.overallVerdict === "Approved";
        setDecision(isApproved ? "Completed" : "Needs Revision");
        setReviewFeedback(res.verification.autoFeedback || "");
      }
    } catch (err) {
      setErrorMsg(err.message || "AI verification failed. You can still review manually.");
    } finally {
      setAiVerifying(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (decision === "Needs Revision" && !reviewFeedback.trim()) {
      setErrorMsg("Please provide feedback explaining what the student needs to revise.");
      return;
    }
    setErrorMsg("");
    onReview(task._id, {
      status: decision,
      reviewFeedback: reviewFeedback.trim()
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Review Student Task Submission 🔍
        </DialogTitle>

        <DialogContent dividers sx={{ pt: 2 }}>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
            {task?.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
            Role: {task?.assignedRole} • {task?.batch || "All Batches"}
          </Typography>

          {/* Student's Submission Details */}
          <Paper
            elevation={0}
            sx={{
              p: 2,
              mb: 2,
              bgcolor: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 2
            }}
          >
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
              Student Submission
            </Typography>

            {task?.submissionUrl ? (
              <Box sx={{ mt: 1, display: "flex", alignItems: "center", gap: 0.5 }}>
                <Typography variant="body2" fontWeight={600}>
                  Repository / Link:
                </Typography>
                <MuiLink
                  href={task.submissionUrl}
                  target="_blank"
                  rel="noreferrer"
                  sx={{ display: "inline-flex", alignItems: "center", gap: 0.3 }}
                >
                  {task.submissionUrl} <OpenInNewIcon sx={{ fontSize: 14 }} />
                </MuiLink>
              </Box>
            ) : (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                No external URL provided.
              </Typography>
            )}

            {task?.submissionFiles?.length > 0 && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                  Uploaded Files:
                </Typography>
                <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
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
                      icon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                    />
                  ))}
                </Box>
              </Box>
            )}

            {task?.submissionNotes && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  Notes from Student:
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", color: "#334155" }}>
                  {task.submissionNotes}
                </Typography>
              </Box>
            )}
          </Paper>

          {/* AI Auto-Verify Button */}
          <Box sx={{ mb: 2, display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
            <Button
              variant="outlined"
              color="secondary"
              startIcon={aiVerifying ? <CircularProgress size={16} /> : <SmartToyIcon />}
              onClick={handleAIVerify}
              disabled={aiVerifying || (!task?.submissionUrl && !(task?.submissionFiles?.length > 0))}
              sx={{ fontWeight: 700 }}
            >
              {aiVerifying ? "AI Verifying..." : "🤖 Run AI Auto-Verify"}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Let Gemini AI check the URL and content automatically
            </Typography>
          </Box>

          {/* AI Verification Result */}
          {aiResult && (
            <Paper
              elevation={0}
              sx={{
                p: 2,
                mb: 2,
                bgcolor: aiResult.overallVerdict === "Approved" ? "#dcfce7" : "#fef3c7",
                border: `1px solid ${aiResult.overallVerdict === "Approved" ? "#10b981" : "#f59e0b"}`,
                borderRadius: 2
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <SmartToyIcon sx={{ fontSize: 18 }} />
                <Typography variant="subtitle2" fontWeight={700}>
                  AI Verification Result
                </Typography>
                <Chip
                  label={aiResult.overallVerdict}
                  size="small"
                  color={aiResult.overallVerdict === "Approved" ? "success" : "warning"}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label={`Score: ${aiResult.completenessScore}/100`}
                  size="small"
                  variant="outlined"
                />
              </Box>

              <Typography variant="caption" display="block" sx={{ mb: 0.5 }}>
                <strong>URL Valid:</strong> {aiResult.isUrlValid ? "✅ Yes" : "❌ No"} — {aiResult.urlIssues}
              </Typography>
              <Typography variant="caption" display="block" sx={{ mb: 0.5 }}>
                <strong>Content Relevant:</strong> {aiResult.isContentRelevant ? "✅ Yes" : "❌ No"} — {aiResult.relevanceNotes}
              </Typography>
              <Typography variant="caption" display="block" sx={{ mt: 1, fontStyle: "italic" }}>
                {aiResult.autoFeedback}
              </Typography>

              {aiResult.suggestedActions?.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" fontWeight={700}>Suggested Actions:</Typography>
                  {aiResult.suggestedActions.map((action, idx) => (
                    <Typography key={idx} variant="caption" display="block" sx={{ ml: 1 }}>
                      • {action}
                    </Typography>
                  ))}
                </Box>
              )}
            </Paper>
          )}

          {/* Review Decision */}
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
            Evaluation Decision:
          </Typography>
          <RadioGroup
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            sx={{ mb: 2 }}
          >
            <FormControlLabel
              value="Completed"
              control={<Radio color="success" />}
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  <Typography variant="body2" fontWeight={700} color="success.dark">
                    Approve & Mark Completed ✅
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    (Accepts submission as successfully verified)
                  </Typography>
                </Box>
              }
            />
            <FormControlLabel
              value="Needs Revision"
              control={<Radio color="error" />}
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  <Typography variant="body2" fontWeight={700} color="error.dark">
                    Request Changes / Needs Revision ⚠️
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    (Returns task to student with feedback)
                  </Typography>
                </Box>
              }
            />
          </RadioGroup>

          {/* Review Feedback */}
          <TextField
            fullWidth
            multiline
            rows={3}
            label={decision === "Needs Revision" ? "Feedback / Required Changes *" : "Optional Comments / Accolades"}
            placeholder="e.g. Looks good! Add unit tests for auth error handling."
            value={reviewFeedback}
            onChange={(e) => setReviewFeedback(e.target.value)}
            required={decision === "Needs Revision"}
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={decision === "Completed" ? "success" : "warning"}
            startIcon={
              decision === "Completed" ? <CheckCircleOutlineIcon /> : <EditNoteIcon />
            }
            disabled={loading}
          >
            {loading
              ? "Submitting..."
              : decision === "Completed"
              ? "Approve Task"
              : "Submit Revision Request"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ReviewDialog;
