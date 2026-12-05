import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';
const api = axios.create({ baseURL });

// Attach auth token to every request
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('gp_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Handle 401 globally
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      const url = err.config?.url || '';
      const isCredentialCheck = url.includes('/auth/login') || url.includes('/student/change-password');
      if (!isCredentialCheck) {
        const returnToken = localStorage.getItem('admin_return_token');
        if (returnToken) {
          localStorage.setItem('gp_token', returnToken);
          localStorage.removeItem('admin_return_token');
          localStorage.removeItem('admin_impersonate_data');
          window.location.href = '/admin';
        } else {
          localStorage.removeItem('gp_token');
          localStorage.removeItem('gp_user');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
