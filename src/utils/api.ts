import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Create Axios Instance
const api = axios.create({
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Dynamically resolve server IP and inject JWT token
api.interceptors.request.use(
  async (config) => {
    // 1. Get backend base URL (saved by user, default to localhost for web/emulators)
    let baseUrl = await AsyncStorage.getItem("apiUrl");
    if (!baseUrl) {
      baseUrl = "http://localhost:8080"; // default backend URL
    }
    
    // Ensure clean URL formatting (remove trailing slash)
    if (baseUrl.endsWith("/")) {
      baseUrl = baseUrl.slice(0, -1);
    }
    
    config.baseURL = baseUrl;

    // 2. Add JWT auth header
    const token = await AsyncStorage.getItem("userToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Helper to set new API URL in storage
export const setApiUrl = async (url: string) => {
  let formattedUrl = url.trim();
  if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
    formattedUrl = `http://${formattedUrl}`;
  }
  await AsyncStorage.setItem("apiUrl", formattedUrl);
  return formattedUrl;
};

// Helper to get active API URL
export const getApiUrl = async () => {
  const url = await AsyncStorage.getItem("apiUrl");
  return url || "http://localhost:8080";
};

export default api;
