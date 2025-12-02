import { Component, input, output, signal, effect, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, Notification } from '../../core/models/product.model';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  template: `
    <h2 class="text-3xl font-semibold mb-6 text-gray-800">Inventory Product List</h2>
            
    <div class="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-6 p-4 bg-white rounded-xl shadow-md">
      <input type="text" 
             [ngModel]="searchTerm()" 
             (ngModelChange)="updateSearchTerm($event)" 
             placeholder="Search entire database by Name or SKU..."
             class="w-full sm:w-1/2 p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
      
      <select [ngModel]="statusFilter()" 
              (ngModelChange)="updateStatusFilter($event)"
              class="w-full sm:w-1/4 p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white">
        <option value="">Filter by Status (All)</option>
        <option value="In Stock">In Stock</option>
        <option value="Low Stock">Low Stock</option>
        <option value="Out of Stock">Out of Stock</option>
        <option value="Newly Added - Status Pending">Pending</option>
      </select>
    </div>
    
    @if (serverLoading()) {
      <div class="text-center p-8 text-indigo-600 font-medium">Searching database...</div>
    } @else {
      @if (serverProducts().length > 0) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          @for (product of serverProducts(); track product.product_id) {
            <div class="bg-white rounded-xl shadow-lg overflow-hidden border-t-4"
                 [ngClass]="{'border-green-500': product.inventory_status === 'In Stock', 
                             'border-yellow-500': product.inventory_status === 'Low Stock', 
                             'border-red-500': product.inventory_status === 'Out of Stock',
                             'border-gray-500': product.inventory_status === 'Newly Added - Status Pending'}">
              <div class="p-5">
                <h3 class="text-xl font-bold text-gray-900 mb-1">{{ product.name }}</h3>
                <p class="text-sm text-gray-500 mb-4">SKU: {{ product.product_id }}</p>
                
                <div class="space-y-1 text-sm">
                  <p><strong>Category:</strong> {{ product.category }}</p>
                  <p><strong>Location:</strong> {{ product.location }}</p>
                  <p><strong>Price:</strong> \${{ product.price | number:'1.2-2' }}</p>
                  <p><strong>Sales Volume:</strong> {{ product.sales_volume | number }}</p>
                  <p><strong>Status:</strong> <span class="font-semibold">{{ product.inventory_status }}</span></p>
                </div>

                <div class="mt-4 flex space-x-3">
                  <button (click)="view.emit(product.product_id)"
                          class="flex-1 bg-indigo-500 text-white py-2 rounded-lg text-sm hover:bg-indigo-600 transition-colors shadow-md">
                    View/Edit
                  </button>
                  <button (click)="deleteProduct(product.product_id)"
                          class="bg-red-500 text-white w-10 h-10 rounded-lg text-sm hover:bg-red-600 transition-colors shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="text-center p-8 bg-white rounded-xl shadow-lg">
          <p class="text-gray-500">No products found matching the current search criteria.</p>
        </div>
      }
    }
  `,
})
export class ProductListComponent implements OnInit {
  products = input.required<Product[]>();
  isLoading = input.required<boolean>();

  view = output<string>();
  delete = output<string>();
  notify = output<Notification>();
  
  // FIX 1: Writable Signals for inputs and server data
  searchTerm = signal<string>('');
  statusFilter = signal<string>('');
  
  serverProducts = signal<Product[]>([]); // New signal to hold server-filtered results
  serverLoading = signal(false); // New signal for server loading state

  debounceTimer: any; // Timer handle for throttling API calls

  constructor(private apiService: ApiService) { 
    // FIX 2: Effect runs whenever searchTerm or statusFilter changes
    effect(() => {
        // Read the signals to subscribe to their changes
        const term = this.searchTerm();
        const status = this.statusFilter();
        
        // Debounce search term to prevent flooding the server
        const debounceMs = 300;
        clearTimeout(this.debounceTimer);

        this.debounceTimer = setTimeout(() => {
            this.fetchFilteredProducts(term, status);
        }, debounceMs);
    });
  }
  
  ngOnInit(): void {
    // Initial fetch based on initial state
    this.fetchFilteredProducts(this.searchTerm(), this.statusFilter());
  }

  async fetchFilteredProducts(term: string, status: string): Promise<void> {
      this.serverLoading.set(true);
      try {
          // FIX 3: Call the server-side filter endpoint
          const data = await this.apiService.filterProducts(term, status);
          this.serverProducts.set(data);
      } catch (e: any) {
          this.notify.emit({ message: `Server Search Error: ${e.message}`, type: 'error' });
          this.serverProducts.set([]); // Clear list on error
      } finally {
          this.serverLoading.set(false);
      }
  }

  // FIX 4: Handlers use .set() on signals and trigger the effect
  updateSearchTerm(value: string): void {
      this.searchTerm.set(value);
  }
  
  updateStatusFilter(value: string): void {
      this.statusFilter.set(value);
      this.notify.emit({ message: `Searching by status: ${this.statusFilter() || 'All'}`, type: 'info' });
  }

  async deleteProduct(productId: string): Promise<void> {
    const name = this.products().find(p => p.product_id === productId)?.name || 'Product';
    if (!confirm(`Are you sure you want to permanently delete "${name}" (${productId})? This cannot be undone.`)) {
      return;
    }
    
    try {
      await this.apiService.deleteProduct(productId);
      this.notify.emit({ message: `${name} deleted successfully.`, type: 'success' });
      // After deleting, trigger a server refresh based on current filters
      this.fetchFilteredProducts(this.searchTerm(), this.statusFilter());
      this.delete.emit(productId); // Inform parent to update overall list too
    } catch (e: any) {
      this.notify.emit({ message: `Deletion failed. Error: ${e.message}`, type: 'error' });
    }
  }
}