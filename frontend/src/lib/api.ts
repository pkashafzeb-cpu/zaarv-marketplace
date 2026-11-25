import axios from 'axios';

// Create a central Axios instance pointing to our backend
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://zaarv-marketplace.onrender.com/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  // Render free tier can take up to 30s on cold start — give it a chance
  timeout: 30000,
});

// Request Interceptor: Attach JWT Token if it exists
api.interceptors.request.use(
  (config) => {
    // Only run on the client side
    if (typeof window !== 'undefined') {
      try {
        // Read directly from local storage item since useAuthStore might cause circular deps if not careful
        const authStorage = localStorage.getItem('auth-storage');
        if (authStorage) {
          const { state } = JSON.parse(authStorage);
          if (state?.token) {
            config.headers.Authorization = `Bearer ${state.token}`;
          }
        }
      } catch (e) {
        console.error('Failed to parse auth token', e);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle global errors (like 401 Unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      if (typeof window !== 'undefined') {
        // Clear dead / invalid token immediately so client state is not out-of-sync
        try {
          localStorage.removeItem('auth-storage');
        } catch (e) {}

        const currentPath = window.location.pathname;
        const isAuthPage = currentPath === '/login' || currentPath === '/register';

        // If an authenticated request was rejected with 401 on any non-auth page,
        // redirect user cleanly to /login with their return destination
        if (!isAuthPage && error.config?.headers?.Authorization) {
          const fullPath = window.location.pathname + window.location.search;
          window.location.href = `/login?redirect=${encodeURIComponent(fullPath)}&expired=1`;
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
