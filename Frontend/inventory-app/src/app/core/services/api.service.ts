import { Injectable } from '@angular/core';
import { Product, CategorySummary } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://127.0.0.1:5000/api';

  constructor() { } // No dependency on AuthService here to avoid circular dependency

  private async makeRequest<T>(method: string, path: string, body?: any): Promise<T> {
    const url = `${this.apiUrl}${path}`;
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    
    // AUTH FIX 1: Attach JWT to protected methods (POST, PATCH, DELETE)
    const isProtected = ['POST', 'PATCH', 'DELETE'].includes(method);
    const token = localStorage.getItem('inventory_access_token');

    if (token && isProtected) {
        // Only attach the token if the endpoint is protected
        headers['Authorization'] = `Bearer ${token}`; 
    }
    
    const config: RequestInit = {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    };

    let response: Response;
    let attempt = 0;
    const maxRetries = 3;

    while (attempt < maxRetries) {
      response = await fetch(url, config);
      if (response.status !== 429) {
        break;
      }
      attempt++;
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    if (response!.status === 204) {
      return {} as T; 
    }

    // AUTH FIX 2: Check for 401 Unauthorized response
    if (response!.status === 401) {
        throw new Error('Authentication failed or token expired.');
    }

    const result = await response!.json();

    if (!response!.ok) {
      throw new Error(result.error || `API Error: ${response!.status} ${response!.statusText}`);
    }
    return result as T;
  }

  // --- NEW AUTH ENDPOINTS ---

  /**
   * Calls /api/auth/login to retrieve JWT.
   */
  async login(credentials: any): Promise<any> {
    // Note: Do NOT attach token here. Response should contain the token.
    return this.makeRequest('POST', '/auth/login', credentials);
  }

  /**
   * Calls /api/auth/register to create a new user.
   */
  async register(credentials: any): Promise<any> {
    // Note: Do NOT attach token here.
    return this.makeRequest('POST', '/auth/register', credentials);
  }

  // --- CRUD & LIST ENDPOINTS ---
  
  // Note: All functions below now rely on the 'AUTH FIX 1' inside makeRequest() 
  // to attach the token for POST, PATCH, and DELETE methods.

  getAllProducts(): Promise<Product[]> {
    return this.makeRequest<Product[]>('GET', '/products');
  }
  
  getProductById(productId: string): Promise<Product> {
    return this.makeRequest<Product>('GET', `/products/${productId}`);
  }

  createProduct(product: Partial<Product>): Promise<Product> {
    // Token is attached in makeRequest() due to POST method
    return this.makeRequest<Product>('POST', '/products', product); 
  }

  updateProduct(productId: string, updates: Partial<Product>): Promise<Product> {
    // Token is attached in makeRequest() due to PATCH method
    return this.makeRequest<Product>('PATCH', `/products/${productId}`, updates);
  }

  deleteProduct(productId: string): Promise<any> {
    // Token is attached in makeRequest() due to DELETE method
    return this.makeRequest<any>('DELETE', `/products/${productId}`);
  }

  // --- REPORTING/ADVANCED ENDPOINTS ---
  
  getBestsellers(): Promise<Product[]> {
    return this.makeRequest<Product[]>('GET', '/products/bestsellers');
  }

  getCategorySummary(): Promise<CategorySummary[]> {
    return this.makeRequest<CategorySummary[]>('GET', '/products/summary/category');
  }

  filterProducts(searchTerm: string, statusFilter: string): Promise<Product[]> {
    const query: { [key: string]: string } = {};
    
    if (searchTerm) {
        query['search'] = searchTerm;
    }
    if (statusFilter) {
        query['inventory_status'] = statusFilter;
    }
    
    const params = new URLSearchParams(query).toString();
    return this.makeRequest<Product[]>('GET', `/products/filter?${params}`);
  }
}