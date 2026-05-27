import api, { tokenStore } from "./client.js";

export async function login({ email, password }) {
  const res = await api.post("/users/login/", { email, password });
  tokenStore.set(res.data);
  return res.data;
}

export async function register({ email, username, password }) {
  return (await api.post("/users/", { email, username, password })).data;
}

export async function fetchMe() {
  // No /me endpoint in the backend spec — derive from local storage instead.
  return null;
}

export function logout() {
  tokenStore.clear();
}
