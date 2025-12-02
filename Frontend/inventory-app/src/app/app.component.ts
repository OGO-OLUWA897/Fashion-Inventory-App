import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './core/services/api.service';
import { Product, Notification } from './core/models/product.model';
import { AuthService } from './core/services/auth.service'; // NEW: Import AuthService

// Import all feature components
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProductListComponent } from './features/product-list/product-list.component';
import { ProductDetailComponent } from './features/product-detail/product-detail.components';
import { CreateProductComponent } from './features/create-product/create-product.component';
import { LoginViewComponent } from './features/login-view/login-view.component'; // NEW: Import LoginView

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    DashboardComponent, 
    ProductListComponent, 
    ProductDetailComponent,
    CreateProductComponent,
    LoginViewComponent
  ],
  template: `
    <div class="min-h-screen bg-gray-50 flex flex-col">
      <header class="bg-indigo-600 shadow-lg p-4 text-white">
        <div class="container mx-auto flex justify-between items-center">
          <div class="flex items-center space-x-6">
            <h1 class="text-3xl font-bold tracking-tight text-shadow-sm">
              Fashion Inventory Tracker
            </h1>
            <nav class="flex space-x-4" *ngIf="authService.isAuthenticated()">
              <button (click)="setView('dashboard')" class="px-3 py-2 rounded-lg transition-colors font-medium" 
                [class.bg-indigo-700]="currentView() === 'dashboard'"
                [class.hover:bg-indigo-500]="currentView() !== 'dashboard'">
                Dashboard
              </button>
              <button (click)="setView('list')" class="px-3 py-2 rounded-lg transition-colors font-medium"
                [class.bg-indigo-700]="currentView() === 'list'"
                [class.hover:bg-indigo-500]="currentView() !== 'list'">
                Product List
              </button>
              <button (click)="setView('create')" class="px-3 py-2 rounded-lg transition-colors font-medium"
                [class.bg-indigo-700]="currentView() === 'create'"
                [class.hover:bg-indigo-500]="currentView() !== 'create'">
                Add Product
              </button>
            </nav>
          </div>
          
          <div class="flex items-center space-x-3">
              @if (authService.isAuthenticated()) {
                  <span class="text-sm font-medium">Hello, {{ authService.currentUsername() }}</span>
                  <button (click)="logout()" class="px-3 py-1 bg-red-500 rounded-lg text-sm hover:bg-red-600">Logout</button>
              } @else {
                  <button (click)="setView('login')" class="px-3 py-1 bg-green-500 rounded-lg text-sm hover:bg-green-600">Login/Register</button>
              }
          </div>

        </div>
      </header>
      
      <main class="container mx-auto p-4 flex-grow">
        
        @if (notification()) {
          <div [ngClass]="getNotificationClasses(notification()!.type)" 
               class="p-4 rounded-lg mb-6 shadow-md transition-opacity duration-300">
            <p class="font-semibold">{{ notification()!.message }}</p>
          </div>
        }

        @switch (currentView()) {
          @case ('login') {
            <app-login-view (loginSuccess)="handleLoginSuccess()"></app-login-view>
          }
          @default {
            @if (authService.isAuthenticated()) {
              @switch (currentView()) {
                @case ('dashboard') {
                  <app-dashboard></app-dashboard>
                }
                @case ('list') {
                  <app-product-list 
                    [products]="products()"
                    [isLoading]="isLoading()"
                    (view)="viewProduct($event)"
                    (delete)="handleDelete($event)"
                    (notify)="showNotification($event.message, $event.type)">
                  </app-product-list>
                }
                @case ('detail') {
                  <app-product-detail
                    [product_id]="currentProductId()"
                    (back)="setView('list')"
                    (notify)="handleUpdateComplete($event)">
                  </app-product-detail>
                }
                @case ('create') {
                  <app-create-product
                    (back)="setView('list')"
                    (notify)="handleCreateComplete($event)">
                  </app-create-product>
                }
              }
            } @else {
              <div class="text-center p-10 bg-red-100 rounded-xl shadow-lg border border-red-400">
                  <p class="text-lg font-semibold text-red-700">Access Denied.</p>
                  <p class="text-gray-600 mt-2">Please login to access the inventory management dashboard.</p>
                  <button (click)="setView('login')" class="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Go to Login</button>
              </div>
            }
          }
        }
      </main>
      
      <footer class="bg-gray-800 text-white p-4 text-center text-sm mt-8">
        COM661 CW2 - Angular Front-End Application
      </footer>
    </div>
  `,
})
export class App implements OnInit {
  // FIX: Removed: private apiService = new ApiService();
  
  // Application State Signals
  products = signal<Product[]>([]);
  currentView = signal<'dashboard' | 'list' | 'create' | 'detail' | 'login'>('login'); 
  isLoading = signal(false);
  notification = signal<Notification | null>(null);
  currentProductId = signal<string>(''); 

  // FIX: Constructor now correctly declares and initializes apiService via injection
  constructor(private apiService: ApiService, public authService: AuthService) { }

  ngOnInit(): void {
    // Check initial auth status and navigate accordingly
    if (this.authService.isAuthenticated()) {
        this.currentView.set('dashboard');
        this.fetchProducts(); 
    } else {
        this.currentView.set('login');
    }
  }

  async fetchProducts(): Promise<void> {
    this.isLoading.set(true);
    try {
      // Use the injected this.apiService
      const data = await this.apiService.getAllProducts(); 
      this.products.set(data);
    } catch (e: any) {
      this.showNotification(`Error loading products: ${e.message}`, 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // --- Auth Functions ---
  
  handleLoginSuccess(): void {
      this.currentView.set('dashboard'); // Redirect to dashboard after login
      this.fetchProducts(); // Load initial data
  }

  logout(): void {
      this.authService.logout();
      this.setView('login');
      this.showNotification('You have been logged out.', 'info');
  }

  // --- View and Navigation ---

  setView(view: 'dashboard' | 'list' | 'create' | 'detail' | 'login'): void {
    if (view === 'list' || view === 'dashboard') {
        this.fetchProducts();
    }
    this.currentView.set(view);
  }
  
  viewProduct(productId: string): void {
    this.currentProductId.set(productId);
    this.setView('detail');
  }

  // --- Notification Management ---
  
  getNotificationClasses(type: Notification['type']): string {
    switch (type) {
      case 'success': return 'bg-green-100 border-l-4 border-green-500 text-green-700';
      case 'error': return 'bg-red-100 border-l-4 border-red-500 text-red-700';
      default: return 'bg-blue-100 border-l-4 border-blue-500 text-blue-700';
    }
  }

  showNotification(message: string, type: Notification['type'] = 'info'): void {
    this.notification.set({ message, type });
    setTimeout(() => this.notification.set(null), 5000);
  }

  // --- Handlers for Child Component Events ---
  
  handleDelete(productId: string): void {
    this.products.update(prods => prods.filter(p => p.product_id !== productId));
  }
  
  handleUpdateComplete(event: Notification): void {
    this.showNotification(event.message, event.type);
    this.setView('list'); 
  }
  
  handleCreateComplete(event: Notification): void {
    this.showNotification(event.message, event.type);
    
    if (event.newProductId) {
        this.viewProduct(event.newProductId); 
    } else {
        this.setView('list'); 
    }
  }
}