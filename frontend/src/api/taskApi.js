import axiosClient from "./axiosClient.js";

export const taskApi = {
  getTasks: (params = {}) => axiosClient.get("/tasks", { params }),
  getTaskById: (id) => axiosClient.get(`/tasks/${id}`),
  createTask: (data) => axiosClient.post("/tasks", data),
  updateTask: (id, data) => axiosClient.put(`/tasks/${id}`, data),
  updateTaskStatus: (id, status) =>
    axiosClient.patch(`/tasks/${id}/status`, { status }),
  submitTask: (id, data) => axiosClient.patch(`/tasks/${id}/submit`, data),
  reviewTask: (id, data) => axiosClient.patch(`/tasks/${id}/review`, data),
  deleteTask: (id) => axiosClient.delete(`/tasks/${id}`),
  seedEnterpriseDemo: () => axiosClient.post("/tasks/seed-demo")
};

export default taskApi;
