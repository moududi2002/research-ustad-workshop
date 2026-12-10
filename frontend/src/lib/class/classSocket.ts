// frontend/src/lib/class/classSocket.ts
//
// The live connection (socket) of the class area. One connection for the
// whole browser tab: pages come and go, the connection stays. If it cannot
// connect (for example a proxy blocks it) everything still works through the
// normal refresh timers, only slower.

'use client';

import { io, type Socket } from 'socket.io-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export type SocketState = 'connecting' | 'online' | 'offline';

type Handler = (payload: any) => void;

let socket: Socket | null = null;
let state: SocketState = 'offline';
// False after the server said "log in again": do not keep knocking.
let allowed = true;

const handlers = new Map<string, Set<Handler>>();
const stateListeners = new Set<(s: SocketState) => void>();

function setState(next: SocketState) {
  if (state === next) return;

  state = next;
  stateListeners.forEach((fn) => fn(next));
}

// Starts the connection (safe to call again and again).
export function connectClassSocket(): void {
  if (socket || !allowed || typeof window === 'undefined') return;

  setState('connecting');

  socket = io(`${API_URL}/class`, {
    withCredentials: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10_000,
  });

  socket.on('connect', () => setState('connecting'));
  // The server sends "ready" once it accepted the login.
  socket.on('ready', () => setState('online'));
  socket.on('disconnect', () => setState('offline'));
  socket.on('connect_error', () => setState('offline'));
  socket.on('auth:error', () => {
    allowed = false;
    setState('offline');
  });

  socket.onAny((event: string, payload: unknown) => {
    handlers.get(event)?.forEach((fn) => fn(payload));
  });
}

// After logout: close, and allow a fresh connection for the next login.
export function disconnectClassSocket(): void {
  socket?.removeAllListeners();
  socket?.close();
  socket = null;
  allowed = true;
  setState('offline');
}

export function getSocketState(): SocketState {
  return state;
}

export function onSocketState(fn: (s: SocketState) => void): () => void {
  stateListeners.add(fn);

  return () => {
    stateListeners.delete(fn);
  };
}

// Listens to a server event. Returns the function that stops listening.
export function onSocket(event: string, fn: Handler): () => void {
  const set = handlers.get(event) ?? new Set<Handler>();

  set.add(fn);
  handlers.set(event, set);

  return () => {
    set.delete(fn);
  };
}

export function emitSocket(event: string, payload: unknown): void {
  if (socket?.connected) socket.emit(event, payload);
}

// Asks the server something and waits (at most 3 seconds) for the answer.
export function askSocket<T>(event: string, payload: unknown): Promise<T | null> {
  return new Promise((resolve) => {
    if (!socket?.connected) {
      resolve(null);
      return;
    }

    socket.timeout(3000).emit(event, payload, (error: unknown, answer: T) => resolve(error ? null : answer));
  });
}