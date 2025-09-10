import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-category-form',
  template: `
    <div class="category-form-container">
      <div class="header">
        <h1>{{ isEditMode ? 'Edit Category' : 'Add New Category' }}</h1>
        <button class="btn btn-secondary" routerLink="/categories">Back to Categories</button>
      </div>
      
      <div class="form-container">
        <form [formGroup]="categoryForm" (ngSubmit)="onSubmit()" class="category-form">
          <div class="form-group">
            <label for="name">Category Name *</label>
            <input 
              type="text" 
              id="name" 
              formControlName="name" 
              class="form-control"
              placeholder="Enter category name"
              [class.error]="categoryForm.get('name')?.invalid && categoryForm.get('name')?.touched">
            <div *ngIf="categoryForm.get('name')?.invalid && categoryForm.get('name')?.touched" class="error-message">
              <span *ngIf="categoryForm.get('name')?.errors?.['required']">Category name is required</span>
              <span *ngIf="categoryForm.get('name')?.errors?.['minlength']">Category name must be at least 2 characters</span>
            </div>
          </div>
          
          <div class="form-group">
            <label for="description">Description</label>
            <textarea 
              id="description" 
              formControlName="description" 
              class="form-control"
              rows="4"
              placeholder="Enter category description"></textarea>
          </div>
          
          <div class="form-group">
            <label for="parent_id">Parent Category (Optional)</label>
            <select id="parent_id" formControlName="parent_id" class="form-control">
              <option value="">Select parent category (optional)</option>
              <option *ngFor="let category of parentCategories" [value]="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
          
          <div class="form-group" *ngIf="isEditMode">
            <label class="checkbox-label">
              <input type="checkbox" formControlName="is_active">
              <span class="checkmark"></span>
              Active Category
            </label>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" routerLink="/categories">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="categoryForm.invalid || isLoading">
              {{ isLoading ? 'Saving...' : (isEditMode ? 'Update Category' : 'Create Category') }}
            </button>
          </div>
          
          <div *ngIf="errorMessage" class="error-message">
            {{ errorMessage }}
          </div>
          
          <div *ngIf="successMessage" class="success-message">
            {{ successMessage }}
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .category-form-container {
      padding: 20px;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .form-container {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 30px;
      max-width: 600px;
    }
    
    .category-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
    }
    
    .form-group label {
      font-weight: 500;
      margin-bottom: 8px;
      color: #333;
    }
    
    .form-control {
      padding: 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 16px;
      transition: border-color 0.3s;
    }
    
    .form-control:focus {
      outline: none;
      border-color: #3f51b5;
      box-shadow: 0 0 0 2px rgba(63, 81, 181, 0.2);
    }
    
    .form-control.error {
      border-color: #f44336;
    }
    
    textarea.form-control {
      resize: vertical;
      min-height: 100px;
    }
    
    .checkbox-label {
      display: flex;
      align-items: center;
      cursor: pointer;
      font-weight: normal;
    }
    
    .checkbox-label input[type="checkbox"] {
      margin-right: 8px;
      transform: scale(1.2);
    }
    
    .form-actions {
      display: flex;
      gap: 15px;
      justify-content: flex-end;
      margin-top: 20px;
    }
    
    .btn {
      padding: 12px 24px;
      border: none;
      border-radius: 4px;
      font-size: 16px;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
      transition: background-color 0.3s;
    }
    
    .btn-primary {
      background-color: #3f51b5;
      color: white;
    }
    
    .btn-primary:hover:not(:disabled) {
      background-color: #303f9f;
    }
    
    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .btn-secondary {
      background-color: #f5f5f5;
      color: #333;
      border: 1px solid #ddd;
    }
    
    .btn-secondary:hover {
      background-color: #e0e0e0;
    }
    
    .error-message {
      background-color: #ffebee;
      color: #c62828;
      padding: 12px;
      border-radius: 4px;
      border: 1px solid #ffcdd2;
      margin-top: 10px;
    }
    
    .success-message {
      background-color: #e8f5e8;
      color: #2e7d32;
      padding: 12px;
      border-radius: 4px;
      border: 1px solid #c8e6c9;
      margin-top: 10px;
    }
    
    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }
      
      .form-actions {
        flex-direction: column;
      }
      
      .btn {
        width: 100%;
      }
    }
  `]
})
export class CategoryFormComponent implements OnInit {
  categoryForm: FormGroup;
  isEditMode = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  parentCategories: any[] = [];
  categoryId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      parent_id: [''],
      is_active: [true]
    });
  }

  ngOnInit(): void {
    this.loadParentCategories();
    
    // Check if we're in edit mode
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.categoryId = params['id'];
        this.loadCategory();
      }
    });
  }

  loadParentCategories(): void {
    this.http.get('http://localhost:3000/api/categories').subscribe({
      next: (categories: any) => {
        this.parentCategories = categories;
      },
      error: (error: any) => {
        console.error('Error loading parent categories:', error);
      }
    });
  }

  loadCategory(): void {
    if (this.categoryId) {
      this.isLoading = true;
      this.http.get(`http://localhost:3000/api/categories/${this.categoryId}`).subscribe({
        next: (category: any) => {
          this.categoryForm.patchValue({
            name: category.name,
            description: category.description,
            parent_id: category.parent_id || '',
            is_active: category.is_active
          });
          this.isLoading = false;
        },
        error: (error: any) => {
          console.error('Error loading category:', error);
          this.errorMessage = 'Failed to load category details';
          this.isLoading = false;
        }
      });
    }
  }

  onSubmit(): void {
    if (this.categoryForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formData = this.categoryForm.value;
      
      // Remove empty parent_id
      if (!formData.parent_id) {
        delete formData.parent_id;
      }

      const url = this.isEditMode 
        ? `http://localhost:3000/api/categories/${this.categoryId}`
        : 'http://localhost:3000/api/categories';
      
      const method = this.isEditMode ? 'put' : 'post';

      this.http[method](url, formData).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          this.successMessage = this.isEditMode 
            ? 'Category updated successfully!' 
            : 'Category created successfully!';
          
          // Redirect after a short delay
          setTimeout(() => {
            this.router.navigate(['/categories']);
          }, 1500);
        },
        error: (error: any) => {
          this.isLoading = false;
          console.error('Error saving category:', error);
          this.errorMessage = error.error?.message || 
            (this.isEditMode ? 'Failed to update category' : 'Failed to create category');
        }
      });
    }
  }
}