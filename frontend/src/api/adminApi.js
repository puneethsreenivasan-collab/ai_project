import axiosClient from "./axiosClient.js";

export const adminApi = {
  getAssignableUsers: () => axiosClient.get("/admin/assignable-users"),
  getStats: () => axiosClient.get("/admin/stats"),
  getUsers: (params = {}) => axiosClient.get("/admin/users", { params }),
  updateUserRole: (id, data) => axiosClient.put(`/admin/users/${id}/role`, data),
  toggleUserStatus: (id) => axiosClient.put(`/admin/users/${id}/status`),
  deleteUser: (id) => axiosClient.delete(`/admin/users/${id}`),
  getAllTasks: (params = {}) => axiosClient.get("/admin/tasks", { params })
};

export default adminApi;
