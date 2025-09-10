import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './services/auth.service';
import { SettingsService } from './services/settings.service';
import { User } from './models/user.model';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  currentUser: User | null = null;
  showUserDropdown = false;
  sidebarCollapsed = false;
  currentRoute = '';

  menuItems = [
    { icon: '📊', label: 'Dashboard', route: '/dashboard' },
    { icon: '📦', label: 'Items', route: '/items' },
    { icon: '📁', label: 'Categories', route: '/categories' },
    { icon: '🏪', label: 'Stock', route: '/stock' },
    { icon: '🔔', label: 'Alerts', route: '/alerts' },
    { icon: '📈', label: 'Reports', route: '/reports' },
    { icon: '👥', label: 'Users', route: '/users', adminOnly: true },
    { icon: '💾', label: 'Data', route: '/data' },
    { icon: '⚙️', label: 'Settings', route: '/settings' }
  ];

  constructor(
    private authService: AuthService,
    private settingsService: SettingsService,
    private router: Router
  ) {
    // Apply theme immediately on construction
    const preferences = this.settingsService.getPreferences();
    this.applyTheme(preferences.theme);
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    
    // Apply saved theme on initialization
    this.settingsService.preferences$.subscribe(preferences => {
      this.applyTheme(preferences.theme);
    });
    
    // Track current route for active state
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentRoute = (event as NavigationEnd).url;
      });
  }

  private applyTheme(theme: 'light' | 'dark'): void {
    document.body.classList.remove('light-theme', 'dark-theme');
    document.body.classList.add(`${theme}-theme`);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleUserDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
  }

  closeUserDropdown(): void {
    this.showUserDropdown = false;
  }

  getUserDisplayName(): string {
    if (!this.currentUser) return '';
    
    if (this.currentUser.first_name && this.currentUser.last_name) {
      return `${this.currentUser.first_name} ${this.currentUser.last_name}`;
    }
    
    return this.currentUser.username;
  }

  getUserInitials(): string {
    if (!this.currentUser) return '';
    
    if (this.currentUser.first_name && this.currentUser.last_name) {
      return `${this.currentUser.first_name.charAt(0)}${this.currentUser.last_name.charAt(0)}`.toUpperCase();
    }
    
    return this.currentUser.username.charAt(0).toUpperCase();
  }

  logout(): void {
    this.authService.removeToken();
    this.closeUserDropdown();
    this.router.navigate(['/login']);
  }

  getFilteredMenuItems() {
    return this.menuItems.filter(item => {
      if (item.adminOnly && this.currentUser?.role !== 'admin') {
        return false;
      }
      return true;
    });
  }
}