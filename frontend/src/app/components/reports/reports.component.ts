import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-reports',
  template: `
    <div class="reports-container">
      <div class="header">
        <h1>Reports & Analytics</h1>
        <div class="report-controls">
          <div class="monthly-report-controls">
            <select [(ngModel)]="selectedYear" (change)="loadMonthlyReport()">
              <option *ngFor="let year of years" [value]="year">{{ year }}</option>
            </select>
            <select [(ngModel)]="selectedMonth" (change)="loadMonthlyReport()">
              <option *ngFor="let month of months; let i = index" [value]="i + 1">{{ month }}</option>
            </select>
            <button class="btn btn-primary" (click)="loadMonthlyReport()" [disabled]="monthlyLoading">
              {{ monthlyLoading ? 'Loading...' : 'Load Monthly Report' }}
            </button>
          </div>
          <div class="download-controls">
            <button class="btn btn-secondary" (click)="downloadReport('inventory-summary', 'pdf')" [disabled]="!inventorySummary">
              📄 Download Summary PDF
            </button>
            <button class="btn btn-secondary" (click)="downloadReport('low-stock', 'excel')" [disabled]="lowStockItems.length === 0">
              📊 Download Low Stock Excel
            </button>
            <button class="btn btn-secondary" (click)="downloadReport('top-items', 'excel')" [disabled]="topItems.length === 0">
              📈 Download Top Items Excel
            </button>
            <button class="btn btn-secondary" (click)="downloadReport('monthly', 'pdf')" [disabled]="!monthlyReport">
              📅 Download Monthly PDF
            </button>
          </div>
        </div>
      </div>
      
      <!-- Monthly Report Section -->
      <div class="report-section" *ngIf="monthlyReport">
        <h2>Monthly Report - {{ monthlyReport.period }}</h2>
        <div *ngIf="monthlyError" class="error">{{ monthlyError }}</div>
        
        <!-- Monthly Summary Cards -->
        <div class="monthly-summary-cards">
          <div class="summary-card">
            <div class="card-icon">📦</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.total_items }}</h3>
              <p>Total Items</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">💰</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.total_value | currency }}</h3>
              <p>Total Value</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">📊</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.stock_movements }}</h3>
              <p>Stock Movements</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">📈</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.stock_in }}</h3>
              <p>Stock In</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">📉</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.stock_out }}</h3>
              <p>Stock Out</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">➕</div>
            <div class="card-text">
              <h3>{{ monthlyReport.summary.new_items }}</h3>
              <p>New Items</p>
            </div>
          </div>
        </div>

        <!-- Trends -->
        <div class="trends-section" *ngIf="monthlyReport.trends">
          <h3>Trends</h3>
          <div class="trends-grid">
            <div class="trend-item">
              <span class="trend-label">Stock Growth:</span>
              <span class="trend-value" [class.positive]="monthlyReport.trends.stock_growth > 0" [class.negative]="monthlyReport.trends.stock_growth < 0">
                {{ monthlyReport.trends.stock_growth > 0 ? '+' : '' }}{{ monthlyReport.trends.stock_growth }}%
              </span>
            </div>
            <div class="trend-item">
              <span class="trend-label">Value Growth:</span>
              <span class="trend-value" [class.positive]="monthlyReport.trends.value_growth > 0" [class.negative]="monthlyReport.trends.value_growth < 0">
                {{ monthlyReport.trends.value_growth > 0 ? '+' : '' }}{{ monthlyReport.trends.value_growth }}%
              </span>
            </div>
            <div class="trend-item">
              <span class="trend-label">Movement Trend:</span>
              <span class="trend-value" [class.positive]="monthlyReport.trends.movement_trend === 'increasing'" [class.negative]="monthlyReport.trends.movement_trend === 'decreasing'">
                {{ monthlyReport.trends.movement_trend | titlecase }}
              </span>
            </div>
          </div>
        </div>

        <!-- Top Movements -->
        <div class="top-movements-section" *ngIf="monthlyReport.top_movements?.length > 0">
          <h3>Top Items by Movement Activity</h3>
          <div class="items-table">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>SKU</th>
                  <th>Total Movements</th>
                  <th>Net Change</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let movement of monthlyReport.top_movements">
                  <td>{{ movement.item_name }}</td>
                  <td>{{ movement.item_sku }}</td>
                  <td>{{ movement.total_movements }}</td>
                  <td [class.positive]="movement.net_change > 0" [class.negative]="movement.net_change < 0">
                    {{ movement.net_change > 0 ? '+' : '' }}{{ movement.net_change }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <!-- Inventory Summary -->
      <div class="report-section">
        <h2>Inventory Summary</h2>
        <div *ngIf="summaryLoading" class="loading">Loading summary...</div>
        <div *ngIf="summaryError" class="error">{{ summaryError }}</div>
        <div *ngIf="!summaryLoading && !summaryError && inventorySummary" class="summary-cards">
          <div class="summary-card">
            <div class="card-icon">📦</div>
            <div class="card-text">
              <h3>{{ inventorySummary.total_items }}</h3>
              <p>Total Items</p>
            </div>
          </div>
          <div class="summary-card">
            <div class="card-icon">💰</div>
            <div class="card-text">
              <h3>{{ inventorySummary.total_value | currency }}</h3>
              <p>Total Value</p>
            </div>
          </div>
          <div class="summary-card warning">
            <div class="card-icon">⚠️</div>
            <div class="card-text">
              <h3>{{ inventorySummary.low_stock_items }}</h3>
              <p>Low Stock Items</p>
            </div>
          </div>
          <div class="summary-card danger">
            <div class="card-icon">❌</div>
            <div class="card-text">
              <h3>{{ inventorySummary.out_of_stock_items }}</h3>
              <p>Out of Stock</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Category Breakdown -->
      <div class="report-section" *ngIf="inventorySummary?.categories?.length > 0">
        <h2>Category Breakdown</h2>
        <div class="category-breakdown">
          <div *ngFor="let category of inventorySummary.categories" class="category-item">
            <div class="category-name">{{ category.category_name }}</div>
            <div class="category-stats">
              <span class="item-count">{{ category.item_count }} items</span>
              <span class="total-value">{{ category.total_value | currency }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Low Stock Items -->
      <div class="report-section">
        <h2>Low Stock Alert</h2>
        <div *ngIf="lowStockLoading" class="loading">Loading low stock items...</div>
        <div *ngIf="lowStockError" class="error">{{ lowStockError }}</div>
        <div *ngIf="!lowStockLoading && !lowStockError && lowStockItems.length === 0" class="no-data">
          <p>No low stock items found.</p>
        </div>
        <div *ngIf="!lowStockLoading && !lowStockError && lowStockItems.length > 0" class="items-table">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Minimum Stock</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Days Remaining</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of lowStockItems">
                <td>{{ item.name }}</td>
                <td>{{ item.sku }}</td>
                <td class="stock-critical">{{ item.current_stock }}</td>
                <td>{{ item.minimum_stock }}</td>
                <td>{{ item.category_name }}</td>
                <td>{{ item.supplier }}</td>
                <td class="days-critical">{{ item.days_remaining }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Top Items by Value -->
      <div class="report-section">
        <h2>Top Items by Value</h2>
        <div *ngIf="topItemsLoading" class="loading">Loading top items...</div>
        <div *ngIf="topItemsError" class="error">{{ topItemsError }}</div>
        <div *ngIf="!topItemsLoading && !topItemsError && topItems.length === 0" class="no-data">
          <p>No items found.</p>
        </div>
        <div *ngIf="!topItemsLoading && !topItemsError && topItems.length > 0" class="items-table">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Cost Price</th>
                <th>Total Value</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of topItems">
                <td>{{ item.name }}</td>
                <td>{{ item.sku }}</td>
                <td>{{ item.current_stock }}</td>
                <td>{{ item.cost_price | currency }}</td>
                <td class="value-high">{{ item.total_value | currency }}</td>
                <td>{{ item.category_name }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="report-section">
        <h2>Recent Activity</h2>
        <div *ngIf="recentActivityLoading" class="loading">Loading recent activity...</div>
        <div *ngIf="recentActivityError" class="error">{{ recentActivityError }}</div>
        <div *ngIf="!recentActivityLoading && !recentActivityError && recentActivity.length === 0" class="no-data">
          <p>No recent activity found.</p>
        </div>
        <div *ngIf="!recentActivityLoading && !recentActivityError && recentActivity.length > 0" class="activity-list">
          <div *ngFor="let activity of recentActivity" class="activity-item">
            <div class="activity-icon">{{ activity.icon }}</div>
            <div class="activity-content">
              <p>{{ activity.message }}</p>
              <small>{{ activity.timestamp | date:'short' }} - {{ activity.user_name }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reports-container {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 30px;
      flex-wrap: wrap;
      gap: 20px;
    }
    
    .header h1 {
      margin: 0;
      color: #333;
    }
    
    .report-controls {
      display: flex;
      flex-direction: column;
      gap: 15px;
      align-items: flex-end;
    }
    
    .monthly-report-controls {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    
    .download-controls {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    
    .monthly-report-controls select {
      padding: 8px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      background: white;
    }
    
    .btn {
      padding: 10px 16px;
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
    
    .btn-primary:hover:not(:disabled) {
      background-color: #303f9f;
    }
    
    .btn-secondary {
      background-color: #f5f5f5;
      color: #333;
      border: 1px solid #ddd;
    }
    
    .btn-secondary:hover:not(:disabled) {
      background-color: #e0e0e0;
    }
    
    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .report-section {
      margin-bottom: 40px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 20px;
    }
    
    .report-section h2 {
      margin: 0 0 20px 0;
      color: #333;
      border-bottom: 2px solid #f0f0f0;
      padding-bottom: 10px;
    }
    
    .summary-cards, .monthly-summary-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 20px;
    }
    
    .summary-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 15px;
    }
    
    .summary-card.warning {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }
    
    .summary-card.danger {
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
    }
    
    .card-icon {
      font-size: 32px;
    }
    
    .card-text h3 {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
    }
    
    .card-text p {
      margin: 0;
      opacity: 0.9;
    }
    
    .trends-section {
      margin: 20px 0;
      padding: 20px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    
    .trends-section h3 {
      margin: 0 0 15px 0;
      color: #333;
    }
    
    .trends-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
    }
    
    .trend-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px;
      background: white;
      border-radius: 4px;
    }
    
    .trend-label {
      font-weight: 500;
      color: #666;
    }
    
    .trend-value {
      font-weight: 600;
    }
    
    .trend-value.positive {
      color: #28a745;
    }
    
    .trend-value.negative {
      color: #dc3545;
    }
    
    .top-movements-section {
      margin-top: 20px;
    }
    
    .top-movements-section h3 {
      margin: 0 0 15px 0;
      color: #333;
    }
    
    .category-breakdown {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 15px;
    }
    
    .category-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 6px;
      border-left: 4px solid #3f51b5;
    }
    
    .category-name {
      font-weight: 500;
      color: #333;
    }
    
    .category-stats {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      font-size: 0.9rem;
    }
    
    .item-count {
      color: #666;
    }
    
    .total-value {
      color: #28a745;
      font-weight: 500;
    }
    
    .items-table {
      overflow-x: auto;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      background: white;
      border-radius: 8px;
      overflow: hidden;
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
    
    .stock-critical {
      color: #dc3545;
      font-weight: 500;
    }
    
    .days-critical {
      color: #dc3545;
      font-weight: 500;
    }
    
    .value-high {
      color: #28a745;
      font-weight: 500;
    }
    
    .positive {
      color: #28a745;
      font-weight: 500;
    }
    
    .negative {
      color: #dc3545;
      font-weight: 500;
    }
    
    .activity-list {
      max-height: 400px;
      overflow-y: auto;
    }
    
    .activity-item {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 10px 0;
      border-bottom: 1px solid #eee;
    }
    
    .activity-item:last-child {
      border-bottom: none;
    }
    
    .activity-icon {
      font-size: 20px;
    }
    
    .activity-content p {
      margin: 0;
      color: #333;
    }
    
    .activity-content small {
      color: #666;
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
    
    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        align-items: stretch;
      }
      
      .report-controls {
        align-items: stretch;
      }
      
      .monthly-report-controls {
        flex-direction: column;
        gap: 10px;
      }
      
      .download-controls {
        flex-direction: column;
      }
      
      .summary-cards, .monthly-summary-cards {
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      }
      
      .trends-grid {
        grid-template-columns: 1fr;
      }
      
      .category-breakdown {
        grid-template-columns: 1fr;
      }
      
      .category-item {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      
      .category-stats {
        align-items: flex-start;
      }
    }
  `]
})
export class ReportsComponent implements OnInit {
  inventorySummary: any = null;
  lowStockItems: any[] = [];
  topItems: any[] = [];
  recentActivity: any[] = [];
  monthlyReport: any = null;
  
  // Monthly report controls
  selectedYear = new Date().getFullYear();
  selectedMonth = new Date().getMonth() + 1;
  years: number[] = [];
  months = ['January', 'February', 'March', 'April', 'May', 'June',
           'July', 'August', 'September', 'October', 'November', 'December'];
  
  summaryLoading = false;
  lowStockLoading = false;
  topItemsLoading = false;
  recentActivityLoading = false;
  monthlyLoading = false;
  
  summaryError = '';
  lowStockError = '';
  topItemsError = '';
  recentActivityError = '';
  monthlyError = '';

  constructor(private http: HttpClient) {
    // Generate years array (current year ± 2)
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 2; i++) {
      this.years.push(i);
    }
  }

  ngOnInit(): void {
    this.loadInventorySummary();
    this.loadLowStockItems();
    this.loadTopItems();
    this.loadRecentActivity();
  }

  loadInventorySummary(): void {
    this.summaryLoading = true;
    this.summaryError = '';
    
    this.http.get('http://localhost:3000/api/reports/inventory-summary').subscribe({
      next: (data) => {
        this.inventorySummary = data;
        this.summaryLoading = false;
      },
      error: (error) => {
        console.error('Error loading inventory summary:', error);
        this.summaryError = error.error?.message || 'Failed to load inventory summary.';
        this.summaryLoading = false;
      }
    });
  }

  loadLowStockItems(): void {
    this.lowStockLoading = true;
    this.lowStockError = '';
    
    this.http.get<any[]>('http://localhost:3000/api/reports/low-stock').subscribe({
      next: (data) => {
        this.lowStockItems = data;
        this.lowStockLoading = false;
      },
      error: (error) => {
        console.error('Error loading low stock items:', error);
        this.lowStockError = error.error?.message || 'Failed to load low stock items.';
        this.lowStockLoading = false;
      }
    });
  }

  loadTopItems(): void {
    this.topItemsLoading = true;
    this.topItemsError = '';
    
    this.http.get<any[]>('http://localhost:3000/api/reports/top-items').subscribe({
      next: (data) => {
        this.topItems = data;
        this.topItemsLoading = false;
      },
      error: (error) => {
        console.error('Error loading top items:', error);
        this.topItemsError = error.error?.message || 'Failed to load top items.';
        this.topItemsLoading = false;
      }
    });
  }

  loadRecentActivity(): void {
    this.recentActivityLoading = true;
    this.recentActivityError = '';
    
    this.http.get<any[]>('http://localhost:3000/api/reports/recent-activity?limit=10').subscribe({
      next: (data) => {
        this.recentActivity = data;
        this.recentActivityLoading = false;
      },
      error: (error) => {
        console.error('Error loading recent activity:', error);
        this.recentActivityError = error.error?.message || 'Failed to load recent activity.';
        this.recentActivityLoading = false;
      }
    });
  }

  loadMonthlyReport(): void {
    this.monthlyLoading = true;
    this.monthlyError = '';
    
    const url = `http://localhost:3000/api/reports/monthly?year=${this.selectedYear}&month=${this.selectedMonth}`;
    
    this.http.get(url).subscribe({
      next: (data) => {
        this.monthlyReport = data;
        this.monthlyLoading = false;
      },
      error: (error) => {
        console.error('Error loading monthly report:', error);
        this.monthlyError = error.error?.message || 'Failed to load monthly report.';
        this.monthlyLoading = false;
      }
    });
  }

  downloadReport(reportType: string, format: string): void {
    let data: any;
    let filename: string;
    let mimeType: string;
    
    switch (reportType) {
      case 'inventory-summary':
        data = this.inventorySummary;
        filename = `inventory-summary-${new Date().toISOString().split('T')[0]}`;
        break;
      case 'low-stock':
        data = this.lowStockItems;
        filename = `low-stock-items-${new Date().toISOString().split('T')[0]}`;
        break;
      case 'top-items':
        data = this.topItems;
        filename = `top-items-${new Date().toISOString().split('T')[0]}`;
        break;
      case 'monthly':
        data = this.monthlyReport;
        filename = `monthly-report-${this.monthlyReport?.period?.replace(' ', '-').toLowerCase()}`;
        break;
      default:
        console.error('Unknown report type:', reportType);
        return;
    }
    
    if (!data) {
      console.error('No data available for download');
      return;
    }
    
    if (format === 'pdf') {
      this.downloadAsPDF(data, filename, reportType);
    } else if (format === 'excel') {
      this.downloadAsExcel(data, filename, reportType);
    }
  }

  private downloadAsPDF(data: any, filename: string, reportType: string): void {
    // Simple PDF generation using browser's print functionality
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    let html = this.generateReportHTML(data, reportType);
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${filename}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; border-bottom: 2px solid #333; }
          h2 { color: #666; margin-top: 30px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .summary-card { display: inline-block; margin: 10px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
          .card-value { font-size: 24px; font-weight: bold; color: #333; }
          .card-label { color: #666; }
        </style>
      </head>
      <body>
        ${html}
      </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.print();
  }

  private downloadAsExcel(data: any, filename: string, reportType: string): void {
    let csvContent = '';
    
    switch (reportType) {
      case 'inventory-summary':
        csvContent = this.generateInventorySummaryCSV(data);
        break;
      case 'low-stock':
        csvContent = this.generateLowStockCSV(data);
        break;
      case 'top-items':
        csvContent = this.generateTopItemsCSV(data);
        break;
      case 'monthly':
        csvContent = this.generateMonthlyReportCSV(data);
        break;
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  private generateReportHTML(data: any, reportType: string): string {
    const currentDate = new Date().toLocaleDateString();
    let html = `<h1>Inventory Management Report</h1><p>Generated on: ${currentDate}</p>`;
    
    switch (reportType) {
      case 'inventory-summary':
        html += `
          <h2>Inventory Summary</h2>
          <div class="summary-card">
            <div class="card-value">${data.total_items}</div>
            <div class="card-label">Total Items</div>
          </div>
          <div class="summary-card">
            <div class="card-value">$${data.total_value?.toFixed(2)}</div>
            <div class="card-label">Total Value</div>
          </div>
          <div class="summary-card">
            <div class="card-value">${data.low_stock_items}</div>
            <div class="card-label">Low Stock Items</div>
          </div>
          <div class="summary-card">
            <div class="card-value">${data.out_of_stock_items}</div>
            <div class="card-label">Out of Stock</div>
          </div>
        `;
        break;
      case 'low-stock':
        html += '<h2>Low Stock Items</h2><table><tr><th>Item</th><th>SKU</th><th>Current Stock</th><th>Minimum Stock</th><th>Category</th><th>Supplier</th></tr>';
        data.forEach((item: any) => {
          html += `<tr><td>${item.name}</td><td>${item.sku}</td><td>${item.current_stock}</td><td>${item.minimum_stock}</td><td>${item.category_name}</td><td>${item.supplier}</td></tr>`;
        });
        html += '</table>';
        break;
      case 'top-items':
        html += '<h2>Top Items by Value</h2><table><tr><th>Item</th><th>SKU</th><th>Current Stock</th><th>Cost Price</th><th>Total Value</th><th>Category</th></tr>';
        data.forEach((item: any) => {
          html += `<tr><td>${item.name}</td><td>${item.sku}</td><td>${item.current_stock}</td><td>$${item.cost_price?.toFixed(2)}</td><td>$${item.total_value?.toFixed(2)}</td><td>${item.category_name}</td></tr>`;
        });
        html += '</table>';
        break;
      case 'monthly':
        html += `
          <h2>Monthly Report - ${data.period}</h2>
          <div class="summary-card">
            <div class="card-value">${data.summary.total_items}</div>
            <div class="card-label">Total Items</div>
          </div>
          <div class="summary-card">
            <div class="card-value">$${data.summary.total_value?.toFixed(2)}</div>
            <div class="card-label">Total Value</div>
          </div>
          <div class="summary-card">
            <div class="card-value">${data.summary.stock_movements}</div>
            <div class="card-label">Stock Movements</div>
          </div>
        `;
        break;
    }
    
    return html;
  }

  private generateInventorySummaryCSV(data: any): string {
    let csv = 'Metric,Value\n';
    csv += `Total Items,${data.total_items}\n`;
    csv += `Total Value,${data.total_value}\n`;
    csv += `Low Stock Items,${data.low_stock_items}\n`;
    csv += `Out of Stock Items,${data.out_of_stock_items}\n`;
    return csv;
  }

  private generateLowStockCSV(data: any[]): string {
    let csv = 'Item Name,SKU,Current Stock,Minimum Stock,Category,Supplier,Days Remaining\n';
    data.forEach(item => {
      csv += `"${item.name}","${item.sku}",${item.current_stock},${item.minimum_stock},"${item.category_name}","${item.supplier}",${item.days_remaining}\n`;
    });
    return csv;
  }

  private generateTopItemsCSV(data: any[]): string {
    let csv = 'Item Name,SKU,Current Stock,Cost Price,Total Value,Category\n';
    data.forEach(item => {
      csv += `"${item.name}","${item.sku}",${item.current_stock},${item.cost_price},${item.total_value},"${item.category_name}"\n`;
    });
    return csv;
  }

  private generateMonthlyReportCSV(data: any): string {
    let csv = 'Metric,Value\n';
    csv += `Period,${data.period}\n`;
    csv += `Total Items,${data.summary.total_items}\n`;
    csv += `Total Value,${data.summary.total_value}\n`;
    csv += `Stock Movements,${data.summary.stock_movements}\n`;
    csv += `Stock In,${data.summary.stock_in}\n`;
    csv += `Stock Out,${data.summary.stock_out}\n`;
    csv += `New Items,${data.summary.new_items}\n`;
    csv += `Low Stock Alerts,${data.summary.low_stock_alerts}\n`;
    csv += `Stock Growth,${data.trends.stock_growth}%\n`;
    csv += `Value Growth,${data.trends.value_growth}%\n`;
    csv += `Movement Trend,${data.trends.movement_trend}\n`;
    return csv;
  }
}