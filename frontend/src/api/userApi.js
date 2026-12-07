import axiosClient from "./axiosClient.js";

export const userApi = {
  getProfile: () => axiosClient.get("/users/profile"),
  updateProfile: (data) => axiosClient.put("/users/profile", data),
  changePassword: (data) => axiosClient.patch("/users/password", data),
  deleteAccount: () => axiosClient.delete("/users/account")
};

export default userApi;
