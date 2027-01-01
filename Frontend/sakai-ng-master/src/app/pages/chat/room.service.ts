import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';

export interface Room { id: number; name: string; type: string; }

@Injectable({ providedIn: 'root' })
export class RoomService {
  private http = inject(HttpClient);
  rooms = signal<Room[]>([]);

  load() {
    if (!sessionStorage.getItem('token')) return;
    this.http.get<Room[]>('/api/rooms').subscribe(r => this.rooms.set(r));
  }
}
