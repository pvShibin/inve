import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InventorySummary, StockMovementReport, LowStockReport, ReportFilters } from '../models/report.model';

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getInventorySummary(filters?: ReportFilters): Observable<InventorySummary> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof ReportFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<InventorySummary>(`${this.apiUrl}/inventory-summary`, { params });
  }

  getStockMovements(filters?: ReportFilters): Observable<StockMovementReport> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof ReportFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<StockMovementReport>(`${this.apiUrl}/stock-movements`, { params });
  }

  getLowStockReport(filters?: ReportFilters): Observable<LowStockReport> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof ReportFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<LowStockReport>(`${this.apiUrl}/low-stock`, { params });
  }

  exportReport(type: string, filters?: ReportFilters): Observable<Blob> {
    let params = new HttpParams().set('type', type);
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof ReportFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get(`${this.apiUrl}/export`, { 
      params, 
      responseType: 'blob' 
    });
  }
}
