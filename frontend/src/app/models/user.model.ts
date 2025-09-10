export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'staff';
  first_name: string;
  last_name: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role?: 'admin' | 'staff';
}

export interface AuthResponse {
  token: string;
  user: User;
  message: string;
}
