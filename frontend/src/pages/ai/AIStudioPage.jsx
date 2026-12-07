import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  Paper,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AssessmentIcon from "@mui/icons-material/Assessment";
import HistoryIcon from "@mui/icons-material/History";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import KeyIcon from "@mui/icons-material/Key";
import aiApi from "../../api/aiApi.js";
import taskApi from "../../api/taskApi.js";
import AISettingsDialog from "../../components/ai/AISettingsDialog.jsx";

const AIStudioPage = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiKeyStatus, setAiKeyStatus] = useState(null);

  const checkKeyStatus = async () => {
    try {
      const res = await aiApi.getConfig();
      setAiKeyStatus(res);
    } catch (err) {
      console.warn("Could not check AI config status:", err.message);
    }
  };

  useEffect(() => {
    checkKeyStatus();
  }, []);

  // Tab 0: Description Generator
  const [descTitle, setDescTitle] = useState("");
  const [descResult, setDescResult] = useState(null);
  const [descLoading, setDescLoading] = useState(false);

  // Tab 1: Prioritization
  const [prioritizeList, setPrioritizeList] = useState([]);
  const [prioritizeLoading, setPrioritizeLoading] = useState(false);

  // Tab 2: Daily Planner
  const [planHours, setPlanHours] = useState(7);
  const [planDate, setPlanDate] = useState(new Date().toISOString().split("T")[0]);
  const [planResult, setPlanResult] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);

  // Tab 3: Summary
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Tab 4: AI History
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // 1. Generate Description
  const handleGenerateDescription = async (e) => {
    e.preventDefault();
    if (!descTitle.trim()) return;
    setErrorMsg("");
    setDescLoading(true);
    try {
      const res = await aiApi.generateDescription(descTitle);
      setDescResult(res.result);
    } catch (err) {
      setErrorMsg(err.message || "Failed to generate task description.");
    } finally {
      setDescLoading(false);
    }
  };

  // Convert AI generated description into actual MongoDB Task
  const handleSaveAsTask = async () => {
    if (!descResult) return;
    try {
      let desc = descResult.description || "";
      if (descResult.actionableSteps) {
        desc += "\n\nSteps:\n" + descResult.actionableSteps.map((s) => `• ${s}`).join("\n");
      }
      await taskApi.createTask({
        title: descTitle,
        description: desc,
        category: descResult.suggestedCategory || "Work",
        priority: descResult.suggestedPriority || "Medium",
        dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        estimatedHours: descResult.estimatedHours || 2,
        tags: descResult.suggestedTags || []
      });
      setSuccessMsg(`Task "${descTitle}" saved to your database successfully!`);
    } catch (err) {
      setErrorMsg(err.message || "Failed to save task.");
    }
  };

  // 2. Prioritize Tasks
  const handlePrioritize = async () => {
    setErrorMsg("");
    setPrioritizeLoading(true);
    try {
      const res = await aiApi.prioritizeTasks();
      setPrioritizeList(res.rankedTasks || []);
    } catch (err) {
      setErrorMsg(err.message || "Failed to prioritize tasks.");
    } finally {
      setPrioritizeLoading(false);
    }
  };

  // 3. Daily Plan
  const handleDailyPlan = async () => {
    setErrorMsg("");
    setPlanLoading(true);
    try {
      const res = await aiApi.generateDailyPlan(Number(planHours), planDate);
      setPlanResult(res.dailySchedule);
    } catch (err) {
      setErrorMsg(err.message || "Failed to create daily plan.");
    } finally {
      setPlanLoading(false);
    }
  };

  // 4. Summarize Tasks
  const handleSummarize = async () => {
    setErrorMsg("");
    setSummaryLoading(true);
    try {
      const res = await aiApi.summarizeTasks();
      setSummaryData(res);
    } catch (err) {
      setErrorMsg(err.message || "Failed to summarize tasks.");
    } finally {
      setSummaryLoading(false);
    }
  };

  // 5. Load History
  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await aiApi.getHistory();
      setHistoryList(res.history || []);
    } catch (err) {
      console.error("Failed to load history:", err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteHistory = async (id) => {
    try {
      await aiApi.deleteHistory(id);
      setHistoryList((prev) => prev.filter((h) => h._id !== id));
    } catch (err) {
      alert(err.message || "Failed to delete history item.");
    }
  };

  useEffect(() => {
    if (activeTab === 4) {
      loadHistory();
    }
  }, [activeTab]);

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto" }}>
      {/* Title & Key Configuration Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          mb: 3
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              bgcolor: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              boxShadow: "0 4px 10px rgba(79, 70, 229, 0.3)"
            }}
          >
            <AutoAwesomeIcon />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight={800}>
              Gemini AI Intelligence Studio
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Advanced agentic productivity tools powered by Google Gemini
            </Typography>
          </Box>
        </Box>

        <Button
          variant="outlined"
          color="primary"
          startIcon={<KeyIcon />}
          onClick={() => setSettingsOpen(true)}
          sx={{ fontWeight: 600, py: 1, px: 2 }}
        >
          {aiKeyStatus?.hasCustomKey
            ? `AI Key (${aiKeyStatus.maskedKey})`
            : "Configure AI Key"}
        </Button>
      </Box>

      {/* Missing Key Advisory Banner */}
      {aiKeyStatus && !aiKeyStatus.hasCustomKey && !aiKeyStatus.isEnvConfigured && (
        <Alert
          severity="info"
          sx={{ mb: 2.5, borderRadius: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => setSettingsOpen(true)}
              sx={{ fontWeight: 700 }}
            >
              Add Key Now
            </Button>
          }
        >
          <strong>No Gemini API Key is configured yet.</strong> Click "Add Key Now" to enter your free API key from Google AI Studio and unlock all AI features!
        </Alert>
      )}

      {/* Alert Banners */}
      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg("")}>
          {errorMsg}
        </Alert>
      )}
      {successMsg && (
        <Alert severity="success" sx={{ mb: 2.5 }} onClose={() => setSuccessMsg("")}>
          {successMsg}
        </Alert>
      )}

      {/* Tabs Bar */}
      <Paper elevation={0} sx={{ borderBottom: "1px solid #e2e8f0", mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab icon={<AutoAwesomeIcon />} iconPosition="start" label="Task Breakdown" />
          <Tab icon={<FormatListNumberedIcon />} iconPosition="start" label="Smart Prioritizer" />
          <Tab icon={<CalendarMonthIcon />} iconPosition="start" label="Daily Planner" />
          <Tab icon={<AssessmentIcon />} iconPosition="start" label="Productivity Review" />
          <Tab icon={<HistoryIcon />} iconPosition="start" label="AI History Log" />
        </Tabs>
      </Paper>

      {/* TAB 0: Task Description & Breakdown */}
      {activeTab === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
                  Generate Task Breakdown
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  Enter any goal or title. Gemini will return a comprehensive description,
                  5 concrete steps, effort estimate, and ideal tags.
                </Typography>

                <Box component="form" onSubmit={handleGenerateDescription}>
                  <TextField
                    fullWidth
                    required
                    label="Task or Project Goal"
                    placeholder="e.g., Deploy Node.js backend to Render with MongoDB Atlas"
                    value={descTitle}
                    onChange={(e) => setDescTitle(e.target.value)}
                    sx={{ mb: 2 }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    disabled={descLoading || !descTitle.trim()}
                    startIcon={descLoading ? <CircularProgress size={16} /> : <AutoAwesomeIcon />}
                    sx={{ py: 1.2 }}
                  >
                    {descLoading ? "Analyzing Goal..." : "Generate AI Breakdown"}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={7}>
            {descResult ? (
              <Card sx={{ bgcolor: "#fafbfd", border: "1px solid #c7d2fe" }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                    <Typography variant="h6" fontWeight={700} color="primary.main">
                      {descTitle}
                    </Typography>
                    <Button variant="outlined" size="small" onClick={handleSaveAsTask}>
                      Save as Active Task
                    </Button>
                  </Box>

                  <Typography variant="body2" sx={{ mb: 2, lineHeight: 1.6 }}>
                    {descResult.description}
                  </Typography>

                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                    Actionable Steps:
                  </Typography>
                  <Box component="ul" sx={{ pl: 2.5, mb: 2.5 }}>
                    {descResult.actionableSteps?.map((step, idx) => (
                      <Typography component="li" variant="body2" key={idx} sx={{ mb: 0.5 }}>
                        {step}
                      </Typography>
                    ))}
                  </Box>

                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                    <Chip label={`Est. Effort: ${descResult.estimatedHours || 2} hrs`} size="small" />
                    <Chip label={`Suggested Priority: ${descResult.suggestedPriority}`} size="small" color="secondary" />
                    <Chip label={`Category: ${descResult.suggestedCategory}`} size="small" />
                  </Box>
                </CardContent>
              </Card>
            ) : (
              <Paper sx={{ p: 4, textAlign: "center", border: "1px dashed #cbd5e1" }}>
                <AutoAwesomeIcon sx={{ fontSize: 40, color: "text.secondary", mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Your structured AI breakdown will appear here.
                </Typography>
              </Paper>
            )}
          </Grid>
        </Grid>
      )}

      {/* TAB 1: Smart Prioritizer */}
      {activeTab === 1 && (
        <Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Eisenhower Matrix Prioritization
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ranks all your incomplete tasks according to urgency, priority, and complexity.
              </Typography>
            </Box>
            <Button
              variant="contained"
              onClick={handlePrioritize}
              disabled={prioritizeLoading}
              startIcon={prioritizeLoading ? <CircularProgress size={16} /> : <FormatListNumberedIcon />}
            >
              {prioritizeLoading ? "Evaluating..." : "Run AI Prioritizer"}
            </Button>
          </Box>

          {prioritizeList.length > 0 ? (
            <Grid container spacing={2}>
              {prioritizeList.map((item, idx) => (
                <Grid item xs={12} sm={6} key={idx}>
                  <Card sx={{ borderLeft: idx === 0 ? "4px solid #10b981" : "4px solid #4f46e5" }}>
                    <CardContent>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                        <Chip
                          label={`Rank #${item.rank || idx + 1}`}
                          size="small"
                          color={idx === 0 ? "success" : "primary"}
                          sx={{ fontWeight: 700 }}
                        />
                        <Chip label={item.suggestedPriority || "Medium"} size="small" />
                      </Box>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.reasoning}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Paper sx={{ p: 4, textAlign: "center", border: "1px dashed #cbd5e1" }}>
              <Typography variant="body2" color="text.secondary">
                Click "Run AI Prioritizer" to inspect and rank your tasks.
              </Typography>
            </Paper>
          )}
        </Box>
      )}

      {/* TAB 2: Daily Planner */}
      {activeTab === 2 && (
        <Box>
          <Box sx={{ display: "flex", gap: 2, alignItems: "center", mb: 3, flexWrap: "wrap" }}>
            <TextField
              type="number"
              size="small"
              label="Available Hours"
              value={planHours}
              onChange={(e) => setPlanHours(e.target.value)}
              sx={{ width: 160 }}
            />
            <TextField
              type="date"
              size="small"
              label="Date"
              InputLabelProps={{ shrink: true }}
              value={planDate}
              onChange={(e) => setPlanDate(e.target.value)}
              sx={{ width: 180 }}
            />
            <Button
              variant="contained"
              onClick={handleDailyPlan}
              disabled={planLoading}
              startIcon={planLoading ? <CircularProgress size={16} /> : <CalendarMonthIcon />}
            >
              {planLoading ? "Scheduling..." : "Generate Day Schedule"}
            </Button>
          </Box>

          {planResult && (
            <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid #e2e8f0" }}>
              <Table>
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Time Slot</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Task Activity</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Focus Tip</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {planResult.schedule?.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 600, color: "primary.main" }}>{item.timeSlot}</TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>{item.task}</TableCell>
                      <TableCell><Chip label={item.type || "Focus"} size="small" /></TableCell>
                      <TableCell sx={{ color: "text.secondary" }}>{item.focusAdvice || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

      {/* TAB 3: Productivity Review */}
      {activeTab === 3 && (
        <Box>
          <Box sx={{ mb: 3 }}>
            <Button
              variant="contained"
              onClick={handleSummarize}
              disabled={summaryLoading}
              startIcon={summaryLoading ? <CircularProgress size={16} /> : <AssessmentIcon />}
            >
              {summaryLoading ? "Reviewing..." : "Compile Productivity Review"}
            </Button>
          </Box>

          {summaryData && (
            <Paper sx={{ p: 3, border: "1px solid #c7d2fe", bgcolor: "#f8faff" }}>
              <Typography variant="h6" fontWeight={700} color="primary.main" sx={{ mb: 1.5 }}>
                Productivity Assessment
              </Typography>
              <Typography variant="body1" sx={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>
                {summaryData.summary}
              </Typography>
            </Paper>
          )}
        </Box>
      )}

      {/* TAB 4: History Log */}
      {activeTab === 4 && (
        <Box>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            AI Interaction History
          </Typography>
          {historyLoading ? (
            <CircularProgress />
          ) : historyList.length === 0 ? (
            <Alert severity="info">No AI queries recorded yet.</Alert>
          ) : (
            <List sx={{ p: 0 }}>
              {historyList.map((item) => (
                <Paper
                  key={item._id}
                  elevation={0}
                  sx={{ p: 2, mb: 1.5, border: "1px solid #e2e8f0" }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
                    <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                      <Chip label={item.actionType} size="small" color="primary" sx={{ textTransform: "capitalize" }} />
                      <Typography variant="caption" color="text.secondary">
                        {new Date(item.createdAt).toLocaleString()}
                      </Typography>
                    </Box>
                    <IconButton size="small" onClick={() => handleDeleteHistory(item._id)}>
                      <DeleteOutlineIcon fontSize="small" color="action" />
                    </IconButton>
                  </Box>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {item.prompt}
                  </Typography>
                </Paper>
              ))}
            </List>
          )}
        </Box>
      )}

      {/* AI Settings Modal */}
      <AISettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onConfigUpdated={checkKeyStatus}
      />
    </Box>
  );
};

export default AIStudioPage;
