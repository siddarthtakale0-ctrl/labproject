import axios from 'axios';

// Create axios instance with base URL
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cgpa_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('cgpa_token');
      localStorage.removeItem('cgpa_user');
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/me'),
};

// Semester API
export const semesterAPI = {
  getAll: () => api.get('/semesters'),
  getById: (id) => api.get(`/semester/${id}`),
  create: (data) => api.post('/semester', data),
  update: (id, data) => api.put(`/semester/${id}`, data),
  delete: (id) => api.delete(`/semester/${id}`),
  getAnalytics: () => api.get('/semesters/analytics/summary'),
};

// Export API
export const exportAPI = {
  downloadPDF: () => api.get('/export/pdf', { responseType: 'blob' }),
  downloadCSV: () => api.get('/export/csv', { responseType: 'blob' }),
};

export default api;
