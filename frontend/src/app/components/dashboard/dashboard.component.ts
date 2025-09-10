import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-dashboard',
  template: `
    <div class="dashboard-container">
      <h1>Dashboard</h1>
      
      <!-- Summary Cards -->
      <div class="summary-cards">
        <div class="summary-card">
          <div class="card-icon">📦</div>
          <div class="card-text">
            <h3>{{ summary?.total_items || 0 }}</h3>
            <p>Total Items</p>
          </div>
        </div>
        
        <div class="summary-card">
          <div class="card-icon">💰</div>
          <div class="card-text">
            <h3>{{ (summary?.total_value || 0) | currency }}</h3>
            <p>Total Value</p>
          </div>
        </div>
        
        <div class="summary-card warning">
          <div class="card-icon">⚠️</div>
          <div class="card-text">
            <h3>{{ summary?.low_stock_items || 0 }}</h3>
            <p>Low Stock Items</p>
          </div>
        </div>
        
        <div class="summary-card danger">
          <div class="card-icon">❌</div>
          <div class="card-text">
            <h3>{{ summary?.out_of_stock_items || 0 }}</h3>
            <p>Out of Stock</p>
          </div>
        </div>
      </div>
      
      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Quick Actions</h2>
        <div class="action-buttons">
          <button class="btn btn-primary" routerLink="/items/new">Add New Item</button>
          <button class="btn btn-secondary" routerLink="/stock/adjust">Adjust Stock</button>
          <button class="btn btn-secondary" routerLink="/reports">View Reports</button>
          <button class="btn btn-secondary" routerLink="/alerts">Check Alerts</button>
        </div>
      </div>
      
      <!-- Recent Activity -->
      <div class="recent-activity">
        <h2>Recent Activity</h2>
        <div class="activity-list">
          <div *ngIf="recentActivity.length === 0" class="no-data">
            <p>No recent activity</p>
          </div>
          <div *ngFor="let activity of recentActivity" class="activity-item">
            <div class="activity-icon">{{ activity.icon }}</div>
            <div class="activity-content">
              <p>{{ activity.message }}</p>
              <small>{{ activity.timestamp | date:'short' }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      padding: 20px;
      background-color: var(--background-color);
      color: var(--text-color);
    }
    
    .summary-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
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
      font-size: 48px;
    }
    
    .card-text h3 {
      margin: 0;
      font-size: 32px;
      font-weight: 500;
    }
    
    .card-text p {
      margin: 0;
      opacity: 0.9;
    }
    
    .quick-actions {
      margin-bottom: 30px;
    }
    
    .action-buttons {
      display: flex;
      gap: 15px;
      flex-wrap: wrap;
    }
    
    .btn {
      padding: 12px 24px;
      border: none;
      border-radius: 6px;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.3s;
      text-decoration: none;
      display: inline-block;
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
    
    .recent-activity {
      background: var(--background-color);
      border: 1px solid var(--border-color);
      padding: 20px;
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    
    .activity-list {
      margin-top: 15px;
    }
    
    .activity-item {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 10px 0;
      border-bottom: 1px solid var(--border-color);
    }
    
    .activity-item:last-child {
      border-bottom: none;
    }
    
    .activity-icon {
      font-size: 24px;
    }
    
    .activity-content p {
      margin: 0;
      color: var(--text-color);
    }
    
    .activity-content small {
      color: var(--text-secondary);
    }
    
    .no-data {
      text-align: center;
      padding: 40px;
      color: var(--text-secondary);
    }
    
    @media (max-width: 768px) {
      .summary-cards {
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      }
      
      .action-buttons {
        flex-direction: column;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  summary: any = null;
  recentActivity: any[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  private loadDashboardData(): void {
    // Load inventory summary
    this.http.get('http://localhost:3000/api/reports/inventory-summary').subscribe({
      next: (data) => {
        this.summary = data;
      },
      error: (error) => {
        console.error('Error loading dashboard data:', error);
        // Set mock data for demo
        this.summary = {
          total_items: 150,
          total_value: 25000,
          low_stock_items: 5,
          out_of_stock_items: 2
        };
      }
    });

    // Load recent activity
    this.http.get<any[]>('http://localhost:3000/api/reports/recent-activity?limit=10').subscribe({
      next: (data) => {
        this.recentActivity = data;
      },
      error: (error) => {
        console.error('Error loading recent activity:', error);
        // Set mock data for demo
        this.recentActivity = [
          { icon: '📦', message: 'New item "Laptop" added', timestamp: new Date() },
          { icon: '📉', message: 'Stock adjusted for "Mouse"', timestamp: new Date(Date.now() - 3600000) },
          { icon: '⚠️', message: 'Low stock alert for "Keyboard"', timestamp: new Date(Date.now() - 7200000) },
          { icon: '📊', message: 'Monthly report generated', timestamp: new Date(Date.now() - 86400000) }
        ];
      }
    });
  }
}