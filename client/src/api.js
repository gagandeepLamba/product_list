import axios from 'axios';


const API_BASE_URL = 'http://localhost:5001';


const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = token;
  }
  return config;
});


export const login = async (username, password) => {
  const response = await apiClient.post('/login', { username, password });
  return response.data;
};


export const fetchProducts = async (page = 1, limit = 10, category = 'all') => {
  const params = { page, limit };
  if (category && category !== 'all') {
    params.category = category;
  }
  const response = await apiClient.get('/products', { params });
  return response.data;
};


export const fetchCategories = async () => {
  const response = await apiClient.get('/categories');
  return response.data;
};


export const createProduct = async (productData) => {
  const response = await apiClient.post('/products', productData);
  return response.data;
};

export default apiClient;