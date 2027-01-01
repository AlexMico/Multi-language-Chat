import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RxStomp } from '@stomp/rx-stomp';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { combineLatest, distinctUntilChanged, filter, map, Subscription } from 'rxjs';
import { Room, RoomService } from './room.service';

interface Msg { id: number; senderId: number; originalText: string; }

@Component({
  selector: 'app-chat',
  imports: [FormsModule, ButtonModule, InputTextModule],
  template: `
    <div class="card flex flex-col gap-3">
      <h3 class="m-0">{{ room()?.name || 'Alege o cameră' }}</h3>
      <div class="h-96 overflow-y-auto flex flex-col gap-3">
        @for (m of messages(); track m.id) {
          <div class="flex flex-col border-b border-surface pb-3"
               [class.items-end]="m.senderId === me" [class.items-start]="m.senderId !== me">
            <small class="font-semibold text-muted-color mb-2">
              {{ m.senderId === me ? 'Eu' : names()[m.senderId] }}
            </small>
            <div class="px-4 py-2 rounded-2xl border border-surface break-words whitespace-pre-wrap"
                 style="max-width: 70%"
                 [class.bg-primary]="m.senderId === me"
                 [class.text-primary-contrast]="m.senderId === me">{{ m.originalText }}</div>
          </div>
        }
      </div>
      <div class="flex gap-2">
        <input pInputText class="flex-1" maxlength="2000" placeholder="Scrie un mesaj"
               [disabled]="!room()" [(ngModel)]="text" (keyup.enter)="send()" />
        <p-button label="Trimite" [disabled]="!room()" (onClick)="send()" />
      </div>
    </div>
  `
})
export class Chat implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private roomService = inject(RoomService);
  private rooms$ = toObservable(this.roomService.rooms);
  private stomp = new RxStomp();
  private current = new Subscription();

  room = signal<Room | null>(null);
  messages = signal<Msg[]>([]);
  names = signal<Record<number, string>>({});
  text = '';
  me = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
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
    this.roomService.load();

    combineLatest([this.route.paramMap, this.rooms$]).pipe(
      map(([params, rooms]) => rooms.find(r => r.id === Number(params.get('id')))),
      filter((r): r is Room => !!r),
      distinctUntilChanged((a, b) => a.id === b.id),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(r => this.open(r));
  }

  private open(r: Room) {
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
