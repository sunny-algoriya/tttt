import api from "./client.js";

export const getDashboard = (params) =>
  api.get("/dashboard/", { params }).then((r) => r.data);
