export interface Item {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category_id: string;
  category_name?: string;
  unit_of_measure?: string;
  current_stock: number;
  minimum_stock?: number;
  maximum_stock?: number;
  cost_price?: number;
  selling_price?: number;
  supplier?: string;
  barcode?: string;
  location?: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ItemCreate {
  sku: string;
  name: string;
  description?: string;
  category_id: string;
  unit_of_measure?: string;
  current_stock?: number;
  minimum_stock?: number;
  maximum_stock?: number;
  cost_price?: number;
  selling_price?: number;
  supplier?: string;
  barcode?: string;
  location?: string;
}

export interface ItemUpdate {
  sku?: string;
  name?: string;
  description?: string;
  category_id?: string;
  unit_of_measure?: string;
  current_stock?: number;
  minimum_stock?: number;
  maximum_stock?: number;
  cost_price?: number;
  selling_price?: number;
  supplier?: string;
  barcode?: string;
  location?: string;
  is_active?: boolean;
}

export interface ItemsResponse {
  items: Item[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}