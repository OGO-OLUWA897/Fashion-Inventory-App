// src/app/features/product-detail/product-detail.component.ts
import { Component, input, output, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Product, Notification } from '../../core/models/product.model';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  template: `
    <h2 class="text-3xl font-semibold mb-6 text-gray-800">Edit Product: {{ product_id() }}</h2>
    
    @if (isLoading()) {
      <div class="text-center p-8 text-indigo-600 font-medium">Loading product details...</div>
    } @else if (currentProduct()) {
      <div class="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-lg">
        <form (ngSubmit)="updateProduct()">
          <div class="space-y-4">
            
            <p class="text-sm text-gray-500">Current Price: {{ currentProduct()!.price | currency:'USD':'symbol':'1.2-2' }}</p>
            
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Product Name</label>
              <input type="text" [(ngModel)]="updateModel.name" name="name" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">New Price ($)</label>
              <input type="number" [(ngModel)]="updateModel.price" name="price" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Inventory Status</label>
              <select [(ngModel)]="updateModel.inventory_status" name="status" required
                      class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white">
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Newly Added - Status Pending">Pending</option>
              </select>
            </div>

            <div class="flex justify-between pt-4">
              <button type="button" (click)="back.emit()" 
                      class="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors">
                Cancel
              </button>
              <button type="submit" 
                      class="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-md">
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    } @else {
      <div class="text-center p-8 text-red-600 font-medium">Product not found.</div>
    }
  `,
})
export class ProductDetailComponent implements OnInit {
  product_id = input.required<string>(); 
  back = output<void>(); 
  notify = output<Notification>(); 

  isLoading = signal(true);
  currentProduct = signal<Product | null>(null);
  updateModel: Partial<Product> = {}; 

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.fetchProductDetails();
  }

  async fetchProductDetails(): Promise<void> {
    this.isLoading.set(true);
    const id = this.product_id();

    try {
      const data = await this.apiService.getProductById(id);
      this.currentProduct.set(data);
      // Initialize the form model for patching
      this.updateModel = {
        name: data.name,
        price: data.price,
        inventory_status: data.inventory_status
      };
    } catch (e) {
      this.notify.emit({ message: `Failed to load product details for ${id}.`, type: 'error' });
    } finally {
      this.isLoading.set(false);
    }
  }

  async updateProduct(): Promise<void> {
    const id = this.product_id();
    const patchData: Partial<Product> = {
      name: this.updateModel.name,
      price: this.updateModel.price,
      inventory_status: this.updateModel.inventory_status
    };
    
    try {
      await this.apiService.updateProduct(id, patchData);
      this.notify.emit({ message: `Product ${id} updated successfully.`, type: 'success' });
    } catch (e: any) {
      this.notify.emit({ message: `Update failed. Error: ${e.message}`, type: 'error' });
    }
  }
}