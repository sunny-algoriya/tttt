import api from "./client.js";

export const listTransactions = (params) =>
  api.get("/transactions/", { params }).then((r) => r.data);

export const getTransaction = (id) =>
  api.get(`/transactions/${id}/`).then((r) => r.data);

export const createTransaction = (payload) =>
  api.post("/transactions/", payload).then((r) => r.data);

export const updateTransaction = (id, payload) =>
  api.patch(`/transactions/${id}/`, payload).then((r) => r.data);

export const deleteTransaction = (id) =>
  api.delete(`/transactions/${id}/`).then((r) => r.data);

export const getTransactionSplit = (id) =>
  api.get(`/transactions/${id}/split/`).then((r) => r.data);

export const updateTransactionSplit = (id, payload) =>
  api.put(`/transactions/${id}/split/`, payload).then((r) => r.data);

export const getTransactionItems = (id) =>
  api.get(`/transactions/${id}/items/`).then((r) => r.data);

export const updateTransactionItems = (id, payload) =>
  api.put(`/transactions/${id}/items/`, payload).then((r) => r.data);

export const uploadTransactions = (file, accountId) => {
  const form = new FormData();
  form.append("file", file);
  form.append("account", accountId);
  return api
    .post("/transactions/upload/", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};
