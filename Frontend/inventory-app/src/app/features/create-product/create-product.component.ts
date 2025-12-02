import { Component, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Product, Notification } from '../../core/models/product.model';

@Component({
  selector: 'app-create-product',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="text-3xl font-semibold mb-6 text-gray-800">Create New Product</h2>
    <div class="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-lg">
        <form (ngSubmit)="createProduct()">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">SKU (Product ID)</label>
              <input type="text" [(ngModel)]="newProduct.product_id" name="new_sku" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Name</label>
              <input type="text" [(ngModel)]="newProduct.name" name="new_name" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Category</label>
              <select [(ngModel)]="newProduct.category" name="new_category" required
                      class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white">
                <option value="" disabled selected>Select Category</option>
                <option value="Clothing">Clothing</option>
                <option value="Footwear">Footwear</option>
                <option value="Accessories">Accessories</option>
                <option value="Jewelry">Jewelry</option>
              </select>
            </div>
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Location</label>
              <input type="text" [(ngModel)]="newProduct.location" name="new_location" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Price ($)</label>
              <input type="number" [(ngModel)]="newProduct.price" name="new_price" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
            <div class="flex flex-col">
              <label class="mb-1 text-sm font-medium text-gray-700">Sales Volume</label>
              <input type="number" [(ngModel)]="newProduct.sales_volume" name="new_volume" required
                     class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
            </div>
          </div>
          
          <div class="pt-6 flex justify-end">
            <button type="submit" 
                    class="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-lg">
              Create Product
            </button>
          </div>
        </form>
    </div>
  `,
})
export class CreateProductComponent {
  back = output<void>(); 
  // FIX: Updated output type to include newProductId
  notify = output<Notification>(); 

  newProduct: Partial<Product> = {
    product_id: '',
    name: '',
    category: '',
    location: '',
    price: 0,
    sales_volume: 0
  };

  constructor(private apiService: ApiService) { }

  async createProduct(): Promise<void> {
    if (!this.newProduct.product_id || !this.newProduct.name || !this.newProduct.category) {
      this.notify.emit({ message: 'Please fill in all required fields.', type: 'error' });
      return;
    }
    
    try {
      const created = await this.apiService.createProduct(this.newProduct);
      
      // FIX: Emit the newly created product ID
      this.notify.emit({ 
          message: `Product "${created.name}" created successfully!`, 
          type: 'success', 
          newProductId: created.product_id 
      });
      
      this.newProduct = { product_id: '', name: '', category: '', location: '', price: 0, sales_volume: 0 };
      this.back.emit(); 
    } catch (e: any) {
      this.notify.emit({ message: `Creation failed. Error: ${e.message}`, type: 'error' });
    }
  }
}