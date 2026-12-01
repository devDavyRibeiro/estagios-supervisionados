import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import type { Observable } from 'rxjs'
import type { HttpEvent } from '@angular/common/http'
import { environment } from '../../environments/environment'

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient)

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(this.url(path))
  }

  getBlob(path: string): Observable<Blob> {
    return this.http.get(this.url(path), { responseType: 'blob' })
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body)
  }

  postWithProgress<T>(path: string, body: unknown): Observable<HttpEvent<T>> {
    return this.http.post<T>(this.url(path), body, {
      observe: 'events',
      reportProgress: true,
    })
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.url(path), body)
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.url(path), body)
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.url(path))
  }

  private url(path: string): string {
    return `${environment.apiUrl}${path.startsWith('/') ? path : `/${path}`}`
  }
}
