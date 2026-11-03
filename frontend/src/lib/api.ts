import axios from 'axios';

// Create a central Axios instance pointing to our backend
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://zaarv-marketplace.onrender.com/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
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
    if (status === 401 || status === 403) {
      if (typeof window !== 'undefined') {
        const publicPages = ['/', '/login', '/register', '/search', '/info'];
        const isProductDetail = window.location.pathname.startsWith('/product/');
        const isPublicPage = publicPages.includes(window.location.pathname) || isProductDetail;

        // Only redirect to /login on 401 if the user is on a protected route
        if (status === 401 && !isPublicPage) {
          localStorage.removeItem('auth-storage');
          window.location.href = '/login';
        }
        // For 403, don't redirect — let the calling page handle it silently
      }
    }
    return Promise.reject(error);
  }
);

export default api;
