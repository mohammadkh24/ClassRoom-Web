
import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the authenticated user's token only when no custom token exists.
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const hasAuthorization =
      config.headers?.has("Authorization") ??
      Boolean(config.headers?.Authorization);

    if (!hasAuthorization) {
      const token = localStorage.getItem("classroom_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  }

  return config;
});

// Unwrap the API response.
api.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  (error) => Promise.reject(error)
);

// Extract a readable error message.
export function errorMessage(error: any): string {
  const message =
    error?.response?.data?.message ??
    error?.response?.data?.error?.data?.message;

  return Array.isArray(message)
    ? message[0]
    : message || "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.";
}
