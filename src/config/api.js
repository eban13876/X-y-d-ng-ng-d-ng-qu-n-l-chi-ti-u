import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Auto-detect backend URL based on platform
const getApiBaseUrl = () => {
  // For Android emulator, use 10.0.2.2 to access host machine
  if (Platform.OS === 'android' && __DEV__) {
    // Try to use your actual IP first (change this to your machine's IP)
    // To find your IP: Windows: ipconfig | Mac/Linux: ifconfig
    return 'http://192.168.100.84:5000/api'; // Change to your IP
  }
  
  // For iOS simulator, localhost works
  if (Platform.OS === 'ios' && __DEV__) {
    return 'http://localhost:5000/api';
  }
  
  // For production or physical devices, use actual server IP
  return 'http://192.168.100.84:5000/api'; // Change to your server IP
};

const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      SecureStore.deleteItemAsync('token');
      // Redirect to login screen
    }
    return Promise.reject(error);
  }
);

export default api;
