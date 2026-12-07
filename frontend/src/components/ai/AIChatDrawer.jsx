import React, { useState, useRef, useEffect } from "react";
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  TextField,
  Button,
  Avatar,
  Paper,
  CircularProgress,
  Chip,
  Alert
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import PersonIcon from "@mui/icons-material/Person";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import aiApi from "../../api/aiApi.js";

const QUICK_PROMPTS = [
  "What tasks should I focus on today?",
  "Are any tasks currently overdue?",
  "Create a task: Build login page with JWT auth",
  "Summarize my high priority workloads",
  "How many hours of work do I have left?"
];

const AIChatDrawer = ({ open, onClose, onTaskCreated }) => {
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Hello! I am TaskFlow AI. I have live access to your active tasks and deadlines.\n\n💡 You can also ask me to **create tasks** for you! Just say something like:\n• \"Create a task to build the login page\"\n• \"Add a task: Deploy backend to Render\"\n• \"Schedule a code review for Batch 2026-A\"\n\nWhat would you like to do today?"
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (open) {
      scrollToBottom();
    }
  }, [messages, open]);

  const handleSend = async (messageToSend) => {
    const text = messageToSend || inputText;
    if (!text.trim() || loading) return;

    const userMessage = { sender: "user", text };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setLoading(true);

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        sender: m.sender,
        text: m.text
      }));
      const res = await aiApi.chatWithAI(text, historyPayload);

      const actionTask = res.createdTask || res.updatedTask || res.submittedTask || res.deletedTask;
      const actionType = res.createdTask
        ? "created"
        : res.submittedTask
        ? "submitted"
        : res.updatedTask
        ? "updated"
        : res.deletedTask
        ? "deleted"
        : null;

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: res.answer || "No response received from Gemini.",
          createdTask: res.createdTask || null,
          createdUser: res.createdUser || null,
          actionTask,
          actionType,
          affectedCount: res.affectedCount || 0
        }
      ]);

      if (actionTask || res.createdUser || (res.affectedCount && res.affectedCount > 0)) {
        window.dispatchEvent(new CustomEvent("taskflow:tasks-updated", { detail: actionTask || res.createdUser }));
        if (onTaskCreated && actionTask) onTaskCreated(actionTask);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `Error communicating with Gemini: ${err.message}. Please check your backend connection.`,
          isError: true
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: "100%", sm: 420 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between"
        }
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #e2e8f0",
          backgroundColor: "#f8fafc"
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
            <SmartToyIcon fontSize="small" />
          </Avatar>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              TaskFlow AI Assistant
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Chat • Create Tasks • Get Guidance
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Chat Messages */}
      <Box
        sx={{
          flexGrow: 1,
          overflowY: "auto",
          p: 2,
          display: "flex",
          flexDirection: "column",
          gap: 2
        }}
      >
        {messages.map((msg, index) => {
          const isAI = msg.sender === "ai";
          return (
            <Box key={index}>
              <Box
                sx={{
                  display: "flex",
                  gap: 1.2,
                  flexDirection: isAI ? "row" : "row-reverse",
                  alignItems: "flex-start"
                }}
              >
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    bgcolor: isAI ? "primary.main" : "secondary.main",
                    fontSize: 14
                  }}
                >
                  {isAI ? <SmartToyIcon sx={{ fontSize: 18 }} /> : <PersonIcon sx={{ fontSize: 18 }} />}
                </Avatar>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.8,
                    maxWidth: "82%",
                    borderRadius: 2.5,
                    backgroundColor: msg.isError
                      ? "#fee2e2"
                      : isAI
                      ? "#f1f5f9"
                      : "primary.main",
                    color: msg.isError
                      ? "#b91c1c"
                      : isAI
                      ? "text.primary"
                      : "#ffffff",
                    whiteSpace: "pre-line",
                    fontSize: "0.88rem",
                    lineHeight: 1.5
                  }}
                >
                  {msg.text}
                </Paper>
              </Box>

              {/* User / Trainer Created Confirmation Card */}
              {msg.createdUser && (
                <Alert
                  severity="success"
                  icon={<PersonIcon />}
                  sx={{
                    mt: 1,
                    ml: 5,
                    maxWidth: "82%",
                    borderRadius: 2,
                    "& .MuiAlert-message": { width: "100%" }
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                    👤 {msg.createdUser.role} Account Created!
                  </Typography>
                  <Typography variant="caption" display="block">
                    <strong>Name:</strong> {msg.createdUser.name}
                  </Typography>
                  <Typography variant="caption" display="block">
                    <strong>Email:</strong> {msg.createdUser.email}
                  </Typography>
                  <Typography variant="caption" display="block">
                    <strong>Temp Password:</strong> {msg.createdUser.tempPassword}
                  </Typography>
                </Alert>
              )}

              {/* Task Created / Updated / Submitted Confirmation Card */}
              {msg.actionTask && (
                <Alert
                  severity={msg.actionTask.status === "Needs Revision" ? "warning" : "success"}
                  icon={<TaskAltIcon />}
                  sx={{
                    mt: 1,
                    ml: 5,
                    maxWidth: "82%",
                    borderRadius: 2,
                    "& .MuiAlert-message": { width: "100%" }
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                    {msg.actionType === "created"
                      ? "✨ New Task Created!"
                      : msg.actionType === "submitted"
                      ? `🚀 Task Submitted (${msg.actionTask.status})`
                      : msg.actionType === "deleted"
                      ? "🗑️ Task Deleted!"
                      : `✅ Task Updated (${msg.actionTask.status})`}
                    {msg.affectedCount > 1 ? ` (${msg.affectedCount} tasks updated)` : ""}
                  </Typography>
                  <Typography variant="caption" display="block">
                    <strong>Title:</strong> {msg.actionTask.title}
                  </Typography>
                  {msg.actionTask.submissionUrl && (
                    <Typography variant="caption" display="block" sx={{ wordBreak: "break-all" }}>
                      <strong>URL:</strong> {msg.actionTask.submissionUrl}
                    </Typography>
                  )}
                </Alert>
              )}
            </Box>
          );
        })}

        {loading && (
          <Box sx={{ display: "flex", gap: 1.2, alignItems: "center" }}>
            <Avatar sx={{ width: 30, height: 30, bgcolor: "primary.main" }}>
              <SmartToyIcon sx={{ fontSize: 18 }} />
            </Avatar>
            <Paper elevation={0} sx={{ p: 1.5, bgcolor: "#f1f5f9", borderRadius: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">
                  Gemini is thinking...
                </Typography>
              </Box>
            </Paper>
          </Box>
        )}

        <div ref={messagesEndRef} />
      </Box>

      {/* Quick Prompts Suggestions */}
      <Box sx={{ px: 2, py: 1, borderTop: "1px solid #f1f5f9" }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.8 }}>
          Suggestions:
        </Typography>
        <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap" }}>
          {QUICK_PROMPTS.map((prompt, i) => (
            <Chip
              key={i}
              label={prompt}
              size="small"
              onClick={() => handleSend(prompt)}
              disabled={loading}
              sx={{
                fontSize: "0.72rem",
                cursor: "pointer",
                "&:hover": { backgroundColor: "#e2e8f0" }
              }}
            />
          ))}
        </Box>
      </Box>

      {/* Input Box */}
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        sx={{
          p: 2,
          borderTop: "1px solid #e2e8f0",
          display: "flex",
          gap: 1,
          backgroundColor: "#ffffff"
        }}
      >
        <TextField
          size="small"
          fullWidth
          placeholder="Ask a question or say 'create a task: ...'"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={loading}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={!inputText.trim() || loading}
          sx={{ minWidth: 44, px: 2 }}
        >
          <SendIcon fontSize="small" />
        </Button>
      </Box>
    </Drawer>
  );
};

export default AIChatDrawer;
