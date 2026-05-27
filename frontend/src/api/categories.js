import api from "./client.js";

export const listCategories = (params) =>
  api.get("/categories/", { params }).then((r) => r.data);

export const createCategory = (payload) =>
  api.post("/categories/", payload).then((r) => r.data);

export const updateCategory = (id, payload) =>
  api.patch(`/categories/${id}/`, payload).then((r) => r.data);

export const deleteCategory = (id) =>
  api.delete(`/categories/${id}/`).then((r) => r.data);

export const getCategoryReport = (id, params) =>
  api.get(`/categories/${id}/report/`, { params }).then((r) => r.data);

export const listSubcategories = (params) =>
  api.get("/subcategories/", { params }).then((r) => r.data);

export const createSubcategory = (payload) =>
  api.post("/subcategories/", payload).then((r) => r.data);

export const updateSubcategory = (id, payload) =>
  api.patch(`/subcategories/${id}/`, payload).then((r) => r.data);

export const deleteSubcategory = (id) =>
  api.delete(`/subcategories/${id}/`).then((r) => r.data);
