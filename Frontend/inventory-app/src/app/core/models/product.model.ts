export interface Product {
  _id: string;
  product_id: string;
  name: string;
  category: string;
  location: string;
  price: number;
  sales_volume: number;
  inventory_status: string;
  is_on_promotion?: boolean;
}

export interface CategorySummary {
  category: string;
  count: number;
}

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
  newProductId?: string;
}