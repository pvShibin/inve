export interface Alert {
  id: string;
  item_id: string;
  item_name: string;
  item_sku: string;
  alert_type: 'low_stock' | 'out_of_stock' | 'overstock' | 'expiry';
  message: string;
  is_read: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  created_at: string;
  read_at?: string;
}

export interface AlertFilters {
  page?: number;
  limit?: number;
  is_read?: boolean;
  alert_type?: 'low_stock' | 'out_of_stock' | 'overstock' | 'expiry';
  priority?: 'low' | 'medium' | 'high' | 'critical';
}
