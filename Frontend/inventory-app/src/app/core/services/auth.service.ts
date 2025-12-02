import { Injectable, signal } from '@angular/core';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Signals track the login state for instant reactivity across components
  isAuthenticated = signal(false);
  currentUsername = signal('');
  private tokenKey = 'inventory_access_token';
  private usernameKey = 'inventory_username'; // Key for storing username

  constructor(private apiService: ApiService) {
    this.checkInitialAuth();
  }

  /**
   * Checks local storage on application startup to restore session.
   */
  private checkInitialAuth(): void {
    const token = localStorage.getItem(this.tokenKey);
    const username = localStorage.getItem(this.usernameKey);
    
    if (token && username) {
      this.isAuthenticated.set(true);
      this.currentUsername.set(username);
    }
  }

  /**
   * Retrieves the stored JWT for use in protected API requests.
   */
  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  /**
   * Sends login request to the Flask API and stores the token on success.
   * @param credentials - {username, password}
   */
  async login(credentials: any): Promise<void> {
    // The ApiService handles the actual HTTP call to /api/auth/login
    // We expect the response to contain access_token and username
    const data = await this.apiService.login(credentials); 
    
    // Store token and user info
    localStorage.setItem(this.tokenKey, data.access_token);
    localStorage.setItem(this.usernameKey, data.username);
    
    // Update reactive state
    this.isAuthenticated.set(true);
    this.currentUsername.set(data.username);
  }
  
  /**
   * Sends registration request to the Flask API.
   * @param credentials - {username, password}
   */
  async register(credentials: any): Promise<void> {
    // The ApiService handles the actual HTTP call to /api/auth/register
    await this.apiService.register(credentials);
  }

  /**
   * Clears the user session and token.
   */
  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.usernameKey);
    
    // Reset reactive state
    this.isAuthenticated.set(false);
    this.currentUsername.set('');
  }
}