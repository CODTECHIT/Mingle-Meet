import { io, Socket } from 'socket.io-client';
import { getAccessToken } from './apiClient';

let socket: Socket | null = null;

export function connectSocket(): Socket | null {
  const token = getAccessToken();
  if (!token) return null;
  if (socket && socket.connected) return socket;

  const explicitUrl = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.replace(/\/$/, '');
  if (!explicitUrl && typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app')) {
    return null;
  }
  const url = explicitUrl || window.location.origin;

  socket = io(url, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
