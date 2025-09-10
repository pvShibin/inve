import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private apiUrl = `${environment.apiUrl}/data`;

  constructor(private http: HttpClient) {}

  exportData(type: string = 'items', categoryId?: string): Observable<Blob> {
    let params: any = { type };
    if (categoryId) {
      params.category_id = categoryId;
    }

    return this.http.get(`${this.apiUrl}/export`, { 
      params, 
      responseType: 'blob' 
    });
  }

  importData(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(`${this.apiUrl}/import`, formData);
  }

  downloadTemplate(type: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/template/${type}`, { 
      responseType: 'blob' 
    });
  }

  getImportHistory(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/import-history`);
  }

  validateImportData(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(`${this.apiUrl}/validate`, formData);
  }
}
