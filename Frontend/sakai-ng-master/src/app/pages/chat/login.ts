import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-chat-login',
  imports: [FormsModule, ButtonModule, InputTextModule],
  template: `
    <div class="flex flex-col gap-4 w-80 mx-auto mt-32">
      <h2>Autentificare</h2>
      <input pInputText type="email" placeholder="Email" [(ngModel)]="email" />
      <input pInputText type="password" placeholder="Parola" [(ngModel)]="password"
             (keyup.enter)="login()" />
      <p-button label="Intră" (onClick)="login()" />
      <small class="text-red-500">{{ error() }}</small>
    </div>
  `
})
export class ChatLogin {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  password = '';
  error = signal('');

  login() {
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: () => this.error.set('Email sau parolă greșită, ori backend-ul e oprit.')
    });
  }
}
