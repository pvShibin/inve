import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-stock-movements',
  template: `
    <div class="stock-movements-container">
      <div class="header">
        <h1>Stock Movements</h1>
        <button routerLink="/stock/adjust" class="btn btn-primary">Stock Adjustment</button>
      </div>

      <div class="filters">
        <input type="text" placeholder="Search by item name or SKU..." [(ngModel)]="searchTerm" (input)="onSearchChange()">
        <select [(ngModel)]="selectedMovementType" (change)="onMovementTypeChange()">
          <option value="">All Movement Types</option>
          <option value="in">Stock In</option>
          <option value="out">Stock Out</option>
          <option value="adjustment">Adjustment</option>
          <option value="transfer">Transfer</option>
        </select>
        <input type="date" [(ngModel)]="dateFrom" (change)="onDateChange()" placeholder="From Date">
        <input type="date" [(ngModel)]="dateTo" (change)="onDateChange()" placeholder="To Date">
      </div>

      <div *ngIf="isLoading" class="loading">Loading stock movements...</div>
      <div *ngIf="errorMessage" class="error">{{ errorMessage }}</div>

      <div *ngIf="!isLoading && !errorMessage && movements.length === 0" class="no-data">
        <p>No stock movements found.</p>
      </div>

      <div *ngIf="!isLoading && !errorMessage && movements.length > 0" class="movements-table">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Item</th>
              <th>SKU</th>
              <th>Type</th>
              <th>Quantity</th>
              <th>Previous Stock</th>
              <th>New Stock</th>
              <th>Reason</th>
              <th>Reference</th>
              <th>Created By</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let movement of movements">
              <td>{{ movement.created_at | date:'short' }}</td>
              <td>{{ movement.item_name }}</td>
              <td>{{ movement.item_sku }}</td>
              <td>
                <span class="movement-type" [class]="'type-' + movement.movement_type">
                  {{ getMovementTypeLabel(movement.movement_type) }}
                </span>
              </td>
              <td [class]="movement.movement_type === 'in' ? 'positive' : 'negative'">
                {{ movement.movement_type === 'in' ? '+' : '-' }}{{ movement.quantity }}
              </td>
              <td>{{ movement.previous_stock }}</td>
              <td>{{ movement.new_stock }}</td>
              <td>{{ movement.reason || '-' }}</td>
              <td>{{ movement.reference_number || '-' }}</td>
              <td>{{ movement.created_by_name }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!isLoading && !errorMessage && pagination.pages > 1" class="pagination">
        <button [disabled]="pagination.page === 1" (click)="goToPage(pagination.page - 1)">Previous</button>
        <span>Page {{ pagination.page }} of {{ pagination.pages }} ({{ pagination.total }} total movements)</span>
        <button [disabled]="pagination.page === pagination.pages" (click)="goToPage(pagination.page + 1)">Next</button>
      </div>
    </div>
  `,
  styles: [`
    .stock-movements-container {
      padding: 20px;
      max-width: 1400px;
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
    
    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
    }
    
    .btn-primary {
      background-color: #3f51b5;
      color: white;
    }
    
    .btn-primary:hover {
      background-color: #303f9f;
    }
    
    .filters {
      display: flex;
      gap: 15px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    
    .filters input, .filters select {
      padding: 8px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
    
    .filters input:first-child {
      flex: 1;
      min-width: 200px;
    }
    
    .loading, .error, .no-data {
      text-align: center;
      padding: 40px;
    }
    
    .error {
      color: #dc3545;
      background: #f8d7da;
      border: 1px solid #f5c6cb;
      border-radius: 4px;
    }
    
    .movements-table {
      overflow-x: auto;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #eee;
    }
    
    th {
      background: #f8f9fa;
      font-weight: 600;
      color: #333;
    }
    
    tr:hover {
      background: #f8f9fa;
    }
    
    .movement-type {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .type-in {
      background: #d4edda;
      color: #155724;
    }
    
    .type-out {
      background: #f8d7da;
      color: #721c24;
    }
    
    .type-adjustment {
      background: #fff3cd;
      color: #856404;
    }
    
    .type-transfer {
      background: #d1ecf1;
      color: #0c5460;
    }
    
    .positive {
      color: #28a745;
      font-weight: 500;
    }
    
    .negative {
      color: #dc3545;
      font-weight: 500;
    }
    
    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 15px;
      margin-top: 20px;
    }
    
    .pagination button {
      padding: 8px 16px;
      border: 1px solid #ddd;
      background: white;
      border-radius: 4px;
      cursor: pointer;
    }
    
    .pagination button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .pagination button:hover:not(:disabled) {
      background: #f8f9fa;
    }
    
    @media (max-width: 768px) {
      .filters {
        flex-direction: column;
      }
      
      .filters input, .filters select {
        width: 100%;
      }
      
      .header {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }
    }
  `]
})
export class StockMovementsComponent implements OnInit {
  movements: any[] = [];
  isLoading = false;
  errorMessage = '';
  searchTerm = '';
  selectedMovementType = '';
  dateFrom = '';
  dateTo = '';
  
  pagination = {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  };

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.loadMovements();
  }

  loadMovements(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    const params = new URLSearchParams();
    params.set('page', this.pagination.page.toString());
    params.set('limit', this.pagination.limit.toString());
    
    if (this.searchTerm) params.set('search', this.searchTerm);
    if (this.selectedMovementType) params.set('movement_type', this.selectedMovementType);
    if (this.dateFrom) params.set('date_from', this.dateFrom);
    if (this.dateTo) params.set('date_to', this.dateTo);

    const url = `http://localhost:3000/api/stock/movements?${params.toString()}`;

    this.http.get<any>(url).subscribe({
      next: (response) => {
        this.movements = response.movements || [];
        this.pagination = {
          page: response.pagination?.page || 1,
          limit: response.pagination?.limit || 20,
          total: response.pagination?.total || 0,
          pages: response.pagination?.pages || 0
        };
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading stock movements:', error);
        this.errorMessage = error.error?.message || 'Failed to load stock movements. Please try again.';
        this.isLoading = false;
      }
    });
  }

  onSearchChange(): void {
    this.pagination.page = 1;
    this.loadMovements();
  }

  onMovementTypeChange(): void {
    this.pagination.page = 1;
    this.loadMovements();
  }

  onDateChange(): void {
    this.pagination.page = 1;
    this.loadMovements();
  }

  goToPage(page: number): void {
    this.pagination.page = page;
    this.loadMovements();
  }

  getMovementTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      'in': 'Stock In',
      'out': 'Stock Out',
      'adjustment': 'Adjustment',
      'transfer': 'Transfer'
    };
    return labels[type] || type;
  }
}