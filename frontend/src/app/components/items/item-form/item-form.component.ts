import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-item-form',
  template: `
    <div class="item-form-container">
      <div class="header">
        <h1>{{ isEditMode ? 'Edit Item' : 'Add New Item' }}</h1>
        <button class="btn btn-secondary" routerLink="/items">Back to Items</button>
      </div>
      
      <div class="form-container">
        <form [formGroup]="itemForm" (ngSubmit)="onSubmit()" class="item-form">
          <!-- Basic Information -->
          <div class="form-section">
            <h3>Basic Information</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label for="sku">SKU *</label>
                <input 
                  type="text" 
                  id="sku" 
                  formControlName="sku" 
                  class="form-control"
                  placeholder="Enter SKU"
                  [class.error]="itemForm.get('sku')?.invalid && itemForm.get('sku')?.touched">
                <div *ngIf="itemForm.get('sku')?.invalid && itemForm.get('sku')?.touched" class="error-message">
                  <span *ngIf="itemForm.get('sku')?.errors?.['required']">SKU is required</span>
                </div>
              </div>
              
              <div class="form-group">
                <label for="name">Item Name *</label>
                <input 
                  type="text" 
                  id="name" 
                  formControlName="name" 
                  class="form-control"
                  placeholder="Enter item name"
                  [class.error]="itemForm.get('name')?.invalid && itemForm.get('name')?.touched">
                <div *ngIf="itemForm.get('name')?.invalid && itemForm.get('name')?.touched" class="error-message">
                  <span *ngIf="itemForm.get('name')?.errors?.['required']">Item name is required</span>
                  <span *ngIf="itemForm.get('name')?.errors?.['minlength']">Item name must be at least 2 characters</span>
                </div>
              </div>
            </div>
            
            <div class="form-group">
              <label for="description">Description</label>
              <textarea 
                id="description" 
                formControlName="description" 
                class="form-control"
                rows="3"
                placeholder="Enter item description"></textarea>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="category_id">Category *</label>
                <select id="category_id" formControlName="category_id" class="form-control" required>
                  <option value="">Select category</option>
                  <option *ngFor="let category of categories" [value]="category.id">
                    {{ category.name }}
                  </option>
                </select>
                <div *ngIf="itemForm.get('category_id')?.invalid && itemForm.get('category_id')?.touched" class="error-message">
                  <span *ngIf="itemForm.get('category_id')?.errors?.['required']">Category is required</span>
                </div>
              </div>
              
              <div class="form-group">
                <label for="unit_of_measure">Unit of Measure</label>
                <input 
                  type="text" 
                  id="unit_of_measure" 
                  formControlName="unit_of_measure" 
                  class="form-control"
                  placeholder="e.g., pieces, kg, liters">
              </div>
            </div>
          </div>
          
          <!-- Stock Information -->
          <div class="form-section">
            <h3>Stock Information</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label for="current_stock">Current Stock</label>
                <input 
                  type="number" 
                  id="current_stock" 
                  formControlName="current_stock" 
                  class="form-control"
                  min="0"
                  placeholder="0">
              </div>
              
              <div class="form-group">
                <label for="minimum_stock">Minimum Stock</label>
                <input 
                  type="number" 
                  id="minimum_stock" 
                  formControlName="minimum_stock" 
                  class="form-control"
                  min="0"
                  placeholder="0">
              </div>
              
              <div class="form-group">
                <label for="maximum_stock">Maximum Stock</label>
                <input 
                  type="number" 
                  id="maximum_stock" 
                  formControlName="maximum_stock" 
                  class="form-control"
                  min="0"
                  placeholder="0">
              </div>
            </div>
          </div>
          
          <!-- Pricing Information -->
          <div class="form-section">
            <h3>Pricing Information</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label for="cost_price">Cost Price</label>
                <input 
                  type="number" 
                  id="cost_price" 
                  formControlName="cost_price" 
                  class="form-control"
                  min="0"
                  step="0.01"
                  placeholder="0.00">
              </div>
              
              <div class="form-group">
                <label for="selling_price">Selling Price</label>
                <input 
                  type="number" 
                  id="selling_price" 
                  formControlName="selling_price" 
                  class="form-control"
                  min="0"
                  step="0.01"
                  placeholder="0.00">
              </div>
            </div>
          </div>
          
          <!-- Additional Information -->
          <div class="form-section">
            <h3>Additional Information</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label for="supplier">Supplier</label>
                <input 
                  type="text" 
                  id="supplier" 
                  formControlName="supplier" 
                  class="form-control"
                  placeholder="Enter supplier name">
              </div>
              
              <div class="form-group">
                <label for="barcode">Barcode</label>
                <input 
                  type="text" 
                  id="barcode" 
                  formControlName="barcode" 
                  class="form-control"
                  placeholder="Enter barcode">
              </div>
            </div>
            
            <div class="form-group">
              <label for="location">Location</label>
              <input 
                type="text" 
                id="location" 
                formControlName="location" 
                class="form-control"
                placeholder="Enter storage location">
            </div>
            
            <div class="form-group" *ngIf="isEditMode">
              <label class="checkbox-label">
                <input type="checkbox" formControlName="is_active">
                <span class="checkmark"></span>
                Active Item
              </label>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" routerLink="/items">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="itemForm.invalid || isLoading">
              {{ isLoading ? 'Saving...' : (isEditMode ? 'Update Item' : 'Create Item') }}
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
    .item-form-container {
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
    
    .form-container {
      background: var(--background-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: var(--shadow);
      padding: 30px;
      max-width: 800px;
    }
    
    .item-form {
      display: flex;
      flex-direction: column;
      gap: 30px;
    }
    
    .form-section {
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 20px;
    }
    
    .form-section:last-of-type {
      border-bottom: none;
    }
    
    .form-section h3 {
      margin: 0 0 20px 0;
      color: var(--text-color);
      font-size: 18px;
    }
    
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    
    .form-row.three-columns {
      grid-template-columns: 1fr 1fr 1fr;
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
    }
    
    .form-group label {
      font-weight: 500;
      margin-bottom: 8px;
      color: var(--text-color);
    }
    
    .form-control {
      padding: 12px;
      border: 1px solid var(--border-color);
      border-radius: 4px;
      font-size: 16px;
      transition: border-color 0.3s;
      background: var(--background-color);
      color: var(--text-color);
    }
    
    .form-control:focus {
      outline: none;
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px rgba(63, 81, 181, 0.2);
    }
    
    .form-control.error {
      border-color: #f44336;
    }
    
    textarea.form-control {
      resize: vertical;
      min-height: 80px;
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
      background-color: var(--primary-color);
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
      background-color: var(--secondary-color);
      color: var(--text-color);
      border: 1px solid var(--border-color);
    }
    
    .btn-secondary:hover {
      background-color: var(--border-color);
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
      
      .form-row {
        grid-template-columns: 1fr;
      }
      
      .form-row.three-columns {
        grid-template-columns: 1fr;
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
export class ItemFormComponent implements OnInit {
  itemForm: FormGroup;
  isEditMode = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  categories: any[] = [];
  itemId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.itemForm = this.fb.group({
      sku: ['', [Validators.required]],
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      category_id: ['', [Validators.required]],
      unit_of_measure: [''],
      current_stock: [0],
      minimum_stock: [0],
      maximum_stock: [0],
      cost_price: [0],
      selling_price: [0],
      supplier: [''],
      barcode: [''],
      location: [''],
      is_active: [true]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    
    // Check if we're in edit mode
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.itemId = params['id'];
        this.loadItem();
      }
    });
  }

  loadCategories(): void {
    this.http.get('http://localhost:3000/api/categories').subscribe({
      next: (categories: any) => {
        this.categories = categories;
      },
      error: (error: any) => {
        console.error('Error loading categories:', error);
      }
    });
  }

  loadItem(): void {
    if (this.itemId) {
      this.isLoading = true;
      this.http.get(`http://localhost:3000/api/items/${this.itemId}`).subscribe({
        next: (item: any) => {
          this.itemForm.patchValue({
            sku: item.sku,
            name: item.name,
            description: item.description,
            category_id: item.category_id,
            unit_of_measure: item.unit_of_measure,
            current_stock: item.current_stock,
            minimum_stock: item.minimum_stock,
            maximum_stock: item.maximum_stock,
            cost_price: item.cost_price,
            selling_price: item.selling_price,
            supplier: item.supplier,
            barcode: item.barcode,
            location: item.location,
            is_active: item.is_active
          });
          this.isLoading = false;
        },
        error: (error: any) => {
          console.error('Error loading item:', error);
          this.errorMessage = 'Failed to load item details';
          this.isLoading = false;
        }
      });
    }
  }

  onSubmit(): void {
    if (this.itemForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formData = this.itemForm.value;
      
      // Convert numeric fields
      formData.current_stock = Number(formData.current_stock) || 0;
      formData.minimum_stock = Number(formData.minimum_stock) || 0;
      formData.maximum_stock = Number(formData.maximum_stock) || 0;
      formData.cost_price = Number(formData.cost_price) || 0;
      formData.selling_price = Number(formData.selling_price) || 0;

      const url = this.isEditMode 
        ? `http://localhost:3000/api/items/${this.itemId}`
        : 'http://localhost:3000/api/items';
      
      const method = this.isEditMode ? 'put' : 'post';

      this.http[method](url, formData).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          this.successMessage = this.isEditMode 
            ? 'Item updated successfully!' 
            : 'Item created successfully!';
          
          // Redirect after a short delay
          setTimeout(() => {
            this.router.navigate(['/items']);
          }, 1500);
        },
        error: (error: any) => {
          this.isLoading = false;
          console.error('Error saving item:', error);
          this.errorMessage = error.error?.message || 
            (this.isEditMode ? 'Failed to update item' : 'Failed to create item');
        }
      });
    }
  }
}