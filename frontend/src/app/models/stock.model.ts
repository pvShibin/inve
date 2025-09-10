export interface StockMovement {
  id: string;
  item_id: string;
  item_name: string;
  item_sku: string;
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer';
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason?: string;
  reference_number?: string;
  notes?: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export interface StockAdjustment {
  item_id: string;
  quantity: number;
  movement_type: 'in' | 'out' | 'adjustment';
  reason?: string;
  reference_number?: string;
  notes?: string;
}

export interface StockMovementFilters {
  page?: number;
  limit?: number;
  item_id?: string;
  movement_type?: 'in' | 'out' | 'adjustment' | 'transfer';
  date_from?: string;
  date_to?: string;
  sort?: 'created_at' | 'quantity' | 'movement_type';
  order?: 'asc' | 'desc';
}
