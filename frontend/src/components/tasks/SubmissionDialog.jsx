import React, { useState, useEffect } from "react";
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
  LinearProgress,
  Chip
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import GitHubIcon from "@mui/icons-material/GitHub";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import AttachFileIcon from "@mui/icons-material/AttachFile";

const ACCEPTED_EXTENSIONS = ".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.zip,.png,.jpg,.jpeg";
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file

const readFileAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        dataBase64: reader.result
      });
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });

const SubmissionDialog = ({ open, task, onClose, onSubmit, loading }) => {
  const [submissionUrl, setSubmissionUrl] = useState(task?.submissionUrl || "");
  const [submissionNotes, setSubmissionNotes] = useState(task?.submissionNotes || "");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (open) {
      setSubmissionUrl(task?.submissionUrl || "");
      setSubmissionNotes(task?.submissionNotes || "");
      setSelectedFiles([]);
      setErrorMsg("");
    }
  }, [open, task]);

  const handleFilesChange = async (e) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;

    const oversized = fileList.find((f) => f.size > MAX_FILE_SIZE_BYTES);
    if (oversized) {
      setErrorMsg(`File "${oversized.name}" exceeds the 10 MB limit.`);
      return;
    }

    try {
      const encoded = await Promise.all(fileList.slice(0, 5).map(readFileAsBase64));
      setSelectedFiles((prev) => [...prev, ...encoded].slice(0, 5));
      setErrorMsg("");
    } catch (err) {
      setErrorMsg(err.message || "Could not read selected file.");
    }
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!submissionUrl.trim() && !submissionNotes.trim() && selectedFiles.length === 0) {
      setErrorMsg("Please provide a GitHub/project URL, upload a file (PDF/DOC/PPT), or enter notes.");
      return;
    }
    setErrorMsg("");
    onSubmit(task._id, {
      submissionUrl: submissionUrl.trim(),
      submissionNotes: submissionNotes.trim(),
      files: selectedFiles
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Submit Assignment for Review 🚀
        </DialogTitle>

        <DialogContent dividers sx={{ pt: 2 }}>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
              {errorMsg}
            </Alert>
          )}

          <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
            {task?.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Submit a GitHub/live URL, upload documents (PDF, DOC, DOCX, PPT, PPTX, ZIP), or both.
          </Typography>

          {/* AI Auto-Review Notice */}
          <Alert
            severity="info"
            icon={<SmartToyIcon />}
            sx={{ mb: 2.5, borderRadius: 2 }}
          >
            <Typography variant="caption" fontWeight={600}>
              🤖 AI Auto-Review Enabled
            </Typography>
            <Typography variant="caption" display="block" color="text.secondary">
              Your submitted URL, uploaded PDF/DOC/PPT files, and notes will be automatically
              verified by Gemini AI with instant feedback.
            </Typography>
          </Alert>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label="Project / GitHub / Drive URL (Optional if uploading files)"
              placeholder="https://github.com/username/project-repo"
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              helperText="GitHub, GitLab, Google Drive, Netlify, Vercel, CodeSandbox, Replit, or live deployment URL"
              InputProps={{
                startAdornment: (
                  <GitHubIcon sx={{ mr: 1, fontSize: 20, color: "text.secondary" }} />
                )
              }}
            />

            {/* File Upload Area (PDF / DOC / PPT / ZIP / Images) */}
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                border: "1.5px dashed #cbd5e1",
                bgcolor: "#f8fafc",
                textAlign: "center"
              }}
            >
              <Button
                component="label"
                variant="outlined"
                startIcon={<UploadFileIcon />}
                disabled={loading}
                sx={{ fontWeight: 700, mb: 1 }}
              >
                Upload PDF, DOC, DOCX, PPT, PPTX, or ZIP
                <input
                  type="file"
                  hidden
                  multiple
                  accept={ACCEPTED_EXTENSIONS}
                  onChange={handleFilesChange}
                />
              </Button>
              <Typography variant="caption" color="text.secondary" display="block">
                Up to 5 files (max 10 MB each). Supports PDF, Word, PowerPoint, Text, ZIP, and Images.
              </Typography>

              {selectedFiles.length > 0 && (
                <Box sx={{ mt: 1.5, display: "flex", gap: 0.8, flexWrap: "wrap", justifyContent: "center" }}>
                  {selectedFiles.map((f, idx) => (
                    <Chip
                      key={`${f.fileName}-${idx}`}
                      icon={<AttachFileIcon />}
                      label={`${f.fileName} (${Math.max(1, Math.round(f.size / 1024))} KB)`}
                      onDelete={() => handleRemoveFile(idx)}
                      color="primary"
                      variant="outlined"
                      size="small"
                    />
                  ))}
                </Box>
              )}
            </Box>

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Submission Notes & Comments"
              placeholder="Explain completed features, test credentials, or questions for your Support Mentor..."
              value={submissionNotes}
              onChange={(e) => setSubmissionNotes(e.target.value)}
            />
          </Box>

          {loading && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <SmartToyIcon sx={{ fontSize: 18, color: "primary.main" }} />
                <Typography variant="caption" fontWeight={600} color="primary.main">
                  Uploading & AI-verifying your submission...
                </Typography>
              </Box>
              <LinearProgress color="primary" />
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            startIcon={<SendIcon />}
            disabled={loading}
          >
            {loading ? "Submitting & Verifying..." : "Submit for AI Review"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default SubmissionDialog;
