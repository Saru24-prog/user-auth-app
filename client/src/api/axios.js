import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

// Attach the token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says 401 (session ended / timed out), log out in the UI
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/logout')) {
      window.dispatchEvent(new CustomEvent('auth:logout', { detail: err.response.data?.message }));
    }
    return Promise.reject(err);
  }
);

export default api;