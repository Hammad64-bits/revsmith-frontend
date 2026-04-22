import axios from 'axios';
import type { AxiosRequestConfig } from 'axios/index';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_FAST_URL,
  timeout: 300000, // 5 minutes in milliseconds
  headers: {
    'Accept': 'application/json',
    'Cache-Control': 'no-cache, no-store',
    'Pragma': 'no-cache',
    'x-api-key': process.env.FAST_API_KEY || '',
    'Accept-Encoding': 'gzip, deflate', // Add support for compressed responses
    'Connection': 'keep-alive', // Ensure connection is kept open
  },
});

// Create a separate axios instance for long-running requests with 5-minute timeout
const longRunningApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_SITE_URL,
  timeout: 5 * 60 * 1000, // 5 minutes in milliseconds
  headers: {
    'Accept': 'application/json',
    'Cache-Control': 'no-cache, no-store',
    'Pragma': 'no-cache',
    'x-api-key': process.env.NEXT_API_KEY || '',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
  },
});

const clientApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_SITE_URL,
  timeout: 300000, // 5 minutes in milliseconds

});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // If Content-Type is not explicitly set, default to application/json
    if (config.headers && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {

    
    return response;
  },
  (error) => {
    // Handle different types of errors
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('Response Error:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
      });
      
      // andle specific status codes
      switch (error.response.status) {
        case 401:
          // Handle unauthorized error
          // For example, redirect to login page or refresh token
          break;
        case 403:
          // Handle forbidden error
          break;
        case 404:
          // Handle not found error
          break;
        case 500:
          // Handle server error
          break;
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No Response Error:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('Request Setup Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Add interceptors for the long-running API instance
longRunningApi.interceptors.request.use(
  (config) => {
    if (config.headers && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }
    console.log(`🚀 [LONG-API] Starting long-running request to ${config.url} at ${new Date().toISOString()}`);
    console.log(`🕒 [LONG-API] Timeout set to: ${config.timeout}ms (${(config.timeout || 0) / 1000}s)`);
    return config;
  },
  (error) => {
    console.error('❌ [LONG-API] Request Error:', error);
    return Promise.reject(error);
  }
);

longRunningApi.interceptors.response.use(
  (response) => {
    console.log(`✅ [LONG-API] Long-running request to ${response.config.url} completed successfully`);
    return response;
  },
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error(`⏰ [LONG-API] TIMEOUT after 5 minutes:`);
      console.error(`🔗 [LONG-API] URL: ${error.config?.url}`);
      console.error(`📝 [LONG-API] Error: ${error.message}`);
    } else if (error.response) {
      console.error(`❌ [LONG-API] Response Error:`, {
        url: error.config?.url,
        status: error.response.status,
        data: error.response.data
      });
    } else {
      console.error(`🌐 [LONG-API] Network Error:`, {
        url: error.config?.url,
        message: error.message,
        code: error.code
      });
    }
    return Promise.reject(error);
  }
);

export default api;
export { longRunningApi, clientApi };

