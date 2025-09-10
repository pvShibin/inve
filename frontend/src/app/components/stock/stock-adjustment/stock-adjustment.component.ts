import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-stock-adjustment',
  template: `
    <div class="stock-adjustment-container">
      <div class="header">
        <h1>Stock Adjustment</h1>
        <button routerLink="/stock" class="btn btn-secondary">View Movements</button>
      </div>
      
      <div class="form-container">
        <form [formGroup]="adjustmentForm" (ngSubmit)="onSubmit()" class="adjustment-form">
          <div class="form-section">
            <h3>Stock Adjustment Details</h3>
            
            <div class="form-group">
              <label for="item_id">Select Item *</label>
              <select id="item_id" formControlName="item_id" class="form-control" required>
                <option value="">Select an item</option>
                <option *ngFor="let item of items" [value]="item.id">
                  {{ item.name }} ({{ item.sku }}) - Current Stock: {{ item.current_stock }}
                </option>
              </select>
              <div *ngIf="adjustmentForm.get('item_id')?.invalid && adjustmentForm.get('item_id')?.touched" class="error-message">
                <span *ngIf="adjustmentForm.get('item_id')?.errors?.['required']">Please select an item</span>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="movement_type">Movement Type *</label>
                <select id="movement_type" formControlName="movement_type" class="form-control" required>
                  <option value="">Select movement type</option>
                  <option value="in">Stock In (+)</option>
                  <option value="out">Stock Out (-)</option>
                  <option value="adjustment">Adjustment (=)</option>
                </select>
                <div *ngIf="adjustmentForm.get('movement_type')?.invalid && adjustmentForm.get('movement_type')?.touched" class="error-message">
                  <span *ngIf="adjustmentForm.get('movement_type')?.errors?.['required']">Please select movement type</span>
                </div>
              </div>
              
              <div class="form-group">
                <label for="quantity">Quantity *</label>
                <input 
                  type="number" 
                  id="quantity" 
                  formControlName="quantity" 
                  class="form-control"
                  min="0"
                  step="1"
                  placeholder="Enter quantity"
                  [class.error]="adjustmentForm.get('quantity')?.invalid && adjustmentForm.get('quantity')?.touched">
                <div *ngIf="adjustmentForm.get('quantity')?.invalid && adjustmentForm.get('quantity')?.touched" class="error-message">
                  <span *ngIf="adjustmentForm.get('quantity')?.errors?.['required']">Quantity is required</span>
                  <span *ngIf="adjustmentForm.get('quantity')?.errors?.['min']">Quantity must be greater than 0</span>
                </div>
              </div>
            </div>
            
            <div class="form-group">
              <label for="reason">Reason</label>
              <input 
                type="text" 
                id="reason" 
                formControlName="reason" 
                class="form-control"
                placeholder="Enter reason for stock adjustment (optional)">
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="reference_number">Reference Number</label>
                <input 
                  type="text" 
                  id="reference_number" 
                  formControlName="reference_number" 
                  class="form-control"
                  placeholder="Enter reference number (optional)">
              </div>
              
              <div class="form-group">
                <label for="notes">Notes</label>
                <textarea 
                  id="notes" 
                  formControlName="notes" 
                  class="form-control"
                  rows="3"
                  placeholder="Additional notes (optional)"></textarea>
              </div>
            </div>
            
            <div *ngIf="selectedItem" class="stock-info">
              <h4>Current Stock Information</h4>
              <div class="info-grid">
                <div class="info-item">
                  <span class="label">Item:</span>
                  <span class="value">{{ selectedItem.name }}</span>
                </div>
                <div class="info-item">
                  <span class="label">SKU:</span>
                  <span class="value">{{ selectedItem.sku }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Current Stock:</span>
                  <span class="value">{{ selectedItem.current_stock }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Minimum Stock:</span>
                  <span class="value">{{ selectedItem.minimum_stock }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Maximum Stock:</span>
                  <span class="value">{{ selectedItem.maximum_stock }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Unit:</span>
                  <span class="value">{{ selectedItem.unit_of_measure || 'pieces' }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" routerLink="/stock">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="adjustmentForm.invalid || isLoading">
              {{ isLoading ? 'Processing...' : 'Adjust Stock' }}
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
    .stock-adjustment-container {
      padding: 20px;
      max-width: 800px;
      margin: 0 auto;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .header h1 {
      margin: 0;
      color: #333;
    }
    
    .form-container {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 30px;
    }
    
    .adjustment-form {
      display: flex;
      flex-direction: column;
      gap: 30px;
    }
    
    .form-section {
      border-bottom: 1px solid #eee;
      padding-bottom: 20px;
    }
    
    .form-section:last-of-type {
      border-bottom: none;
    }
    
    .form-section h3 {
      margin: 0 0 20px 0;
      color: #333;
      font-size: 18px;
    }
    
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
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
      min-height: 80px;
    }
    
    .stock-info {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 20px;
      margin-top: 20px;
    }
    
    .stock-info h4 {
      margin: 0 0 15px 0;
      color: #333;
    }
    
    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
    }
    
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    
    .info-item .label {
      font-weight: 500;
      color: #666;
      font-size: 14px;
    }
    
    .info-item .value {
      color: #333;
      font-size: 16px;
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
      
      .form-row {
        grid-template-columns: 1fr;
      }
      
      .form-actions {
        flex-direction: column;
      }
      
      .btn {
        width: 100%;
      }
      
      .info-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class StockAdjustmentComponent implements OnInit {
  adjustmentForm: FormGroup;
  items: any[] = [];
  selectedItem: any = null;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.adjustmentForm = this.fb.group({
      item_id: ['', [Validators.required]],
      movement_type: ['', [Validators.required]],
      quantity: [0, [Validators.required, Validators.min(1)]],
      reason: [''],
      reference_number: [''],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.loadItems();
    
    // Watch for item selection changes
    this.adjustmentForm.get('item_id')?.valueChanges.subscribe(itemId => {
      this.selectedItem = this.items.find(item => item.id === itemId);
    });
  }

  loadItems(): void {
    this.http.get<any>('http://localhost:3000/api/items').subscribe({
      next: (response) => {
        this.items = response.items || [];
      },
      error: (error) => {
        console.error('Error loading items:', error);
        this.errorMessage = 'Failed to load items. Please try again.';
      }
    });
  }

  onSubmit(): void {
    if (this.adjustmentForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formData = this.adjustmentForm.value;
      
      // Convert quantity to number
      formData.quantity = Number(formData.quantity);

      this.http.post('http://localhost:3000/api/stock/adjust', formData).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          this.successMessage = `Stock adjusted successfully! New stock level: ${response.new_stock}`;
          
          // Reset form
          this.adjustmentForm.reset();
          this.selectedItem = null;
          
          // Redirect after a short delay
          setTimeout(() => {
            this.router.navigate(['/stock']);
          }, 2000);
        },
        error: (error: any) => {
          this.isLoading = false;
          console.error('Error adjusting stock:', error);
          this.errorMessage = error.error?.message || 'Failed to adjust stock. Please try again.';
        }
      });
    }
  }
}