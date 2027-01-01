import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RxStomp } from '@stomp/rx-stomp';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Subscription } from 'rxjs';

interface Room { id: number; name: string | null; type: string; }
interface Msg { id: number; senderId: number; originalText: string; }

@Component({
  selector: 'app-chat',
  imports: [FormsModule, ButtonModule, InputTextModule],
  template: `
    <div class="card flex gap-4">
      <div class="flex flex-col gap-2 w-48">
        @for (r of rooms(); track r.id) {
          <p-button [label]="r.name || 'Chat privat ' + r.id"
                    [outlined]="room()?.id !== r.id" (onClick)="open(r)" />
        }
      </div>
      <div class="flex-1 flex flex-col gap-2">
        <div class="h-96 overflow-y-auto flex flex-col gap-2">
          @for (m of messages(); track m.id) {
            <div [class.self-end]="m.senderId === me">
              <small>{{ m.senderId === me ? 'Eu' : names()[m.senderId] }}</small>
              <div>{{ m.originalText }}</div>
            </div>
          }
        </div>
        @if (room()) {
          <div class="flex gap-2">
            <input pInputText class="flex-1" maxlength="2000" placeholder="Scrie un mesaj"
                   [(ngModel)]="text" (keyup.enter)="send()" />
            <p-button label="Trimite" (onClick)="send()" />
          </div>
        }
      </div>
    </div>
  `
})
export class Chat implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private stomp = new RxStomp();
  private current = new Subscription();

  rooms = signal<Room[]>([]);
  room = signal<Room | null>(null);
  messages = signal<Msg[]>([]);
  names = signal<Record<number, string>>({});
  text = '';
  me = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.current.unsubscribe();
      this.stomp.deactivate();
    });
  }

  ngOnInit() {
    const token = sessionStorage.getItem('token');
    if (!token) { this.router.navigateByUrl('/login'); return; }
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    this.me = Number(JSON.parse(atob(payload)).sub);

    this.stomp.configure({
      brokerURL: 'ws://localhost:8080/ws',
      connectHeaders: { Authorization: `Bearer ${token}` }
    });
    this.stomp.activate();
    this.http.get<Room[]>('/api/rooms').subscribe(r => this.rooms.set(r));
  }

  open(r: Room) {
    this.current.unsubscribe();
    this.current = new Subscription();
    this.room.set(r);
    this.messages.set([]);

    const load = () => {
      this.loadNames(r.id);
      this.current.add(this.stomp.watch(`/topic/rooms/${r.id}`).subscribe(f => {
        const m: Msg = JSON.parse(f.body);
        if (!this.names()[m.senderId]) this.loadNames(r.id);
        this.add([m]);
      }));
      this.current.add(this.http.get<Msg[]>(`/api/rooms/${r.id}/messages`)
        .subscribe(list => this.add(list)));
    };

    if (r.type === 'PUBLIC') {
      this.current.add(this.http.post(`/api/rooms/${r.id}/join`, {}).subscribe(load));
    } else {
      load();
    }
  }

  send() {
    const r = this.room();
    if (!r || !this.text.trim()) return;
    this.stomp.publish({
      destination: `/app/rooms/${r.id}/send`,
      body: JSON.stringify({ text: this.text })
    });
    this.text = '';
  }

  private loadNames(roomId: number) {
    this.http.get<{ id: number; name: string }[]>(`/api/rooms/${roomId}/members`)
      .subscribe(list => this.names.update(old =>
        ({ ...old, ...Object.fromEntries(list.map(u => [u.id, u.name])) })));
  }

  private add(incoming: Msg[]) {
    this.messages.update(old => {
      const byId = new Map([...old, ...incoming].map(m => [m.id, m]));
      return [...byId.values()].sort((a, b) => a.id - b.id);
    });
  }
}
