import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ItemsListComponent } from './components/items/items-list/items-list.component';
import { ItemFormComponent } from './components/items/item-form/item-form.component';
import { ItemDetailsComponent } from './components/items/item-details/item-details.component';
import { CategoriesListComponent } from './components/categories/categories-list/categories-list.component';
import { CategoryFormComponent } from './components/categories/category-form/category-form.component';
import { StockMovementsComponent } from './components/stock/stock-movements/stock-movements.component';
import { StockAdjustmentComponent } from './components/stock/stock-adjustment/stock-adjustment.component';
import { AlertsListComponent } from './components/alerts/alerts-list/alerts-list.component';
import { ReportsComponent } from './components/reports/reports.component';
import { DataImportExportComponent } from './components/data/data-import-export/data-import-export.component';
import { SettingsComponent } from './components/settings/settings.component';
import { UsersListComponent } from './components/users/users-list/users-list.component';

const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'items',
    component: ItemsListComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'items/new',
    component: ItemFormComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'items/:id',
    component: ItemDetailsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'items/:id/edit',
    component: ItemFormComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'categories',
    component: CategoriesListComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'categories/new',
    component: CategoryFormComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'categories/:id/edit',
    component: CategoryFormComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'stock',
    component: StockMovementsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'stock/adjust',
    component: StockAdjustmentComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'alerts',
    component: AlertsListComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'reports',
    component: ReportsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'data',
    component: DataImportExportComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'settings',
    component: SettingsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'users',
    component: UsersListComponent,
    canActivate: [AuthGuard]
  },
  { path: '**', redirectTo: '/dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
