import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { StockMovement, StockAdjustment, StockMovementFilters } from '../models/stock.model';
import { ApiResponse } from '../models/api.model';

@Injectable({
  providedIn: 'root'
})
export class StockService {
  private apiUrl = `${environment.apiUrl}/stock`;

  constructor(private http: HttpClient) {}

  adjustStock(adjustment: StockAdjustment): Observable<any> {
    return this.http.post(`${this.apiUrl}/adjust`, adjustment);
  }

  getStockMovements(filters?: StockMovementFilters): Observable<ApiResponse<StockMovement[]>> {
    let params = new HttpParams();
    
    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof StockMovementFilters];
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<ApiResponse<StockMovement[]>>(`${this.apiUrl}/movements`, { params });
  }

  getLowStockItems(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/low-stock`);
  }

  getStockHistory(itemId: string): Observable<StockMovement[]> {
    return this.http.get<StockMovement[]>(`${this.apiUrl}/history/${itemId}`);
  }

  getStockSummary(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/summary`);
  }

  bulkAdjustStock(adjustments: StockAdjustment[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk-adjust`, { adjustments });
  }
}
