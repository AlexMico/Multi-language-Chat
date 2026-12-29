import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable} from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private readonly url = '/api/auth';

  readonly isLoggedIn = signal(!!localStorage.getItem('accessToken'));

  public register(usernameOrEmail: string, password: string): Observable<unknown> {
    return this.http.post(`/api/auth/register`, { usernameOrEmail, password });
  }

  public login(emailOrUsername: string, password: string) {
    return this.http
      .post<ApiResponse<{ accessToken: string }>>(`/api/auth/login`, { emailOrUsername, password })
  }

  public logout() {
    localStorage.removeItem('accessToken');
    this.isLoggedIn.set(false);
  }
}
