import React, { useState, useEffect, useMemo } from "react";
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
  CircularProgress,
  MenuItem,
  InputAdornment,
  IconButton,
  Chip,
  Divider,
  Link
} from "@mui/material";
import KeyIcon from "@mui/icons-material/Key";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import aiApi from "../../api/aiApi.js";

const DEFAULT_MODELS = [
  { value: "auto", label: "Auto-Select Best Available Model (Recommended)" },
  { value: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
  { value: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
  { value: "gemini-3.6-flash", label: "Gemini 3.6 Flash" },
  { value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
  { value: "gemini-4-neon", label: "Gemini 4 Neon" }
];

const AISettingsDialog = ({ open, onClose, onConfigUpdated }) => {
  const [config, setConfig] = useState({
    hasCustomKey: false,
    maskedKey: "",
    model: "auto",
    isEnvConfigured: false,
    activeSource: "none"
  });

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("auto");
  const [discoveredModels, setDiscoveredModels] = useState([]);
  const [showKey, setShowKey] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectionState, setConnectionState] = useState("unknown"); // "unknown" | "connected" | "disconnected"
  const [activeWorkingModel, setActiveWorkingModel] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const modelOptions = useMemo(() => {
    const map = new Map();
    for (const item of DEFAULT_MODELS) {
      map.set(item.value, item);
    }
    for (const name of discoveredModels) {
      if (!map.has(name)) {
        map.set(name, { value: name, label: `${name} (Detected)` });
      }
    }
    if (selectedModel && !map.has(selectedModel)) {
      map.set(selectedModel, { value: selectedModel, label: selectedModel });
    }
    return Array.from(map.values());
  }, [discoveredModels, selectedModel]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const res = await aiApi.getConfig();
      setConfig(res);
      setSelectedModel(res.model || "auto");

      if (res.hasCustomKey || res.isEnvConfigured) {
        try {
          const modelsRes = await aiApi.getModels();
          if (Array.isArray(modelsRes?.models) && modelsRes.models.length > 0) {
            setDiscoveredModels(modelsRes.models);
            setConnectionState("connected");
            setActiveWorkingModel(
              res.model && res.model !== "auto" ? res.model : modelsRes.models[0]
            );
          } else {
            setConnectionState("disconnected");
          }
        } catch (err) {
          setConnectionState("disconnected");
          setErrorMsg(err.message || "Configured key could not connect to Gemini.");
        }
      } else {
        setConnectionState("disconnected");
        setActiveWorkingModel("");
      }
    } catch (err) {
      console.error("Failed to load AI config:", err.message);
      setConnectionState("disconnected");
      setErrorMsg("Failed to fetch current AI configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadConfig();
      setApiKeyInput("");
      setTestResult(null);
      setErrorMsg("");
      setSuccessMsg("");
    }
  }, [open]);

  // Test the entered or existing key without saving
  const handleTestKey = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setTestResult(null);
    setTesting(true);
    try {
      const res = await aiApi.testKey({
        apiKey: apiKeyInput.trim() || undefined,
        model: selectedModel
      });

      if (Array.isArray(res.availableModels) && res.availableModels.length > 0) {
        setDiscoveredModels(res.availableModels);
      }

      if (res.workingModel && selectedModel !== "auto" && res.workingModel !== selectedModel) {
        setSelectedModel(res.workingModel);
      }

      setConnectionState("connected");
      setActiveWorkingModel(res.workingModel || "");
      setTestResult({
        success: true,
        message: res.message || "Connected to Gemini! API key verified."
      });
    } catch (err) {
      setConnectionState("disconnected");
      setActiveWorkingModel("");
      setTestResult({
        success: false,
        message: `Not connected: ${err.message || "Failed to validate API key with Gemini."}`
      });
    } finally {
      setTesting(false);
    }
  };

  // Save the custom key and model (backend verifies live connection first)
  const handleSave = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim() && !config.hasCustomKey && !config.isEnvConfigured) {
      setErrorMsg("Please enter an API key.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");
    setTestResult(null);
    try {
      const res = await aiApi.updateConfig({
        apiKey: apiKeyInput.trim() || undefined,
        model: selectedModel
      });

      if (Array.isArray(res.availableModels) && res.availableModels.length > 0) {
        setDiscoveredModels(res.availableModels);
      }

      setConnectionState(res.connected ? "connected" : "disconnected");
      setActiveWorkingModel(res.workingModel || "");
      setSuccessMsg(
        res.message ||
          `Connected to Gemini! Configuration saved${res.workingModel ? ` (active model: ${res.workingModel})` : ""}.`
      );
      setApiKeyInput("");

      const refreshed = await aiApi.getConfig();
      setConfig(refreshed);
      setSelectedModel(refreshed.model || "auto");
      if (onConfigUpdated) onConfigUpdated();
    } catch (err) {
      setConnectionState("disconnected");
      setActiveWorkingModel("");
      setErrorMsg(`Not connected — ${err.message || "Failed to verify and save AI settings."}`);
    } finally {
      setSaving(false);
    }
  };

  // Revert back to system default (.env)
  const handleRevert = async () => {
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");
    setTestResult(null);
    try {
      await aiApi.deleteConfig();
      setSuccessMsg("Reverted to system default configuration.");
      setApiKeyInput("");
      await loadConfig();
      if (onConfigUpdated) onConfigUpdated();
    } catch (err) {
      setErrorMsg(err.message || "Failed to revert AI settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.5, fontWeight: 700 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            bgcolor: "primary.main",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <KeyIcon fontSize="small" />
        </Box>
        Gemini AI Key & Model Settings
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Configure your Google Gemini API key directly from the UI. Saving verifies your connection
          with Gemini and automatically selects a working model if needed.
        </Typography>

        {/* Current Active Source & Connection Pill */}
        <Box
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: 2,
            bgcolor: "#f8fafc",
            border: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Current AI Status:
            </Typography>
            <Typography variant="subtitle2" fontWeight={700}>
              {config.activeSource === "custom"
                ? `Custom Key (${config.maskedKey})`
                : config.activeSource === "system_env"
                ? "System Backend (.env Key)"
                : "No Key Configured"}
              {connectionState === "connected" && activeWorkingModel
                ? ` • ${activeWorkingModel}`
                : ""}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            {loading ? (
              <Chip label="Checking..." size="small" />
            ) : connectionState === "connected" ? (
              <Chip
                icon={<CheckCircleIcon />}
                label="Connected"
                color="success"
                size="small"
                sx={{ fontWeight: 700 }}
              />
            ) : (
              <Chip
                icon={<ErrorOutlineIcon />}
                label="Not Connected"
                color="error"
                size="small"
                sx={{ fontWeight: 700 }}
              />
            )}
          </Box>
        </Box>

        {errorMsg && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg("")}>
            {errorMsg}
          </Alert>
        )}

        {successMsg && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg("")}>
            {successMsg}
          </Alert>
        )}

        {testResult && (
          <Alert
            severity={testResult.success ? "success" : "error"}
            sx={{ mb: 2 }}
            onClose={() => setTestResult(null)}
          >
            {testResult.message}
          </Alert>
        )}

        {/* Form Fields */}
        <Box component="form" onSubmit={handleSave} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            fullWidth
            label="Google Gemini API Key"
            placeholder={config.hasCustomKey ? "Enter new key to replace existing" : "AQ.... or AIza..."}
            type={showKey ? "text" : "password"}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            helperText="Paste your key from Google AI Studio. Connection is verified automatically when you save."
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowKey(!showKey)}
                    edge="end"
                    size="small"
                  >
                    {showKey ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />

          <TextField
            select
            fullWidth
            label="Gemini Model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            helperText="Auto-Select automatically picks and falls back to any working Gemini model for your key."
          >
            {modelOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>

          {/* Test & Revert Actions */}
          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
            <Button
              variant="outlined"
              color="secondary"
              onClick={handleTestKey}
              disabled={testing || saving || (!apiKeyInput.trim() && !config.hasCustomKey && !config.isEnvConfigured)}
              startIcon={testing ? <CircularProgress size={16} /> : <CheckCircleIcon />}
            >
              {testing ? "Testing with Gemini..." : "Test Key Connection"}
            </Button>

            {config.hasCustomKey && (
              <Button
                variant="outlined"
                color="inherit"
                onClick={handleRevert}
                disabled={saving || testing}
                startIcon={<RestartAltIcon />}
              >
                Revert to System Default
              </Button>
            )}
          </Box>
        </Box>

        <Divider sx={{ my: 2.5 }} />

        {/* Free Key Helper Link */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="caption" color="text.secondary">
            Don't have a Google Gemini key?
          </Typography>
          <Button
            size="small"
            variant="text"
            component={Link}
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<OpenInNewIcon fontSize="inherit" />}
          >
            Get Free Key in AI Studio
          </Button>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={saving || testing || (!apiKeyInput.trim() && selectedModel === config.model)}
        >
          {saving ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <CircularProgress size={18} color="inherit" />
              <span>Connecting & Saving...</span>
            </Box>
          ) : (
            "Save & Connect"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AISettingsDialog;
