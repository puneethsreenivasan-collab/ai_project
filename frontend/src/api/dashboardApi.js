import axiosClient from "./axiosClient.js";

export const dashboardApi = {
  getStats: () => axiosClient.get("/dashboard/stats"),
  getRecentTasks: () => axiosClient.get("/dashboard/recent"),
  getUpcomingTasks: () => axiosClient.get("/dashboard/upcoming"),
  getOverdueTasks: () => axiosClient.get("/dashboard/overdue")
};

export default dashboardApi;
