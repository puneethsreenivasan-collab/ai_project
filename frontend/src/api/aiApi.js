import axiosClient from "./axiosClient.js";

export const aiApi = {
  generateDescription: (title) =>
    axiosClient.post("/ai/generate-description", { title }),
  prioritizeTasks: () => axiosClient.post("/ai/prioritize"),
  generateDailyPlan: (availableHours, date) =>
    axiosClient.post("/ai/daily-plan", { availableHours, date }),
  summarizeTasks: () => axiosClient.post("/ai/summarize"),
  chatWithAI: (message, history = []) =>
    axiosClient.post("/ai/chat", { message, history }),
  verifySubmission: (taskId) =>
    axiosClient.post("/ai/verify-submission", { taskId }),
  getHistory: (params = {}) => axiosClient.get("/ai/history", { params }),
  deleteHistory: (id) => axiosClient.delete(`/ai/history/${id}`),

  // Dynamic AI Key & Model Configuration
  getConfig: () => axiosClient.get("/ai/config"),
  updateConfig: (data) => axiosClient.put("/ai/config", data),
  testKey: (data) => axiosClient.post("/ai/config/test", data),
  deleteConfig: () => axiosClient.delete("/ai/config"),
  getModels: () => axiosClient.get("/ai/models")
};

export default aiApi;
