import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// Types for API responses
export interface ApiError {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
}

export interface SignupRequest {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresIn: number;
  username: string;
  fullName: string;
}

export interface User {
  id: number;
  fullName: string;
  username: string;
  email: string;
  password: string; // hashed
  deviceId: string | null;
  createdAt: string;
  updatedAt: string;
}

// Category types
export interface Category {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryRequest {
  name: string;
}

export interface UpdateCategoryRequest {
  name: string;
}

// Expense types
export interface Expense {
  id: number;
  userId: number;
  category: {
    id: number;
    userId: number;
    name: string;
  };
  referenceId: string | null;
  amount: number;
  description: string | null;
  paymentMethod: string | null;
  bankName: string | null;
  expenseDate: string;
  expenseTime: string | null;
  latitude: number | null;
  longitude: number | null;
  locationAddress: string | null;
  createdAt: string;
  updatedAt: string;
  receipt?: {
    id: number;
    filePath: string;
    fileName: string | null;
    fileSize: number | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}

export interface CreateExpenseRequest {
  categoryId: number;
  referenceId?: string;
  amount: number;
  description?: string;
  paymentMethod?: string;
  bankName?: string;
  expenseDate?: string;
  expenseTime?: string;
  latitude?: string;
  longitude?: string;
  locationAddress?: string;
  receiptFilePath?: string;
}

export interface ReceiptUploadResponse {
  message: string;
  data: {
    amount: string;
    recipientName: string;
    bankName: string;
    date: string;
    time: string;
    referenceId: string;
    filePath: string;
  };
}

// Location type
export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

// Budget types
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Budget {
  id: number;
  userId: number;
  category: {
    id: number;
    userId: number;
    name: string;
  };
  amount: number;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  alertThreshold: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBudgetRequest {
  categoryId: number;
  amount: number;
  period: BudgetPeriod;
  startDate?: string;
  endDate?: string;
  alertThreshold?: number;
}

export interface UpdateBudgetRequest {
  categoryId: number;
  amount: number;
  period: BudgetPeriod;
  startDate?: string;
  endDate?: string;
  alertThreshold?: number;
}

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 403) {
      // Token might be expired, clear it
      clearAuthToken();
    }
    return Promise.reject(error);
  }
);

// Cookie utilities
const TOKEN_COOKIE_NAME = 'auth_token';

export const getAuthToken = (): string | null => {
  const name = TOKEN_COOKIE_NAME + '=';
  const decodedCookie = decodeURIComponent(document.cookie);
  const ca = decodedCookie.split(';');

  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') {
      c = c.substring(1);
    }
    if (c.indexOf(name) === 0) {
      return c.substring(name.length, c.length);
    }
  }
  return null;
};

export const setAuthToken = (token: string, expiresIn: number): void => {
  const expires = new Date(Date.now() + expiresIn);
  document.cookie = `${TOKEN_COOKIE_NAME}=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`;
};

export const clearAuthToken = (): void => {
  document.cookie = `${TOKEN_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
};

// Auth API functions
export const authApi = {
  signup: async (data: SignupRequest): Promise<User> => {
    const response = await apiClient.post<User>('/api/auth/signup', data);
    return response.data;
  },

  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/api/auth/login', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    clearAuthToken();
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<User>('/api/users/me');
    return response.data;
  },

  getAllUsers: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/api/users/');
    return response.data;
  },
};

// Helper to get error message from API error
export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<ApiError>(error) && error.response?.data) {
    return error.response.data.detail;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

// Category API functions
export const categoryApi = {
  getAll: async (): Promise<Category[]> => {
    const response = await apiClient.get<Category[]>('/api/categories');
    return response.data;
  },

  getById: async (id: number): Promise<Category> => {
    const response = await apiClient.get<Category>(`/api/categories/${id}`);
    return response.data;
  },

  create: async (data: CreateCategoryRequest): Promise<Category> => {
    const response = await apiClient.post<Category>('/api/categories', data);
    return response.data;
  },

  update: async (id: number, data: UpdateCategoryRequest): Promise<Category> => {
    const response = await apiClient.put<Category>(`/api/categories/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/categories/${id}`);
  },
};

// Expense API functions
export const expenseApi = {
  getAll: async (): Promise<Expense[]> => {
    const response = await apiClient.get<Expense[]>('/api/expenses');
    return response.data;
  },

  getById: async (id: number): Promise<Expense> => {
    const response = await apiClient.get<Expense>(`/api/expenses/${id}`);
    return response.data;
  },

  getByDateRange: async (startDate: string, endDate: string): Promise<Expense[]> => {
    const response = await apiClient.get<Expense[]>('/api/expenses/by-date-range', {
      params: { startDate, endDate },
    });
    return response.data;
  },

  getByCategory: async (categoryId: number): Promise<Expense[]> => {
    const response = await apiClient.get<Expense[]>(`/api/expenses/by-category/${categoryId}`);
    return response.data;
  },

  create: async (data: CreateExpenseRequest): Promise<Expense> => {
    const response = await apiClient.post<Expense>('/api/expenses', data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/expenses/${id}`);
  },
};

// Receipt API functions
export const receiptApi = {
  upload: async (file: File): Promise<ReceiptUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<ReceiptUploadResponse>('/api/receipts/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  view: async (filePath: string): Promise<void> => {
    const response = await apiClient.get('/api/receipts/view', {
      params: { filePath },
      responseType: 'blob',
    });

    // Create an object URL and open in new tab
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    window.open(url, '_blank');
  },
};

// Budget API functions
export const budgetApi = {
  getAll: async (): Promise<Budget[]> => {
    const response = await apiClient.get<Budget[]>('/api/budgets');
    return response.data;
  },

  getById: async (id: number): Promise<Budget> => {
    const response = await apiClient.get<Budget>(`/api/budgets/${id}`);
    return response.data;
  },

  getActive: async (date?: string): Promise<Budget[]> => {
    const response = await apiClient.get<Budget[]>('/api/budgets/active', {
      params: date ? { date } : undefined,
    });
    return response.data;
  },

  getByCategory: async (categoryId: number): Promise<Budget[]> => {
    const response = await apiClient.get<Budget[]>(`/api/budgets/by-category/${categoryId}`);
    return response.data;
  },

  create: async (data: CreateBudgetRequest): Promise<Budget> => {
    const response = await apiClient.post<Budget>('/api/budgets', data);
    return response.data;
  },

  update: async (id: number, data: UpdateBudgetRequest): Promise<Budget> => {
    const response = await apiClient.put<Budget>(`/api/budgets/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/budgets/${id}`);
  },
};

// Location utility functions
export const locationUtils = {
  getCurrentPosition: (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  },

  getAddressFromCoords: async (latitude: number, longitude: number): Promise<string> => {
    try {
      // Using Nominatim (OpenStreetMap) for reverse geocoding
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to get address');
      }

      const data = await response.json();
      return data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    } catch {
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  },

  formatCoordinates: (lat: number, lon: number): string => {
    return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  },
};
