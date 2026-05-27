import api from "./client.js";

export const listPeople = (params) =>
  api.get("/people/", { params }).then((r) => r.data);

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
    config: { headers: { "Content-Type": undefined } },
  };
};

export const createPerson = (payload) =>
  {
    const { data, config } = toBody(payload);
    return api.post("/people/", data, config).then((r) => r.data);
  };

export const updatePerson = (id, payload) =>
  {
    const { data, config } = toBody(payload);
    return api.patch(`/people/${id}/`, data, config).then((r) => r.data);
  };

export const deletePerson = (id) =>
  api.delete(`/people/${id}/`).then((r) => r.data);

export const getPersonReport = (id, params) =>
  api.get(`/people/${id}/report/`, { params }).then((r) => r.data);
