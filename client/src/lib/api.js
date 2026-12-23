import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

// Uploaded files are served by the API, not by the Vite client.
export const assetUrl = url => (url?.startsWith('/uploads/') ? `${API_ORIGIN}${url}` : url);

const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers['x-auth-token'] = token;
  return config;
});
export const errorMessage = (error, fallback) => error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || fallback;
export default api;
