import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  get token() { return sessionStorage.getItem('token'); }

  login(email: string, password: string) {
    return this.http.post<{ token: string }>('/api/auth/login', { email, password })
      .pipe(tap(r => sessionStorage.setItem('token', r.token)));
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = sessionStorage.getItem('token');
  if (token && req.url.startsWith('/api/') && !req.url.startsWith('/api/auth/')) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
