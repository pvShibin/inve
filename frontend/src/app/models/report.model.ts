export interface InventorySummary {
  total_items: number;
  total_value: number;
  low_stock_items: number;
  out_of_stock_items: number;
  categories: CategorySummary[];
}

export interface CategorySummary {
  category_name: string;
  item_count: number;
  total_value: number;
}

export interface StockMovementReport {
  movements: StockMovement[];
  summary: {
    total_movements: number;
    total_in: number;
    total_out: number;
    net_change: number;
  };
}

export interface LowStockReport {
  items: Item[];
  total_items: number;
  total_value_at_risk: number;
}

export interface ReportFilters {
  category_id?: string;
  date_from?: string;
  date_to?: string;
  item_id?: string;
}
