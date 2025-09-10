import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-alerts-list',
  template: `
    <div class="alerts-container">
      <div class="header">
        <h1>Alerts & Notifications</h1>
        <div class="header-actions">
          <div class="alert-generation">
            <select [(ngModel)]="selectedAlertType" (change)="onAlertTypeChange()">
              <option value="low_stock">Low Stock Alerts</option>
              <option value="out_of_stock">Out of Stock Alerts</option>
              <option value="overstock">Overstock Alerts</option>
              <option value="expiry">Expiry Alerts</option>
            </select>
            <button class="btn btn-secondary" (click)="generateAlerts()" [disabled]="isGeneratingAlerts">
              {{ isGeneratingAlerts ? 'Generating...' : getGenerateButtonLabel() }}
            </button>
          </div>
          <button class="btn btn-primary" (click)="markAllAsRead()" [disabled]="alerts.length === 0 || allAlertsRead">
            Mark All as Read
          </button>
        </div>
      </div>

      <!-- Alert Statistics -->
      <div class="alert-stats" *ngIf="alertStats">
        <div class="stat-card">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ alertStats.total_alerts }}</h3>
            <p>Total Alerts</p>
          </div>
        </div>
        <div class="stat-card unread">
          <div class="stat-icon">🔔</div>
          <div class="stat-content">
            <h3>{{ alertStats.unread_alerts }}</h3>
            <p>Unread Alerts</p>
          </div>
        </div>
        <div class="stat-card critical" *ngIf="alertStats.alerts_by_priority?.critical > 0">
          <div class="stat-icon">🚨</div>
          <div class="stat-content">
            <h3>{{ alertStats.alerts_by_priority?.critical || 0 }}</h3>
            <p>Critical Alerts</p>
          </div>
        </div>
        <div class="stat-card high" *ngIf="alertStats.alerts_by_priority?.high > 0">
          <div class="stat-icon">⚠️</div>
          <div class="stat-content">
            <h3>{{ alertStats.alerts_by_priority?.high || 0 }}</h3>
            <p>High Priority</p>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters">
        <select [(ngModel)]="selectedFilter" (change)="loadAlerts()">
          <option value="">All Alerts</option>
          <option value="unread">Unread Only</option>
        </select>
        <select [(ngModel)]="selectedPriority" (change)="loadAlerts()">
          <option value="">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <!-- Loading and Error States -->
      <div *ngIf="isLoading" class="loading">Loading alerts...</div>
      <div *ngIf="errorMessage" class="error">{{ errorMessage }}</div>

      <!-- No Alerts Message -->
      <div *ngIf="!isLoading && !errorMessage && alerts.length === 0" class="no-alerts">
        <div class="no-alerts-icon">🔔</div>
        <h3>No Alerts Found</h3>
        <p>There are currently no alerts in the system.</p>
        <p>Use the dropdown above to generate alerts for different types of inventory issues.</p>
      </div>

      <!-- Alerts List -->
      <div *ngIf="!isLoading && !errorMessage && alerts.length > 0" class="alerts-list">
        <div *ngFor="let alert of alerts" class="alert-item" [class.unread]="!alert.is_read" [class.priority-critical]="alert.priority === 'critical'" [class.priority-high]="alert.priority === 'high'">
          <div class="alert-icon">
            <span *ngIf="alert.alert_type === 'low_stock'">⚠️</span>
            <span *ngIf="alert.alert_type === 'out_of_stock'">❌</span>
            <span *ngIf="alert.alert_type === 'overstock'">📈</span>
            <span *ngIf="alert.alert_type === 'expiry'">⏰</span>
          </div>
          <div class="alert-content">
            <div class="alert-header">
              <h4>{{ getAlertTypeLabel(alert.alert_type) }}</h4>
              <div class="alert-meta">
                <span class="priority-badge" [class]="'priority-' + alert.priority">{{ alert.priority }}</span>
                <span class="alert-date">{{ alert.created_at | date:'short' }}</span>
              </div>
            </div>
            <p class="alert-message">{{ alert.message }}</p>
            <div class="alert-actions">
              <button *ngIf="!alert.is_read" class="btn btn-sm btn-secondary" (click)="markAsRead(alert.id)">
                Mark as Read
              </button>
              <button class="btn btn-sm btn-danger" (click)="deleteAlert(alert.id)">
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div *ngIf="!isLoading && !errorMessage && pagination.pages > 1" class="pagination">
        <button [disabled]="pagination.page === 1" (click)="goToPage(pagination.page - 1)">Previous</button>
        <span>Page {{ pagination.page }} of {{ pagination.pages }} ({{ pagination.total }} total alerts)</span>
        <button [disabled]="pagination.page === pagination.pages" (click)="goToPage(pagination.page + 1)">Next</button>
      </div>
    </div>
  `,
  styles: [`
    .alerts-container {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
      background-color: var(--background-color);
      color: var(--text-color);
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }
    
    .header h1 {
      margin: 0;
      color: var(--text-color);
      font-size: 2rem;
      font-weight: 600;
    }
    
    .header-actions {
      display: flex;
      gap: 15px;
    }
    
    .alert-generation {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    
    .alert-generation select {
      padding: 8px 12px;
      border: 1px solid var(--border-color);
      border-radius: 4px;
      background: var(--background-color);
      color: var(--text-color);
    }
    
    .alert-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 15px;
    }
    
    .stat-card.unread {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }
    
    .stat-card.critical {
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
    }
    
    .stat-card.high {
      background: linear-gradient(135deg, #ffa726 0%, #ff9800 100%);
    }
    
    .stat-icon {
      font-size: 32px;
    }
    
    .stat-content h3 {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
    }
    
    .stat-content p {
      margin: 0;
      opacity: 0.9;
    }
    
    .filters {
      display: flex;
      gap: 15px;
      margin-bottom: 20px;
    }
    
    .alerts-list {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    .alert-item {
      background: var(--background-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: var(--shadow);
      padding: 20px;
      display: flex;
      gap: 15px;
      border-left: 4px solid var(--border-color);
    }
    
    .alert-item.unread {
      border-left-color: var(--primary-color);
      background: var(--secondary-color);
    }
    
    .alert-item.priority-critical {
      border-left-color: #dc3545;
      background: #fff5f5;
    }
    
    .alert-item.priority-high {
      border-left-color: #ff9800;
      background: #fff8f0;
    }
    
    .alert-icon {
      font-size: 24px;
      display: flex;
      align-items: center;
    }
    
    .alert-content {
      flex: 1;
    }
    
    .alert-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    
    .alert-header h4 {
      margin: 0;
      color: var(--text-color);
    }
    
    .alert-meta {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    
    .priority-badge {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      text-transform: uppercase;
    }
    
    .priority-critical {
      background: #dc3545;
      color: white;
    }
    
    .priority-high {
      background: #ff9800;
      color: white;
    }
    
    .priority-medium {
      background: #ffc107;
      color: #333;
    }
    
    .priority-low {
      background: #28a745;
      color: white;
    }
    
    .alert-date {
      color: var(--text-secondary);
      font-size: 0.9rem;
    }
    
    .alert-message {
      margin: 0 0 15px 0;
      color: var(--text-secondary);
      line-height: 1.4;
    }
    
    .alert-actions {
      display: flex;
      gap: 10px;
    }
    
    .btn {
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      transition: background-color 0.3s;
    }
    
    .btn-primary {
      background-color: var(--primary-color);
      color: white;
    }
    
    .btn-primary:hover:not(:disabled) {
      background-color: #303f9f;
    }
    
    .btn-secondary {
      background-color: var(--secondary-color);
      color: var(--text-color);
      border: 1px solid var(--border-color);
    }
    
    .btn-secondary:hover:not(:disabled) {
      background-color: var(--border-color);
    }
    
    .btn-danger {
      background-color: #dc3545;
      color: white;
    }
    
    .btn-danger:hover:not(:disabled) {
      background-color: #c82333;
    }
    
    .btn-sm {
      padding: 6px 12px;
      font-size: 12px;
    }
    
    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .no-alerts {
      text-align: center;
      padding: 60px 20px;
      background: var(--background-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    
    .no-alerts-icon {
      font-size: 64px;
      margin-bottom: 20px;
    }
    
    .no-alerts h3 {
      margin: 0 0 10px 0;
      color: var(--text-color);
    }
    
    .no-alerts p {
      margin: 0 0 20px 0;
      color: var(--text-secondary);
    }
    
    .loading, .error {
      text-align: center;
      padding: 40px;
    }
    
    .error {
      color: #dc3545;
      background: #f8d7da;
      border: 1px solid #f5c6cb;
      border-radius: 4px;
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
      border: 1px solid var(--border-color);
      background: var(--background-color);
      color: var(--text-color);
      border-radius: 4px;
      cursor: pointer;
    }
    
    .pagination button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .pagination button:hover:not(:disabled) {
      background: var(--secondary-color);
    }
    
    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }
      
      .header-actions {
        justify-content: center;
      }
      
      .alert-stats {
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      }
      
      .filters {
        flex-direction: column;
      }
      
      .alert-header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      
      .alert-meta {
        justify-content: space-between;
      }
    }
  `]
})
export class AlertsListComponent implements OnInit {
  alerts: any[] = [];
  alertStats: any = null;
  isLoading = false;
  isGeneratingAlerts = false;
  errorMessage = '';
  selectedFilter = '';
  selectedPriority = '';
  selectedAlertType = 'low_stock';
  
  pagination = {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadAlerts();
    this.loadAlertStats();
  }

  loadAlerts(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    const params = new URLSearchParams();
    params.set('page', this.pagination.page.toString());
    params.set('limit', this.pagination.limit.toString());
    
    if (this.selectedFilter === 'unread') {
      params.set('is_read', 'false');
    }
    
    if (this.selectedPriority) {
      params.set('priority', this.selectedPriority);
    }

    this.http.get<any>(`http://localhost:3000/api/alerts?${params.toString()}`).subscribe({
      next: (response) => {
        this.alerts = response.alerts || [];
        this.pagination = {
          page: response.pagination?.page || 1,
          limit: response.pagination?.limit || 20,
          total: response.pagination?.total || 0,
          pages: response.pagination?.pages || 0
        };
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading alerts:', error);
        this.errorMessage = error.error?.message || 'Failed to load alerts.';
        this.isLoading = false;
      }
    });
  }

  loadAlertStats(): void {
    this.http.get('http://localhost:3000/api/alerts/stats').subscribe({
      next: (data) => {
        this.alertStats = data;
      },
      error: (error) => {
        console.error('Error loading alert stats:', error);
      }
    });
  }

  markAsRead(alertId: string): void {
    this.http.put(`http://localhost:3000/api/alerts/${alertId}/read`, {}).subscribe({
      next: () => {
        this.loadAlerts();
        this.loadAlertStats();
      },
      error: (error) => {
        console.error('Error marking alert as read:', error);
        this.errorMessage = error.error?.message || 'Failed to mark alert as read.';
      }
    });
  }

  markAllAsRead(): void {
    this.http.put('http://localhost:3000/api/alerts/read-all', {}).subscribe({
      next: () => {
        this.loadAlerts();
        this.loadAlertStats();
      },
      error: (error) => {
        console.error('Error marking all alerts as read:', error);
        this.errorMessage = error.error?.message || 'Failed to mark all alerts as read.';
      }
    });
  }

  deleteAlert(alertId: string): void {
    if (confirm('Are you sure you want to delete this alert?')) {
      this.http.delete(`http://localhost:3000/api/alerts/${alertId}`).subscribe({
        next: () => {
          this.loadAlerts();
          this.loadAlertStats();
        },
        error: (error) => {
          console.error('Error deleting alert:', error);
          this.errorMessage = error.error?.message || 'Failed to delete alert.';
        }
      });
    }
  }

  generateLowStockAlerts(): void {
    this.isGeneratingAlerts = true;
    this.errorMessage = '';
    
    this.http.post<any>('http://localhost:3000/api/alerts/generate-low-stock', {}).subscribe({
      next: (response) => {
        this.loadAlerts();
        this.loadAlertStats();
        this.isGeneratingAlerts = false;
        // Show success message
        if (response && response.alerts_generated > 0) {
          this.errorMessage = `Successfully generated ${response.alerts_generated} alerts!`;
          setTimeout(() => this.errorMessage = '', 3000);
        } else {
          this.errorMessage = 'No new alerts were generated. All items are properly stocked.';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      },
      error: (error) => {
        console.error('Error generating alerts:', error);
        this.errorMessage = error.error?.message || 'Failed to generate alerts.';
        this.isGeneratingAlerts = false;
      }
    });
  }

  generateAlerts(): void {
    switch (this.selectedAlertType) {
      case 'low_stock':
        this.generateLowStockAlerts();
        break;
      case 'out_of_stock':
        this.generateOutOfStockAlerts();
        break;
      case 'overstock':
        this.generateOverstockAlerts();
        break;
      case 'expiry':
        this.generateExpiryAlerts();
        break;
      default:
        this.generateLowStockAlerts();
    }
  }

  generateOutOfStockAlerts(): void {
    this.isGeneratingAlerts = true;
    this.errorMessage = '';
    
    this.http.post<any>('http://localhost:3000/api/alerts/generate-out-of-stock', {}).subscribe({
      next: (response) => {
        this.loadAlerts();
        this.loadAlertStats();
        this.isGeneratingAlerts = false;
        if (response && response.alerts_generated > 0) {
          this.errorMessage = `Successfully generated ${response.alerts_generated} out of stock alerts!`;
          setTimeout(() => this.errorMessage = '', 3000);
        } else {
          this.errorMessage = 'No out of stock alerts were generated.';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      },
      error: (error) => {
        console.error('Error generating out of stock alerts:', error);
        this.errorMessage = error.error?.message || 'Failed to generate out of stock alerts.';
        this.isGeneratingAlerts = false;
      }
    });
  }

  generateOverstockAlerts(): void {
    this.isGeneratingAlerts = true;
    this.errorMessage = '';
    
    this.http.post<any>('http://localhost:3000/api/alerts/generate-overstock', {}).subscribe({
      next: (response) => {
        this.loadAlerts();
        this.loadAlertStats();
        this.isGeneratingAlerts = false;
        if (response && response.alerts_generated > 0) {
          this.errorMessage = `Successfully generated ${response.alerts_generated} overstock alerts!`;
          setTimeout(() => this.errorMessage = '', 3000);
        } else {
          this.errorMessage = 'No overstock alerts were generated.';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      },
      error: (error) => {
        console.error('Error generating overstock alerts:', error);
        this.errorMessage = error.error?.message || 'Failed to generate overstock alerts.';
        this.isGeneratingAlerts = false;
      }
    });
  }

  generateExpiryAlerts(): void {
    this.isGeneratingAlerts = true;
    this.errorMessage = '';
    
    this.http.post<any>('http://localhost:3000/api/alerts/generate-expiry', {}).subscribe({
      next: (response) => {
        this.loadAlerts();
        this.loadAlertStats();
        this.isGeneratingAlerts = false;
        if (response && response.alerts_generated > 0) {
          this.errorMessage = `Successfully generated ${response.alerts_generated} expiry alerts!`;
          setTimeout(() => this.errorMessage = '', 3000);
        } else {
          this.errorMessage = 'No expiry alerts were generated.';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      },
      error: (error) => {
        console.error('Error generating expiry alerts:', error);
        this.errorMessage = error.error?.message || 'Failed to generate expiry alerts.';
        this.isGeneratingAlerts = false;
      }
    });
  }

  onAlertTypeChange(): void {
    // This method is called when the dropdown selection changes
    // The button label will automatically update via getGenerateButtonLabel()
  }

  getGenerateButtonLabel(): string {
    const labels: { [key: string]: string } = {
      'low_stock': 'Generate Low Stock Alerts',
      'out_of_stock': 'Generate Out of Stock Alerts',
      'overstock': 'Generate Overstock Alerts',
      'expiry': 'Generate Expiry Alerts'
    };
    return labels[this.selectedAlertType] || 'Generate Alerts';
  }

  goToPage(page: number): void {
    this.pagination.page = page;
    this.loadAlerts();
  }

  getAlertTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      'low_stock': 'Low Stock Alert',
      'out_of_stock': 'Out of Stock Alert',
      'overstock': 'Overstock Alert',
      'expiry': 'Expiry Alert'
    };
    return labels[type] || type;
  }

  get allAlertsRead(): boolean {
    return this.alerts.every(alert => alert.is_read);
  }
}