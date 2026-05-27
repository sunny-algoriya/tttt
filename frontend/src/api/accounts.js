import api from "./client.js";

export const listAccounts = (params) =>
  api.get("/accounts/", { params }).then((r) => r.data);

// Builds a FormData body when a File is present so the backend can receive
// the upload as multipart. Otherwise sends JSON normally.
const toBody = (payload) => {
  const hasFile = Object.values(payload).some(
    (v) => typeof File !== "undefined" && v instanceof File
  );
  if (!hasFile) return { data: payload, config: undefined };

  const fd = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    if (value === null) {
      fd.append(key, "");
      continue;
    }
    fd.append(key, value);
  }
  return {
    data: fd,
    // Override the JSON default so axios computes the multipart boundary
    // from the FormData itself.
    config: { headers: { "Content-Type": undefined } },
  };
};

export const createAccount = (payload) => {
  const { data, config } = toBody(payload);
  return api.post("/accounts/", data, config).then((r) => r.data);
};

export const updateAccount = (id, payload) => {
  const { data, config } = toBody(payload);
  return api.patch(`/accounts/${id}/`, data, config).then((r) => r.data);
};

export const deleteAccount = (id) =>
  api.delete(`/accounts/${id}/`).then((r) => r.data);

export const getAccountReport = (id, params) =>
  api.get(`/accounts/${id}/report/`, { params }).then((r) => r.data);
