import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { RoomService } from './room.service';

interface Person { id: number; name: string; }

@Component({
  selector: 'app-room-list',
  imports: [RouterModule, FormsModule, ButtonModule, DialogModule, InputTextModule],
  template: `
    <div class="font-bold text-sm my-3">CAMERE</div>
    <div class="flex flex-col gap-1">
      @for (r of service.rooms(); track r.id) {
        <a class="flex items-center gap-3 p-3 rounded-lg cursor-pointer"
           [routerLink]="['/chat', r.id]" routerLinkActive="bg-primary text-primary-contrast">
          <i class="pi" [class.pi-user]="r.type === 'DIRECT'" [class.pi-users]="r.type !== 'DIRECT'"></i>
          {{ r.name }}
        </a>
      }
      <p-button class="mt-3" styleClass="w-full" label="Chat nou" icon="pi pi-plus"
                [outlined]="true" (onClick)="openNew()" />
    </div>

    <p-dialog header="Chat nou" appendTo="body" [modal]="true" [style]="{ width: '24rem' }"
              [visible]="showNew()" (visibleChange)="showNew.set($event)">
      <div class="flex flex-col gap-3">
        @for (u of people(); track u.id) {
          <div class="flex items-center gap-2">
            <label class="flex-1 flex items-center gap-2">
              <input type="checkbox" [checked]="selected().includes(u.id)" (change)="toggle(u.id)" />
              {{ u.name }}
            </label>
            <p-button label="Chat privat" size="small" [text]="true" (onClick)="createDirect(u.id)" />
          </div>
        }
        <input pInputText maxlength="120" placeholder="Numele grupului" [(ngModel)]="groupName" />
        <p-button label="Creează grup" [disabled]="!groupName.trim() || !selected().length"
                  (onClick)="createGroup()" />
      </div>
    </p-dialog>
  `
})
export class RoomList {
  private http = inject(HttpClient);
  private router = inject(Router);
  service = inject(RoomService);

  people = signal<Person[]>([]);
  selected = signal<number[]>([]);
  showNew = signal(false);
  groupName = '';

  constructor() {
    this.service.load();
    const timer = setInterval(() => this.service.load(), 5000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  openNew() {
    this.selected.set([]);
    this.groupName = '';
    this.showNew.set(true);
    this.http.get<Person[]>('/api/users').subscribe(p => this.people.set(p));
  }

  toggle(id: number) {
    this.selected.update(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  }

  createDirect(userId: number) {
    this.http.post<{ id: number }>(`/api/rooms/direct/${userId}`, {})
      .subscribe(r => this.goTo(r.id));
  }

  createGroup() {
    this.http.post<{ id: number }>('/api/rooms',
      { name: this.groupName.trim(), type: 'GROUP', memberIds: this.selected() })
      .subscribe(r => this.goTo(r.id));
  }

  private goTo(id: number) {
    this.showNew.set(false);
    this.service.load();
    this.router.navigate(['/chat', id]);
  }
}
