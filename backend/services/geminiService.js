import { GoogleGenAI } from "@google/genai";
import defaultAI from "../config/gemini.js";
import ApiError from "../utils/ApiError.js";

const DEFAULT_MODEL = "gemini-3.8-flash";
const FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-4-neon"
];

// In-memory cache of discovered generateContent models and last working model per API key (10 min TTL)
const modelCache = new Map();
const workingModelCache = new Map();
const MODEL_CACHE_TTL_MS = 10 * 60 * 1000;

const GEMINI_ATTEMPT_TIMEOUT_MS = 20000;

const withTimeout = (promise, ms = GEMINI_ATTEMPT_TIMEOUT_MS) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`timeout after ${ms}ms`)), ms)
    )
  ]);

const isRetryableModelError = (error) => {
  const msg = String(error?.message || "");
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("not found") ||
    msg.includes("no longer available") ||
    msg.includes("not supported for generateContent") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("quota") ||
    msg.includes("timeout after")
  );
};

const isInvalidKeyError = (error) => {
  const msg = String(error?.message || "");
  return msg.includes("API_KEY_INVALID") || msg.includes("API key not valid");
};

/**
 * Ranks discovered Gemini models so fast, general-purpose text/multimodal models come first.
 */
const rankDiscoveredModels = (names) => {
  const priorityOrder = [
    "gemini-3.8-flash",
    "gemini-4-hydrogen",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-4-neon",
    "gemini-4-argon",
    "gemini-4-carbon"
  ];

  return [...new Set(names)].sort((a, b) => {
    const idxA = priorityOrder.indexOf(a);
    const idxB = priorityOrder.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    // Prefer flash / hydrogen / neon over preview/experimental
    const score = (name) => {
      let s = 0;
      if (name.includes("flash")) s -= 3;
      if (name.includes("hydrogen") || name.includes("neon")) s -= 2;
      if (name.includes("preview") || name.includes("exp")) s += 2;
      return s;
    };
    return score(a) - score(b);
  });
};

/**
 * Dynamically queries Gemini ModelService.ListModels for models supporting generateContent.
 */
export const discoverAvailableModels = async (client, cacheKey = "default", { forceRefresh = false } = {}) => {
  const cached = modelCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.models;
  }

  const pager = await client.models.list({ config: { pageSize: 100 } });
  const excludedKeywords = ["embedding", "imagen", "veo", "tts", "audio", "aqa", "robotics", "lyria"];
  const discovered = [];

  for await (const m of pager) {
    const rawName = (m?.name || "").replace(/^models\//, "").trim();
    if (!rawName || !rawName.toLowerCase().includes("gemini")) continue;
    if (excludedKeywords.some((kw) => rawName.toLowerCase().includes(kw))) continue;

    const actions = m?.supportedActions || m?.supportedGenerationMethods || [];
    if (Array.isArray(actions) && actions.length > 0 && !actions.includes("generateContent")) {
      continue;
    }

    discovered.push(rawName);
  }

  const ranked = rankDiscoveredModels(discovered);
  if (ranked.length > 0) {
    modelCache.set(cacheKey, {
      models: ranked,
      expiresAt: Date.now() + MODEL_CACHE_TTL_MS
    });
  }

  return ranked;
};

/**
 * Generates content with automatic fallback across:
 * 1) last known working model for this key (instant, zero wasted retries)
 * 2) requested model (unless "auto")
 * 3) discovered / fallback models
 */
const generateContentWithFallback = async (client, primaryModel, contents, config = {}, cacheKey = "default") => {
  const normalizedPrimary = primaryModel && primaryModel !== "auto" ? primaryModel.trim() : null;
  const lastWorking = workingModelCache.get(cacheKey);
  const cachedEntry = modelCache.get(cacheKey);
  let cachedModels = cachedEntry && cachedEntry.expiresAt > Date.now() ? cachedEntry.models : [];

  // If no explicit model & no working model cached yet, discover live models once upfront
  if (!normalizedPrimary && !lastWorking && cachedModels.length === 0) {
    try {
      cachedModels = await discoverAvailableModels(client, cacheKey);
    } catch {
      // Ignore discovery error and fall back to static list
    }
  }

  const initialCandidates = [
    ...(normalizedPrimary ? [normalizedPrimary] : []),
    ...(lastWorking ? [lastWorking] : []),
    ...cachedModels,
    ...FALLBACK_MODELS
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  let lastError;
  const tried = new Set();

  for (const candidate of initialCandidates) {
    tried.add(candidate);
    try {
      const response = await withTimeout(
        client.models.generateContent({
          model: candidate,
          contents,
          config
        })
      );
      workingModelCache.set(cacheKey, candidate);
      return { response, usedModel: candidate };
    } catch (err) {
      lastError = err;
      if (isInvalidKeyError(err) || !isRetryableModelError(err)) {
        throw err;
      }
    }
  }

  // All initial candidates failed with 404/503/quota -> dynamically list available models for this key
  try {
    const liveModels = await discoverAvailableModels(client, cacheKey, { forceRefresh: true });
    for (const candidate of liveModels) {
      if (tried.has(candidate)) continue;
      tried.add(candidate);
      try {
        const response = await withTimeout(
          client.models.generateContent({
            model: candidate,
            contents,
            config
          })
        );
        workingModelCache.set(cacheKey, candidate);
        return { response, usedModel: candidate };
      } catch (err) {
        lastError = err;
        if (isInvalidKeyError(err) || !isRetryableModelError(err)) {
          throw err;
        }
      }
    }
  } catch (listErr) {
    if (isInvalidKeyError(listErr)) throw listErr;
    if (!lastError) lastError = listErr;
  }

  throw lastError || new ApiError(502, "No available Gemini models found for this API key.");
};

/**
 * Resolves the GoogleGenAI client instance and model to use.
 * Prefers user-configured key from UI; falls back to system .env
 */
export const resolveAIClientAndModel = (customConfig = {}) => {
  const rawKey = customConfig.apiKey || process.env.GEMINI_API_KEY;
  const apiKey = (rawKey || "").trim().replace(/^["']|["']$/g, "");
  const model = (customConfig.model || process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new ApiError(
      400,
      "No Gemini API key found. Please enter your Gemini API Key in the UI settings (Google AI Studio) or configure GEMINI_API_KEY in the backend .env file."
    );
  }

  const client = customConfig.apiKey
    ? new GoogleGenAI({ apiKey })
    : defaultAI;

  return { client, model, cacheKey: apiKey.slice(-12) || "default" };
};

/**
 * Generate standard text response from Gemini
 */
export const generateAIResponse = async (prompt, customConfig = {}, options = {}) => {
  try {
    const { client, model, cacheKey } = resolveAIClientAndModel(customConfig);

    const { response } = await generateContentWithFallback(
      client,
      model,
      prompt,
      options.config || {},
      cacheKey
    );

    if (!response || !response.text) {
      throw new ApiError(500, "Gemini LLM did not return any content.");
    }

    return response.text;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("[Gemini Service Error]:", error.message);
    throw new ApiError(
      502,
      `Gemini AI error: ${error.message || "Failed to communicate with LLM"}`
    );
  }
};

/**
 * Generate structured JSON response from Gemini
 */
export const generateJSONResponse = async (prompt, customConfig = {}) => {
  try {
    const { client, model, cacheKey } = resolveAIClientAndModel(customConfig);

    const { response } = await generateContentWithFallback(
      client,
      model,
      prompt,
      { responseMimeType: "application/json" },
      cacheKey
    );

    const rawText = response.text || "{}";
    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      const jsonMatch =
        rawText.match(/```json\s*([\s\S]*?)\s*```/) ||
        rawText.match(/```\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      throw new ApiError(500, "Failed to parse structured JSON output from Gemini response.");
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("[Gemini JSON Error]:", error.message);
    throw new ApiError(
      502,
      `AI parsing error: ${error.message || "Could not generate structured response"}`
    );
  }
};

/**
 * Test an API key by executing a lightweight prompt with automatic model discovery
 */
export const testGeminiApiKey = async (apiKey, model = "auto") => {
  const cleanedKey = (apiKey || "").trim().replace(/^["']|["']$/g, "");
  if (!cleanedKey) {
    throw new ApiError(400, "API key cannot be empty");
  }

  try {
    const testClient = new GoogleGenAI({ apiKey: cleanedKey });
    const cacheKey = cleanedKey.slice(-12);

    const { response, usedModel } = await generateContentWithFallback(
      testClient,
      model || "auto",
      "Reply with the single word: OK",
      {},
      cacheKey
    );

    let availableModels = [];
    try {
      availableModels = await discoverAvailableModels(testClient, cacheKey);
    } catch {
      availableModels = [usedModel];
    }

    if (response && response.text) {
      return {
        success: true,
        message: `API Key verified successfully with Gemini (active model: ${usedModel})!`,
        workingModel: usedModel,
        availableModels
      };
    }
    throw new ApiError(500, "No response from Gemini API");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const msg = error?.message || "";
    if (isInvalidKeyError(error)) {
      throw new ApiError(
        400,
        "Invalid Gemini API key. Please generate a valid key from Google AI Studio (aistudio.google.com/apikey) and paste it without quotes."
      );
    }
    throw new ApiError(400, `API Key Validation Failed: ${msg}`);
  }
};

/**
 * Parse a user's natural-language chat message and decide whether it contains
 * an intent to create a new task.
 */
export const parseTaskFromChat = async (message, existingTasks, customConfig = {}) => {
  const prompt = `
You are TaskFlow AI, an intelligent task management assistant.
Analyze the following user message and determine whether it is a request to CREATE a new task.

User message: "${message}"

Existing tasks (for context – do NOT duplicate any of these):
${JSON.stringify(existingTasks.map((t) => t.title), null, 2)}

Rules:
- If the message is a question, greeting, or status inquiry, return { "isTaskRequest": false }
- If the message clearly asks to create, add, schedule, assign, or set up a task / assignment / work item,
  return a structured task object.
- Infer reasonable defaults: category, priority, estimated hours, tags, due date (default 2 days from now).
- Do NOT create a task that already exists.

Return ONLY valid JSON matching one of these two shapes:

Shape A (not a task request):
{ "isTaskRequest": false }

Shape B (create a task):
{
  "isTaskRequest": true,
  "task": {
    "title": "Short, clear task title",
    "description": "Detailed description with actionable steps",
    "category": "Work",
    "priority": "Medium",
    "dueDate": "YYYY-MM-DD",
    "estimatedHours": 2,
    "tags": ["tag1", "tag2"],
    "assignedRole": "General",
    "taskType": "General"
  }
}

Allowed priority: "Low", "Medium", "High".
Allowed category: "Work", "Personal", "Study", "Other".
Allowed assignedRole: "Reporting Manager", "Admin", "CTO", "Trainer", "Mentor", "Support Mentor", "Placement Team", "Student", "General".
Allowed taskType: "Curriculum", "Student Assignment", "Mock Interview", "Placement Drive", "Mentorship", "Support Session", "General".
`;

  return await generateJSONResponse(prompt, customConfig);
};

/**
 * Checks whether a submission URL is syntactically valid and reachable over HTTP(S).
 */
export const checkUrlReachability = async (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { validSyntax: false, reachable: false, status: null, note: "No URL provided" };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { validSyntax: false, reachable: false, status: null, note: "URL must use http:// or https://" };
    }
  } catch {
    return { validSyntax: false, reachable: false, status: null, note: "Malformed URL syntax" };
  }

  try {
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(2500)
    });
    return {
      validSyntax: true,
      reachable: res.ok,
      status: res.status,
      note: res.ok ? `URL reachable (HTTP ${res.status})` : `URL returned HTTP ${res.status}`
    };
  } catch (err) {
    return {
      validSyntax: true,
      reachable: false,
      status: null,
      note: `Could not reach URL (${err.message})`
    };
  }
};

/**
 * AI-powered submission verification.
 * Checks live URL reachability + submitted URL and notes, provides automated review feedback.
 */
export const verifySubmissionWithAI = async (task, customConfig = {}) => {
  const hasUrl = Boolean(task.submissionUrl && task.submissionUrl.trim());
  const hasFiles = Array.isArray(task.submissionFiles) && task.submissionFiles.length > 0;
  const urlCheck = hasUrl
    ? await checkUrlReachability(task.submissionUrl)
    : { validSyntax: false, reachable: false, status: null, note: hasFiles ? "Files uploaded instead of URL" : "No URL provided" };

  const filesSummary = hasFiles
    ? task.submissionFiles.map((f) => `${f.fileName} (${f.mimeType}, ${Math.round((f.size || 0) / 1024)} KB)`).join(", ")
    : "None";

  const prompt = `
You are an expert code reviewer and project evaluator for a Training & Placement platform.

A student has submitted the following task for review:

Task Title: "${task.title}"
Task Description: "${task.description || "No description provided."}"
Task Type: "${task.taskType || "General"}"
Assigned Role: "${task.assignedRole || "Student"}"

Student's Submission URL: "${task.submissionUrl || "No URL provided"}"
Live URL Reachability Check: ${JSON.stringify(urlCheck)}
Uploaded Submission Files (PDF/DOC/PPT/etc.): "${filesSummary}"
Student's Notes: "${task.submissionNotes || "No notes provided"}"

Your job:
1. CHECK if the student provided either a valid reachable URL OR valid uploaded file(s) (PDF, DOC, DOCX, PPT, PPTX, ZIP, etc.).
2. ANALYZE whether the student's notes and submitted artifacts are relevant to the task description and title.
3. CHECK if the submission appears complete based on the task requirements described.
4. Only flag URL issues if a URL was provided and is malformed/unreachable, OR if NEITHER a URL NOR any uploaded file was provided.

Return ONLY valid JSON matching this structure:
{
  "isUrlValid": true,
  "urlIssues": "None" or "Description of URL/artifact problems",
  "isContentRelevant": true,
  "relevanceNotes": "Explanation of why the content seems relevant or not",
  "completenessScore": 85,
  "overallVerdict": "Approved" or "Needs Revision",
  "autoFeedback": "Detailed feedback message for the student explaining the review result",
  "suggestedActions": ["Action 1 for student", "Action 2 for student"]
}

completenessScore must be 0-100.
If completenessScore >= 70 AND isUrlValid AND isContentRelevant, overallVerdict should be "Approved".
Otherwise, overallVerdict should be "Needs Revision".
Be constructive, specific, and professional in your feedback.
`;

  return await generateJSONResponse(prompt, customConfig);
};
