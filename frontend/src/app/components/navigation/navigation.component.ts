import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AlertService } from '../services/alert.service';
import { User } from '../models/user.model';

@Component({
  selector: 'app-navigation',
  template: `
    <mat-sidenav-container class="sidenav-container">
      <mat-sidenav #drawer class="sidenav" fixedInViewport
          [attr.role]="'navigation'"
          [mode]="'side'"
          [opened]="true">
        
        <mat-toolbar class="nav-toolbar">
          <span class="nav-title">Inventory System</span>
        </mat-toolbar>
        
        <mat-nav-list class="nav-list">
          <a mat-list-item routerLink="/dashboard" routerLinkActive="active">
            <mat-icon matListIcon>dashboard</mat-icon>
            <span matLine>Dashboard</span>
          </a>
          
          <a mat-list-item routerLink="/items" routerLinkActive="active">
            <mat-icon matListIcon>inventory</mat-icon>
            <span matLine>Items</span>
          </a>
          
          <a mat-list-item routerLink="/categories" routerLinkActive="active">
            <mat-icon matListIcon>category</mat-icon>
            <span matLine>Categories</span>
          </a>
          
          <a mat-list-item routerLink="/stock" routerLinkActive="active">
            <mat-icon matListIcon>warehouse</mat-icon>
            <span matLine>Stock Management</span>
          </a>
          
          <a mat-list-item routerLink="/alerts" routerLinkActive="active">
            <mat-icon matListIcon>notifications</mat-icon>
            <span matLine>Alerts</span>
            <mat-icon matListIcon *ngIf="unreadAlerts > 0" class="alert-badge">
              <mat-badge [content]="unreadAlerts" color="warn"></mat-badge>
            </mat-icon>
          </a>
          
          <a mat-list-item routerLink="/reports" routerLinkActive="active">
            <mat-icon matListIcon>assessment</mat-icon>
            <span matLine>Reports</span>
          </a>
          
          <a mat-list-item routerLink="/data" routerLinkActive="active">
            <mat-icon matListIcon>cloud_upload</mat-icon>
            <span matLine>Data Management</span>
          </a>
        </mat-nav-list>
        
        <div class="nav-footer">
          <mat-list>
            <mat-list-item>
              <mat-icon matListIcon>person</mat-icon>
              <span matLine>{{ user?.first_name }} {{ user?.last_name }}</span>
              <span matLine class="user-role">{{ user?.role | titlecase }}</span>
            </mat-list-item>
            <mat-list-item (click)="logout()" class="logout-item">
              <mat-icon matListIcon>logout</mat-icon>
              <span matLine>Logout</span>
            </mat-list-item>
          </mat-list>
        </div>
      </mat-sidenav>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container {
      position: fixed;
      top: 0;
      left: 0;
      height: 100vh;
      width: 250px;
      z-index: 1000;
    }
    
    .sidenav {
      width: 250px;
      background-color: #fafafa;
      border-right: 1px solid #e0e0e0;
    }
    
    .nav-toolbar {
      background-color: #3f51b5;
      color: white;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .nav-title {
      font-size: 18px;
      font-weight: 500;
    }
    
    .nav-list {
      padding-top: 0;
      flex: 1;
    }
    
    .nav-list a {
      color: #333;
      text-decoration: none;
    }
    
    .nav-list a:hover {
      background-color: #e3f2fd;
    }
    
    .nav-list a.active {
      background-color: #e3f2fd;
      color: #1976d2;
    }
    
    .nav-list a.active mat-icon {
      color: #1976d2;
    }
    
    .nav-footer {
      position: absolute;
      bottom: 0;
      width: 100%;
      border-top: 1px solid #e0e0e0;
    }
    
    .user-role {
      font-size: 12px;
      color: #666;
    }
    
    .logout-item {
      cursor: pointer;
    }
    
    .logout-item:hover {
      background-color: #ffebee;
    }
    
    .alert-badge {
      margin-left: auto;
    }
    
    @media (max-width: 768px) {
      .sidenav-container {
        width: 100%;
      }
      
      .sidenav {
        width: 100%;
      }
    }
  `]
})
export class NavigationComponent implements OnInit {
  @Input() user: User | null = null;
  unreadAlerts = 0;

  constructor(
    private authService: AuthService,
    private alertService: AlertService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUnreadAlerts();
  }

  private loadUnreadAlerts(): void {
    this.alertService.getUnreadCount().subscribe({
      next: (response) => {
        this.unreadAlerts = response.count;
      },
      error: (error) => {
        console.error('Error loading unread alerts:', error);
      }
    });
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.authService.removeToken();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.authService.removeToken();
        this.router.navigate(['/login']);
      }
    });
  }
}
