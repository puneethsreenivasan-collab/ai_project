import axiosClient from "./axiosClient.js";

export const notificationApi = {
  getNotifications: (params = {}) =>
    axiosClient.get("/notifications", { params }),
  markAsRead: (id) => axiosClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => axiosClient.patch("/notifications/read-all"),
  deleteNotification: (id) => axiosClient.delete(`/notifications/${id}`)
};

export default notificationApi;
