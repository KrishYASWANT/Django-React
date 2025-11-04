// src/api.js
import axios from "axios";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "./constants";

const BASE_URL = "http://127.0.0.1:8000";

// main instance (has interceptors)
const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

// auth client WITHOUT interceptors (used only for token refresh)
const authClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

// helpers
const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN);
const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN);
const setAccessToken = (token) => localStorage.setItem(ACCESS_TOKEN, token);
const clearTokens = () => {
  localStorage.removeItem(ACCESS_TOKEN);
  localStorage.removeItem(REFRESH_TOKEN);
};

// attach access token to requests
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// refresh queue
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // if no originalRequest or already retried -> reject
    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    // only handle 401 responses (you can also check error.response.data.code)
    if (error.response && error.response.status === 401) {
      originalRequest._retry = true;

      if (isRefreshing) {
        // queue the request until refresh finishes
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      isRefreshing = true;
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearTokens();
        isRefreshing = false;
        // Optionally: throw a specific error so app can redirect
        return Promise.reject(error);
      }

      try {
        // Use authClient (no interceptors) so we don't re-enter this interceptor
        const resp = await authClient.post("/api/token/refresh/", { refresh: refreshToken });
        if (resp.status === 200 && resp.data?.access) {
          const newToken = resp.data.access;
          setAccessToken(newToken);
          api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
          processQueue(null, newToken);
          isRefreshing = false;

          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        } else {
          throw new Error("Refresh failed");
        }
      } catch (err) {
        processQueue(err, null);
        clearTokens();
        isRefreshing = false;
        // Let the app handle redirect / login UI by rejecting the promise
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
export { authClient, clearTokens, getAccessToken, getRefreshToken, setAccessToken };
