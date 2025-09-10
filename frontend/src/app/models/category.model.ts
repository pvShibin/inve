export interface Category {
  id: string;
  name: string;
  description: string;
  parent_id?: string;
  parent_name?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description: string;
  parent_id?: string;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  parent_id?: string;
  is_active?: boolean;
}