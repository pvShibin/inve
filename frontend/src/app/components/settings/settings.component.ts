import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { SettingsService, UserPreferences } from '../../services/settings.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-settings',
  template: `
    <div class="settings-container">
      <div class="settings-header">
        <h1>Settings</h1>
        <p>Manage your account preferences and application settings</p>
      </div>

      <div class="settings-content">
        <!-- Theme Settings -->
        <div class="settings-section">
          <div class="section-header">
            <span class="section-icon">🎨</span>
            <h2>Appearance</h2>
          </div>
          <div class="section-content">
            <div class="setting-item">
              <div class="setting-info">
                <h3>Theme</h3>
                <p>Choose between light and dark mode</p>
              </div>
              <div class="setting-control">
                <div class="theme-toggle" [class.active]="preferences.theme === 'dark'" (click)="toggleTheme()">
                  <div class="toggle-slider">
                    <div class="toggle-handle"></div>
                  </div>
                  <span class="toggle-label">{{ preferences.theme === 'dark' ? 'Dark' : 'Light' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Password Change -->
        <div class="settings-section">
          <div class="section-header">
            <span class="section-icon">🔒</span>
            <h2>Security</h2>
          </div>
          <div class="section-content">
            <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="password-form">
              <div class="form-group">
                <label for="currentPassword">Current Password</label>
                <input 
                  type="password" 
                  id="currentPassword" 
                  formControlName="currentPassword"
                  [class.error]="passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched"
                >
                <div class="error-message" *ngIf="passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched">
                  Current password is required
                </div>
              </div>

              <div class="form-group">
                <label for="newPassword">New Password</label>
                <input 
                  type="password" 
                  id="newPassword" 
                  formControlName="newPassword"
                  [class.error]="passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched"
                >
                <div class="error-message" *ngIf="passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched">
                  Password must be at least 6 characters long
                </div>
              </div>

              <div class="form-group">
                <label for="confirmPassword">Confirm New Password</label>
                <input 
                  type="password" 
                  id="confirmPassword" 
                  formControlName="confirmPassword"
                  [class.error]="passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched"
                >
                <div class="error-message" *ngIf="passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched">
                  Passwords do not match
                </div>
              </div>

              <div class="form-actions">
                <button type="submit" [disabled]="passwordForm.invalid || isChangingPassword" class="btn btn-primary">
                  {{ isChangingPassword ? 'Changing...' : 'Change Password' }}
                </button>
                <button type="button" (click)="resetPasswordForm()" class="btn btn-secondary">Cancel</button>
              </div>

              <div class="success-message" *ngIf="passwordChangeSuccess">
                ✅ Password changed successfully!
              </div>
              <div class="error-message" *ngIf="passwordChangeError">
                ❌ {{ passwordChangeError }}
              </div>
            </form>
          </div>
        </div>

        <!-- User Preferences -->
        <div class="settings-section">
          <div class="section-header">
            <span class="section-icon">⚙️</span>
            <h2>Preferences</h2>
          </div>
          <div class="section-content">
            <div class="setting-item">
              <div class="setting-info">
                <h3>Notifications</h3>
                <p>Receive notifications for alerts and updates</p>
              </div>
              <div class="setting-control">
                <div class="toggle-switch" [class.active]="preferences.notifications" (click)="toggleNotifications()">
                  <div class="switch-slider">
                    <div class="switch-handle"></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>Auto Refresh</h3>
                <p>Automatically refresh data every 30 seconds</p>
              </div>
              <div class="setting-control">
                <div class="toggle-switch" [class.active]="preferences.autoRefresh" (click)="toggleAutoRefresh()">
                  <div class="switch-slider">
                    <div class="switch-handle"></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <h3>Items Per Page</h3>
                <p>Number of items to display per page</p>
              </div>
              <div class="setting-control">
                <select [(ngModel)]="preferences.itemsPerPage" (change)="updateItemsPerPage()" class="select-input">
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Reset Settings -->
        <div class="settings-section">
          <div class="section-header">
            <span class="section-icon">🔄</span>
            <h2>Reset</h2>
          </div>
          <div class="section-content">
            <div class="setting-item">
              <div class="setting-info">
                <h3>Reset All Settings</h3>
                <p>Reset all preferences to default values</p>
              </div>
              <div class="setting-control">
                <button (click)="resetSettings()" class="btn btn-danger">Reset Settings</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      background-color: var(--background-color);
      color: var(--text-color);
    }

    .settings-header {
      margin-bottom: 2rem;
    }

    .settings-header h1 {
      font-size: 2rem;
      margin: 0 0 0.5rem 0;
      color: var(--text-color);
    }

    .settings-header p {
      color: var(--text-secondary);
      margin: 0;
    }

    .settings-content {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    .settings-section {
      background: var(--background-color);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      box-shadow: var(--shadow);
      overflow: hidden;
    }

    .section-header {
      background: var(--secondary-color);
      padding: 1.5rem;
      border-bottom: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .section-icon {
      font-size: 1.5rem;
    }

    .section-header h2 {
      margin: 0;
      font-size: 1.25rem;
      color: var(--text-color);
    }

    .section-content {
      padding: 1.5rem;
    }

    .setting-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 0;
      border-bottom: 1px solid var(--border-color);
    }

    .setting-item:last-child {
      border-bottom: none;
    }

    .setting-info h3 {
      margin: 0 0 0.25rem 0;
      font-size: 1rem;
      color: var(--text-color);
    }

    .setting-info p {
      margin: 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
    }

    .setting-control {
      display: flex;
      align-items: center;
    }

    /* Theme Toggle */
    .theme-toggle {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
      padding: 0.5rem;
      border-radius: 8px;
      transition: background-color 0.3s;
    }

    .theme-toggle:hover {
      background-color: #f8f9fa;
    }

    .toggle-slider {
      width: 50px;
      height: 24px;
      background: #ddd;
      border-radius: 12px;
      position: relative;
      transition: background-color 0.3s;
    }

    .theme-toggle.active .toggle-slider {
      background: #007bff;
    }

    .toggle-handle {
      width: 20px;
      height: 20px;
      background: white;
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: 2px;
      transition: transform 0.3s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }

    .theme-toggle.active .toggle-handle {
      transform: translateX(26px);
    }

    .toggle-label {
      font-weight: 500;
      color: #333;
    }

    /* Toggle Switch */
    .toggle-switch {
      cursor: pointer;
    }

    .switch-slider {
      width: 44px;
      height: 24px;
      background: #ddd;
      border-radius: 12px;
      position: relative;
      transition: background-color 0.3s;
    }

    .toggle-switch.active .switch-slider {
      background: #28a745;
    }

    .switch-handle {
      width: 20px;
      height: 20px;
      background: white;
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: 2px;
      transition: transform 0.3s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }

    .toggle-switch.active .switch-handle {
      transform: translateX(20px);
    }

    /* Form Styles */
    .password-form {
      max-width: 400px;
    }

    .form-group {
      margin-bottom: 1.5rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 500;
      color: #333;
    }

    .form-group input {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 1rem;
      transition: border-color 0.3s;
    }

    .form-group input:focus {
      outline: none;
      border-color: #007bff;
      box-shadow: 0 0 0 3px rgba(0,123,255,0.1);
    }

    .form-group input.error {
      border-color: #dc3545;
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      margin-top: 1.5rem;
    }

    .btn {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 6px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-primary {
      background: #007bff;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #0056b3;
    }

    .btn-primary:disabled {
      background: #6c757d;
      cursor: not-allowed;
    }

    .btn-secondary {
      background: #6c757d;
      color: white;
    }

    .btn-secondary:hover {
      background: #545b62;
    }

    .btn-danger {
      background: #dc3545;
      color: white;
    }

    .btn-danger:hover {
      background: #c82333;
    }

    .select-input {
      padding: 0.5rem;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: white;
      font-size: 1rem;
    }

    .error-message {
      color: #dc3545;
      font-size: 0.875rem;
      margin-top: 0.25rem;
    }

    .success-message {
      color: #28a745;
      font-size: 0.875rem;
      margin-top: 1rem;
      padding: 0.75rem;
      background: #d4edda;
      border: 1px solid #c3e6cb;
      border-radius: 6px;
    }

    /* Dark Theme */
    .dark-theme .settings-container {
      background: #1a1a1a;
      color: #fff;
    }

    .dark-theme .settings-header h1 {
      color: #fff;
    }

    .dark-theme .settings-header p {
      color: #ccc;
    }

    .dark-theme .settings-section {
      background: #2d2d2d;
      border-color: #444;
    }

    .dark-theme .section-header {
      background: #3d3d3d;
      border-color: #444;
    }

    .dark-theme .section-header h2 {
      color: #fff;
    }

    .dark-theme .setting-info h3 {
      color: #fff;
    }

    .dark-theme .setting-info p {
      color: #ccc;
    }

    .dark-theme .toggle-label {
      color: #fff;
    }

    .dark-theme .form-group label {
      color: #fff;
    }

    .dark-theme .form-group input {
      background: #3d3d3d;
      border-color: #555;
      color: #fff;
    }

    .dark-theme .form-group input:focus {
      border-color: #007bff;
    }

    .dark-theme .select-input {
      background: #3d3d3d;
      border-color: #555;
      color: #fff;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .settings-container {
        padding: 1rem;
      }

      .setting-item {
        flex-direction: column;
        align-items: flex-start;
        gap: 1rem;
      }

      .form-actions {
        flex-direction: column;
      }
    }
  `]
})
export class SettingsComponent implements OnInit {
  preferences: UserPreferences = {
    theme: 'light',
    language: 'en',
    notifications: true,
    autoRefresh: true,
    itemsPerPage: 20
  };
  passwordForm: FormGroup;
  isChangingPassword = false;
  passwordChangeSuccess = false;
  passwordChangeError = '';

  constructor(
    private settingsService: SettingsService,
    private authService: AuthService,
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.settingsService.preferences$.subscribe((preferences: UserPreferences) => {
      this.preferences = preferences;
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    
    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
    } else {
      confirmPassword?.setErrors(null);
    }
    
    return null;
  }

  toggleTheme(): void {
    this.settingsService.toggleTheme();
  }

  toggleNotifications(): void {
    this.settingsService.updatePreferences({
      notifications: !this.preferences.notifications
    });
  }

  toggleAutoRefresh(): void {
    this.settingsService.updatePreferences({
      autoRefresh: !this.preferences.autoRefresh
    });
  }

  updateItemsPerPage(): void {
    this.settingsService.updatePreferences({
      itemsPerPage: this.preferences.itemsPerPage
    });
  }

  changePassword(): void {
    if (this.passwordForm.valid) {
      this.isChangingPassword = true;
      this.passwordChangeSuccess = false;
      this.passwordChangeError = '';

      const { currentPassword, newPassword } = this.passwordForm.value;
      const token = this.authService.getToken();

      this.http.post('http://localhost:3000/api/auth/change-password', {
        currentPassword,
        newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      }).subscribe({
        next: () => {
          this.isChangingPassword = false;
          this.passwordChangeSuccess = true;
          this.resetPasswordForm();
          setTimeout(() => {
            this.passwordChangeSuccess = false;
          }, 3000);
        },
        error: (error) => {
          this.isChangingPassword = false;
          this.passwordChangeError = error.error?.message || 'Failed to change password';
        }
      });
    }
  }

  resetPasswordForm(): void {
    this.passwordForm.reset();
    this.passwordChangeError = '';
    this.passwordChangeSuccess = false;
  }

  resetSettings(): void {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      this.settingsService.resetPreferences();
    }
  }
}
