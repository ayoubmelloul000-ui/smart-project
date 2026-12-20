import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export function messageErreur(err) {
  const data = err.response?.data;
  if (!data) return 'Serveur injoignable';
  if (data.details) return data.error + ' : ' + data.details.map((d) => d.champ + ' - ' + d.message).join(', ');
  return data.error || 'Erreur';
}

export function formatDate(d) {
  return d ? new Date(d).toLocaleString('fr-FR') : '-';
}

export default api;
