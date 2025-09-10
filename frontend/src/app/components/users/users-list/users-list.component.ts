import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserManagementService } from '../../../services/user-management.service';
import { User, UsersResponse } from '../../../models/user-management.model';

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css']
})
export class UsersListComponent implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  currentPage = 1;
  totalPages = 1;
  totalUsers = 0;
  pageSize = 10;
  
  // Search and filter
  searchTerm = '';
  roleFilter = '';
  statusFilter = '';
  
  // Modal state
  showModal = false;
  isEditMode = false;
  editingUser: User | null = null;
  
  // Form
  userForm: FormGroup;
  
  // Loading states
  loading = false;
  saving = false;
  
  // Error handling
  errorMessage = '';
  successMessage = '';

  // Math reference for template
  Math = Math;

  constructor(
    private userService: UserManagementService,
    private fb: FormBuilder
  ) {
    this.userForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      first_name: ['', [Validators.required]],
      last_name: ['', [Validators.required]],
      role: ['user', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorMessage = '';
    
    const params: any = {
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm,
      role: this.roleFilter,
      is_active: this.statusFilter
    };

    this.userService.getUsers(params).subscribe({
      next: (response: UsersResponse) => {
        this.users = response.users;
        this.filteredUsers = response.users;
        this.totalPages = response.pagination.totalPages;
        this.totalUsers = response.pagination.total;
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error loading users:', error);
        this.errorMessage = 'Failed to load users. Please try again.';
        this.loading = false;
      }
    });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadUsers();
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadUsers();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.roleFilter = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadUsers();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadUsers();
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.editingUser = null;
    this.userForm.reset({
      role: 'user'
    });
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditModal(user: User): void {
    this.isEditMode = true;
    this.editingUser = user;
    this.userForm.patchValue({
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role_name,
      password: '' // Clear password field
    });
    // Set conditional password validation for edit mode
    this.userForm.get('password')?.setValidators([
      this.conditionalPasswordValidator.bind(this)
    ]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  conditionalPasswordValidator(control: any) {
    if (!control.value) {
      return null; // No validation error if password is empty (edit mode)
    }
    if (control.value.length < 6) {
      return { minlength: { requiredLength: 6, actualLength: control.value.length } };
    }
    return null;
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.editingUser = null;
    this.userForm.reset();
    this.errorMessage = '';
    this.successMessage = '';
    // Reset password validation for add mode
    this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
  }

  saveUser(): void {
    if (this.userForm.valid) {
      this.saving = true;
      this.errorMessage = '';
      this.successMessage = '';

      const userData = this.userForm.value;
      
      if (this.isEditMode && this.editingUser) {
        // Update existing user - remove empty password
        if (!userData.password || userData.password.trim() === '') {
          delete userData.password;
        }
        this.userService.updateUser(this.editingUser.id, userData).subscribe({
          next: (response: any) => {
            this.successMessage = 'User updated successfully!';
            this.saving = false;
            setTimeout(() => {
              this.closeModal();
              this.loadUsers();
            }, 1500);
          },
          error: (error: any) => {
            console.error('Error updating user:', error);
            this.errorMessage = error.error?.message || 'Failed to update user. Please try again.';
            this.saving = false;
          }
        });
      } else {
        // Create new user
        this.userService.createUser(userData).subscribe({
          next: (response: any) => {
            this.successMessage = 'User created successfully!';
            this.saving = false;
            setTimeout(() => {
              this.closeModal();
              this.loadUsers();
            }, 1500);
          },
          error: (error: any) => {
            console.error('Error creating user:', error);
            this.errorMessage = error.error?.message || 'Failed to create user. Please try again.';
            this.saving = false;
          }
        });
      }
    } else {
      this.errorMessage = 'Please fill in all required fields correctly.';
    }
  }

  toggleUserStatus(user: User): void {
    this.userService.toggleUserStatus(user.id).subscribe({
      next: (response: any) => {
        this.successMessage = `User ${user.is_active ? 'deactivated' : 'activated'} successfully!`;
        setTimeout(() => {
          this.successMessage = '';
          this.loadUsers();
        }, 2000);
      },
      error: (error: any) => {
        console.error('Error toggling user status:', error);
        this.errorMessage = error.error?.message || 'Failed to update user status. Please try again.';
      }
    });
  }

  deleteUser(user: User): void {
    if (confirm(`Are you sure you want to delete user "${user.username}"? This action cannot be undone.`)) {
      this.userService.deleteUser(user.id).subscribe({
        next: (response: any) => {
          this.successMessage = 'User deleted successfully!';
          setTimeout(() => {
            this.successMessage = '';
            this.loadUsers();
          }, 2000);
        },
        error: (error: any) => {
          console.error('Error deleting user:', error);
          this.errorMessage = error.error?.message || 'Failed to delete user. Please try again.';
        }
      });
    }
  }

  getStatusBadgeClass(isActive: boolean): string {
    return isActive ? 'badge-success' : 'badge-danger';
  }

  getRoleBadgeClass(role: string): string {
    return role === 'admin' ? 'badge-admin' : 'badge-user';
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }
}
