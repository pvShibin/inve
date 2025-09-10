import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-items-list',
  template: `
    <div class="items-container">
      <div class="header">
        <h1>Items Management</h1>
        <button class="btn btn-primary" routerLink="/items/new">Add New Item</button>
      </div>
      
      <div class="filters">
        <input type="text" placeholder="Search items..." [(ngModel)]="searchTerm" (input)="onSearchChange()">
        <select [(ngModel)]="selectedCategory" (change)="onCategoryChange()">
          <option value="">All Categories</option>
          <option *ngFor="let category of categories" [value]="category.id">{{ category.name }}</option>
        </select>
      </div>
      
      <div class="content">
        <div *ngIf="isLoading" class="loading">
          <p>Loading items...</p>
        </div>
        
        <div *ngIf="errorMessage" class="error">
          {{ errorMessage }}
        </div>
        
        <div *ngIf="!isLoading && !errorMessage && items.length === 0" class="no-items">
          <p>No items found. <a routerLink="/items/new">Add your first item</a></p>
        </div>
        
        <div *ngIf="!isLoading && !errorMessage && items.length > 0" class="items-list">
          <div *ngFor="let item of items" class="item-card">
            <div class="item-header">
              <h3>{{ item.name }}</h3>
              <div class="item-actions">
                <button class="btn btn-sm btn-secondary" [routerLink]="['/items', item.id, 'edit']">
                  Edit
                </button>
                <button *ngIf="isAdmin" class="btn btn-sm btn-danger" (click)="deleteItem(item.id)">
                  Delete
                </button>
              </div>
            </div>
            
            <div class="item-content">
              <p class="sku"><strong>SKU:</strong> {{ item.sku }}</p>
              <p class="category"><strong>Category:</strong> {{ item.category_name || 'Uncategorized' }}</p>
              <p class="stock"><strong>Stock:</strong> {{ item.current_stock }} {{ item.unit_of_measure || 'units' }}</p>
              <div class="item-meta">
                <span class="status" [class.active]="item.is_active" [class.inactive]="!item.is_active">
                  {{ item.is_active ? 'Active' : 'Inactive' }}
                </span>
                <span class="created-date">
                  Created: {{ item.created_at | date:'short' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .items-container {
      padding: 20px;
      background-color: var(--background-color);
      color: var(--text-color);
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .header h1 {
      margin: 0;
      color: var(--text-color);
      font-size: 2rem;
      font-weight: 600;
    }
    
    .filters {
      margin-bottom: 20px;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }
    
    .filters input, .filters select {
      padding: 8px 12px;
      border: 1px solid var(--border-color);
      border-radius: 4px;
      font-size: 14px;
      background: var(--background-color);
      color: var(--text-color);
    }
    
    .filters input {
      width: 300px;
    }
    
    .filters input:focus, .filters select:focus {
      outline: none;
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px rgba(63, 81, 181, 0.2);
    }
    
    .content {
      background: var(--background-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: var(--shadow);
      padding: 20px;
    }
    
    .loading, .no-items {
      text-align: center;
      padding: 40px;
      color: var(--text-secondary);
    }
    
    .error {
      background-color: #ffebee;
      color: #c62828;
      padding: 0.75rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      border: 1px solid #ffcdd2;
    }
    
    .items-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }
    
    .item-card {
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 20px;
      background: var(--background-color);
      transition: box-shadow 0.3s;
    }
    
    .item-card:hover {
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
    
    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    
    .item-header h3 {
      margin: 0;
      color: var(--text-color);
      font-size: 1.25rem;
      font-weight: 600;
    }
    
    .item-actions {
      display: flex;
      gap: 8px;
    }
    
    .item-content {
      margin-top: 10px;
    }
    
    .item-content p {
      margin: 8px 0;
      color: var(--text-secondary);
      line-height: 1.4;
    }
    
    .item-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.9rem;
      margin-top: 15px;
    }
    
    .status {
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: 500;
    }
    
    .status.active {
      background-color: #e8f5e8;
      color: #2e7d32;
    }
    
    .status.inactive {
      background-color: #ffebee;
      color: #c62828;
    }
    
    .actions {
      margin-top: 15px;
      display: flex;
      gap: 8px;
    }
    
    .btn {
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
      transition: background-color 0.3s;
    }
    
    .btn-primary {
      background-color: var(--primary-color);
      color: white;
    }
    
    .btn-primary:hover {
      background-color: #303f9f;
    }
    
    .btn-secondary {
      background-color: var(--secondary-color);
      color: var(--text-color);
      border: 1px solid var(--border-color);
    }
    
    .btn-secondary:hover {
      background-color: var(--border-color);
    }
    
    .btn-danger {
      background-color: #f44336;
      color: white;
    }
    
    .btn-danger:hover {
      background-color: #d32f2f;
    }
    
    .btn-sm {
      padding: 4px 8px;
      font-size: 12px;
    }
    
    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }
      
      .filters {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }
      
      .filters input {
        width: 100%;
      }
      
      .items-list {
        grid-template-columns: 1fr;
      }
      
      .actions {
        justify-content: center;
      }
    }
    
    @media (max-width: 480px) {
      .filters {
        gap: 12px;
      }
    }
  `]
})
export class ItemsListComponent implements OnInit {
  items: any[] = [];
  categories: any[] = [];
  isLoading = false;
  errorMessage = '';
  searchTerm = '';
  selectedCategory = '';
  isAdmin = false;

  constructor(private http: HttpClient, private router: Router, private authService: AuthService) {}

  ngOnInit(): void {
    this.loadItems();
    this.loadCategories();
    this.checkAdminStatus();
  }

  checkAdminStatus(): void {
    const currentUser = this.authService.getCurrentUser();
    this.isAdmin = currentUser?.role === 'admin';
  }

  loadItems(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    const params = new URLSearchParams();
    params.set('page', '1');
    params.set('limit', '20');
    
    if (this.searchTerm) params.set('search', this.searchTerm);
    if (this.selectedCategory) params.set('category_id', this.selectedCategory);

    this.http.get<any>(`http://localhost:3000/api/items?${params.toString()}`).subscribe({
      next: (response) => {
        this.items = response.items || [];
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading items:', error);
        this.errorMessage = error.error?.message || 'Failed to load items. Please try again.';
        this.isLoading = false;
      }
    });
  }

  loadCategories(): void {
    this.http.get<any>('http://localhost:3000/api/categories').subscribe({
      next: (response) => {
        this.categories = Array.isArray(response) ? response : (response.data || []);
      },
      error: (error) => {
        console.error('Error loading categories:', error);
      }
    });
  }

  onSearchChange(): void {
    this.loadItems();
  }

  onCategoryChange(): void {
    this.loadItems();
  }

  deleteItem(id: string): void {
    if (confirm('Are you sure you want to delete this item?')) {
      this.http.delete(`http://localhost:3000/api/items/${id}`).subscribe({
        next: () => {
          this.loadItems();
        },
        error: (error: any) => {
          console.error('Error deleting item:', error);
          this.errorMessage = error.error?.message || 'Failed to delete item. Please try again.';
        }
      });
    }
  }
}