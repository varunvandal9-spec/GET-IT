import { io } from 'socket.io-client';

const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('getit_token');
}

export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    credentials: 'include',
    headers
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.code = data.code;
      error.retryAfter = data.retryAfter;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error('Network error: Unable to reach GET IT server. Please check your connection.');
    }
    throw error;
  }
}

// Authenticated Socket.IO singleton
let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io('/', {
      autoConnect: false,
      transports: ['websocket', 'polling']
    });
  }
  return socketInstance;
}

export function connectAuthenticatedSocket(token) {
  const socket = getSocket();
  if (!token) {
    if (socket.connected) socket.disconnect();
    return socket;
  }
  socket.auth = { token };
  if (socket.connected) {
    socket.disconnect();
  }
  socket.connect();
  return socket;
}

export function disconnectSocket() {
  if (socketInstance && socketInstance.connected) {
    socketInstance.disconnect();
  }
}

// Kept as a no-op helper for backwards compatibility; rooms are assigned strictly server-side from JWT
export function joinSocketRooms() {
  const token = getToken();
  if (token) {
    connectAuthenticatedSocket(token);
  }
}
