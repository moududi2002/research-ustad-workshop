// backend/src/class/services/class-realtime.service.ts
//
// The live connection (socket) of the class area: who is online and the way
// for the other services to send an event to a person. Services never touch
// the socket server directly; when no server is attached (tests, scripts)
// every call quietly does nothing.

import { Injectable } from '@nestjs/common';

interface Emitter {
  to(room: string): { emit(event: string, payload: unknown): unknown };
  emit(event: string, payload: unknown): unknown;
}

export const userRoom = (userId: string) => `user:${userId}`;

@Injectable()
export class ClassRealtimeService {
  private server: Emitter | null = null;
  // userId -> socket ids (a person can be on several devices).
  private readonly connected = new Map<string, Set<string>>();

  attach(server: Emitter | null) {
    this.server = server;
  }

  /* ---------------------------------------------------------- presence */

  // True when this is the person's first connection (they just came online).
  add(userId: string, socketId: string): boolean {
    const set = this.connected.get(userId) ?? new Set<string>();
    const first = set.size === 0;

    set.add(socketId);
    this.connected.set(userId, set);

    return first;
  }

  // True when this was the last connection (they just went offline).
  remove(userId: string, socketId: string): boolean {
    const set = this.connected.get(userId);

    if (!set || !set.delete(socketId)) return false;

    if (set.size === 0) {
      this.connected.delete(userId);
      return true;
    }

    return false;
  }

  isOnline(userId: string): boolean {
    return (this.connected.get(userId)?.size ?? 0) > 0;
  }

  onlineOf(userIds: string[]): string[] {
    return userIds.filter((id) => this.isOnline(id));
  }

  onlineCount(): number {
    return this.connected.size;
  }

  /* ------------------------------------------------------------ events */

  toUser(userId: string, event: string, payload: unknown) {
    this.server?.to(userRoom(userId)).emit(event, payload);
  }

  broadcast(event: string, payload: unknown = {}) {
    this.server?.emit(event, payload);
  }
}