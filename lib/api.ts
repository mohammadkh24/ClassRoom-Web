
import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
} from "axios";

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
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

axiosInstance.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  (error) => Promise.reject(error)
);

type ApiClient = Omit<
  AxiosInstance,
  "get" | "post" | "put" | "patch" | "delete"
> & {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any, D = any>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<T>;
  put<T = any, D = any>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<T>;
  patch<T = any, D = any>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
};

export const api = axiosInstance as unknown as ApiClient;

export function errorMessage(error: any): string {
  const message =
    error?.response?.data?.message ??
    error?.response?.data?.error?.data?.message;

  return Array.isArray(message)
    ? message[0]
    : message || "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.";
}
