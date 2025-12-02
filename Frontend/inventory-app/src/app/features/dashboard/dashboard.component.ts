// src/app/features/dashboard/dashboard.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { Product, CategorySummary } from '../../core/models/product.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DecimalPipe],
  template: `
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
        <h2 class="text-2xl font-semibold mb-4 text-indigo-700">Top 10 Bestsellers</h2>
        @if (bestsellers().length > 0) {
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Volume</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              @for (product of bestsellers(); track product.product_id) {
                <tr class="hover:bg-indigo-50 transition-colors">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{{ product.name }} ({{ product.product_id }})</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ product.sales_volume | number }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ product.price | currency:'USD':'symbol':'1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="text-gray-500">Loading bestsellers data...</p>
        }
      </div>
      
      <div class="bg-white p-6 rounded-xl shadow-lg">
        <h2 class="text-2xl font-semibold mb-4 text-indigo-700">Product Count by Category</h2>
        @if (categorySummary().length > 0) {
          <ul class="space-y-3">
            @for (item of categorySummary(); track item.category) {
              <li class="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                <span class="font-medium text-gray-700">{{ item.category }}</span>
                <span class="text-indigo-600 font-bold">{{ item.count | number }}</span>
              </li>
            }
          </ul>
        } @else {
          <p class="text-gray-500">Loading category summary...</p>
        }
      </div>
    </section>
  `,
})
export class DashboardComponent implements OnInit {
  bestsellers = signal<Product[]>([]);
  categorySummary = signal<CategorySummary[]>([]);

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.fetchReports();
  }

  async fetchReports(): Promise<void> {
    try {
      const bestsellersData = await this.apiService.getBestsellers();
      this.bestsellers.set(bestsellersData);

      const summaryData = await this.apiService.getCategorySummary();
      this.categorySummary.set(summaryData);
    } catch (e) {
      console.error('Failed to load dashboard reports:', e);
    }
  }
}