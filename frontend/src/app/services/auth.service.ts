import { Injectable } from '@angular/core';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private token: string | null = null;
  private currentUser: User | null = null;

  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('token', token);
    this.currentUser = this.decodeToken(token);
  }

  getToken(): string | null {
    return this.token || localStorage.getItem('token');
  }

  removeToken(): void {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | null {
    if (!this.currentUser && this.getToken()) {
      this.currentUser = this.decodeToken(this.getToken()!);
    }
    return this.currentUser;
  }

  private decodeToken(token: string): User | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        id: payload.id,
        username: payload.username,
        email: payload.email,
        role: payload.role,
        first_name: payload.first_name || '',
        last_name: payload.last_name || '',
        is_active: payload.is_active || true,
        created_at: payload.created_at || '',
        updated_at: payload.updated_at || ''
      };
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }
}