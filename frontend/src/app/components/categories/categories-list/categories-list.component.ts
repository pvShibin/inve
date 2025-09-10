import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-categories-list',
  template: `
    <div class="categories-container">
      <div class="header">
        <h1>Categories Management</h1>
        <button class="btn btn-primary" routerLink="/categories/new">Add New Category</button>
      </div>
      
      <div class="filters">
        <input type="text" placeholder="Search categories..." [(ngModel)]="searchTerm" (input)="onSearchChange()">
        <div class="filter-options">
          <label class="checkbox-label">
            <input type="checkbox" [(ngModel)]="showInactive" (change)="onFilterChange()">
            Show Inactive Categories
          </label>
        </div>
      </div>
      
      <div class="content">
        <div *ngIf="isLoading" class="loading">
          <p>Loading categories...</p>
        </div>
        
        <div *ngIf="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>
        
        <div *ngIf="!isLoading && !errorMessage && filteredCategories.length === 0" class="no-data">
          <p>No categories found. <a routerLink="/categories/new">Create your first category</a></p>
        </div>
        
        <div *ngIf="!isLoading && !errorMessage && filteredCategories.length > 0" class="categories-grid">
          <div *ngFor="let category of filteredCategories" class="category-card">
            <div class="category-header">
              <h3>{{ category.name }}</h3>
              <div class="category-actions">
                <button class="btn btn-sm btn-secondary" [routerLink]="['/categories', category.id, 'edit']">
                  Edit
                </button>
                <button *ngIf="isAdmin" class="btn btn-sm btn-danger" (click)="deleteCategory(category.id)">
                  Delete
                </button>
              </div>
            </div>
            
            <div class="category-content">
              <p class="description">{{ category.description }}</p>
              <div class="category-meta">
                <span class="status" [class.active]="category.is_active" [class.inactive]="!category.is_active">
                  {{ category.is_active ? 'Active' : 'Inactive' }}
                </span>
                <span class="created-date">
                  Created: {{ category.created_at | date:'short' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Modal -->
    <div *ngIf="showErrorModal" class="modal-overlay" (click)="closeErrorModal()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>⚠️ Error</h3>
          <button class="modal-close" (click)="closeErrorModal()">&times;</button>
        </div>
        <div class="modal-body">
          <p>{{ modalErrorMessage }}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" (click)="closeErrorModal()">OK</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .categories-container {
      padding: 20px;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .filters {
      margin-bottom: 20px;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }
    
    .filters input {
      padding: 8px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      width: 300px;
      font-size: 14px;
    }
    
    .filter-options {
      display: flex;
      align-items: center;
      gap: 0;
      background: #f8f9fa;
      padding: 8px 12px;
      border-radius: 4px;
      border: 1px solid #e9ecef;
    }
    
    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      font-size: 14px;
      color: #333;
      font-weight: 500;
      white-space: nowrap;
    }
    
    .checkbox-label input[type="checkbox"] {
      margin: 0;
      cursor: pointer;
      width: 16px;
      height: 16px;
      accent-color: #007bff;
    }
    
    .content {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 20px;
    }
    
    .loading, .no-data {
      text-align: center;
      padding: 40px;
      color: #666;
    }
    
    .error-message {
      background-color: #ffebee;
      color: #c62828;
      padding: 0.75rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      border: 1px solid #ffcdd2;
    }
    
    .categories-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }
    
    .category-card {
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 20px;
      background: #fafafa;
      transition: box-shadow 0.3s;
    }
    
    .category-card:hover {
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
    
    .category-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    
    .category-header h3 {
      margin: 0;
      color: #333;
    }
    
    .category-actions {
      display: flex;
      gap: 8px;
    }
    
    .category-content {
      margin-top: 10px;
    }
    
    .description {
      color: #666;
      margin-bottom: 15px;
      line-height: 1.4;
    }
    
    .category-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.9rem;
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
    
    .created-date {
      color: #999;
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
      background-color: #3f51b5;
      color: white;
    }
    
    .btn-primary:hover {
      background-color: #303f9f;
    }
    
    .btn-secondary {
      background-color: #f5f5f5;
      color: #333;
      border: 1px solid #ddd;
    }
    
    .btn-secondary:hover {
      background-color: #e0e0e0;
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
    
    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }
    
    .modal-content {
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      max-width: 500px;
      width: 90%;
      max-height: 80vh;
      overflow: hidden;
    }
    
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #eee;
      background: #f8f9fa;
    }
    
    .modal-header h3 {
      margin: 0;
      color: #333;
      font-size: 18px;
    }
    
    .modal-close {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #666;
      padding: 0;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .modal-close:hover {
      color: #333;
    }
    
    .modal-body {
      padding: 20px;
    }
    
    .modal-body p {
      margin: 0;
      color: #333;
      line-height: 1.5;
    }
    
    .modal-footer {
      padding: 20px;
      border-top: 1px solid #eee;
      display: flex;
      justify-content: flex-end;
      background: #f8f9fa;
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
      
      .filter-options {
        justify-content: center;
        align-self: center;
      }
      
      .categories-grid {
        grid-template-columns: 1fr;
      }
      
      .category-header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      
      .category-actions {
        justify-content: center;
      }
      
      .modal-content {
        width: 95%;
        margin: 20px;
      }
    }
    
    @media (max-width: 480px) {
      .filters {
        gap: 12px;
      }
      
      .filter-options {
        padding: 6px 10px;
      }
      
      .checkbox-label {
        font-size: 13px;
      }
    }
  `]
})
export class CategoriesListComponent implements OnInit {
  categories: any[] = [];
  filteredCategories: any[] = [];
  isLoading = false;
  errorMessage = '';
  searchTerm = '';
  showInactive = false;
  showErrorModal = false;
  modalErrorMessage = '';
  isAdmin = false;

  constructor(private http: HttpClient, private authService: AuthService) {}

  ngOnInit(): void {
    this.loadCategories();
    this.checkAdminStatus();
  }

  checkAdminStatus(): void {
    const currentUser = this.authService.getCurrentUser();
    this.isAdmin = currentUser?.role === 'admin';
  }

  loadCategories(): void {
    this.isLoading = true;
    this.errorMessage = '';

    // Build query parameters
    const params = new URLSearchParams();
    if (this.showInactive) {
      params.set('include_inactive', 'true');
    }
    
    const url = `http://localhost:3000/api/categories${params.toString() ? '?' + params.toString() : ''}`;

    this.http.get(url).subscribe({
      next: (categories: any) => {
        this.categories = categories;
        this.filterCategories();
        this.isLoading = false;
      },
      error: (error: any) => {
        console.error('Error loading categories:', error);
        this.errorMessage = error.error?.message || 'Failed to load categories. Please try again.';
        this.isLoading = false;
      }
    });
  }

  onSearchChange(): void {
    this.filterCategories();
  }

  onFilterChange(): void {
    this.loadCategories(); // Reload from API with new filter
  }

  filterCategories(): void {
    let filtered = this.categories;
    
    // Filter by search term (API already handles active/inactive filtering)
    if (this.searchTerm.trim()) {
      filtered = filtered.filter(category =>
        category.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (category.description && category.description.toLowerCase().includes(this.searchTerm.toLowerCase()))
      );
    }
    
    this.filteredCategories = filtered;
  }

  deleteCategory(id: string): void {
    if (confirm('Are you sure you want to delete this category?')) {
      this.http.delete(`http://localhost:3000/api/categories/${id}`).subscribe({
        next: () => {
          this.loadCategories(); // Reload the list
        },
        error: (error: any) => {
          console.error('Error deleting category:', error);
          this.showErrorModal = true;
          this.modalErrorMessage = error.error?.message || 'Failed to delete category. Please try again.';
        }
      });
    }
  }

  closeErrorModal(): void {
    this.showErrorModal = false;
    this.modalErrorMessage = '';
  }
}