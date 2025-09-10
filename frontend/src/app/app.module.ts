import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

// App modules
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Components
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

// Guards and Interceptors
import { AuthGuard } from './guards/auth.guard';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { HTTP_INTERCEPTORS } from '@angular/common/http';

// Services
import { SettingsService } from './services/settings.service';
import { UserManagementService } from './services/user-management.service';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    DashboardComponent,
    ItemsListComponent,
    ItemFormComponent,
    ItemDetailsComponent,
    CategoriesListComponent,
    CategoryFormComponent,
    StockMovementsComponent,
    StockAdjustmentComponent,
    AlertsListComponent,
    ReportsComponent,
    DataImportExportComponent,
    SettingsComponent,
    UsersListComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule
  ],
  providers: [
    AuthGuard,
    SettingsService,
    UserManagementService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }