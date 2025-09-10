import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface UserPreferences {
  theme: 'light' | 'dark';
  language: string;
  notifications: boolean;
  autoRefresh: boolean;
  itemsPerPage: number;
}

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private preferencesSubject = new BehaviorSubject<UserPreferences>({
    theme: 'light',
    language: 'en',
    notifications: true,
    autoRefresh: true,
    itemsPerPage: 20
  });

  public preferences$ = this.preferencesSubject.asObservable();

  constructor() {
    this.loadPreferences();
  }

  private loadPreferences(): void {
    const saved = localStorage.getItem('userPreferences');
    if (saved) {
      try {
        const preferences = JSON.parse(saved);
        this.preferencesSubject.next({ ...this.preferencesSubject.value, ...preferences });
        // Apply the loaded theme
        this.applyTheme(preferences.theme || 'light');
      } catch (error) {
        console.error('Error loading preferences:', error);
      }
    } else {
      // Apply default theme if no preferences saved
      this.applyTheme('light');
    }
  }

  updatePreferences(updates: Partial<UserPreferences>): void {
    const current = this.preferencesSubject.value;
    const updated = { ...current, ...updates };
    this.preferencesSubject.next(updated);
    localStorage.setItem('userPreferences', JSON.stringify(updated));
    
    // Apply theme immediately
    if (updates.theme) {
      this.applyTheme(updates.theme);
    }
  }

  getPreferences(): UserPreferences {
    return this.preferencesSubject.value;
  }

  toggleTheme(): void {
    const current = this.preferencesSubject.value;
    const newTheme = current.theme === 'light' ? 'dark' : 'light';
    this.updatePreferences({ theme: newTheme });
  }

  private applyTheme(theme: 'light' | 'dark'): void {
    document.body.classList.remove('light-theme', 'dark-theme');
    document.body.classList.add(`${theme}-theme`);
  }

  resetPreferences(): void {
    const defaultPrefs: UserPreferences = {
      theme: 'light',
      language: 'en',
      notifications: true,
      autoRefresh: true,
      itemsPerPage: 20
    };
    this.preferencesSubject.next(defaultPrefs);
    localStorage.setItem('userPreferences', JSON.stringify(defaultPrefs));
    this.applyTheme('light');
  }
}
