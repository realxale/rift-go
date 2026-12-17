import { z } from 'zod';
import { base64FromArrayBuffer, mergeMessages, messageSchema, nextCursor, socketUrl, type Message } from './api';

export type ConnectionState = 'connecting' | 'online' | 'offline';

export type RealtimeController = {
  close: () => void;
  send: (type: string, payload: Record<string, unknown>) => boolean;
  isOnline: () => boolean;
};

export type RealtimeHandlers = {
  onMessages: (messages: Message[]) => void;
  onState: (state: ConnectionState) => void;
  onError: (message: string) => void;
  onAck?: () => void;
};

const SYNC_INTERVAL = 3_000;
/** Server sets a 60s read deadline and never sends pongs, so rotate before it bites. */
const ROTATE_AFTER = 50_000;

export function connectRealtime(token: string, handlers: RealtimeHandlers): RealtimeController {
  let socket: WebSocket | null = null;
  let stopped = false;
  let attempts = 0;
  let pending = false;
  let cursor = '1970-01-01T00:00:00Z';
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let syncTimer: ReturnType<typeof setInterval> | undefined;
  let rotateTimer: ReturnType<typeof setTimeout> | undefined;
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
  let queue: string[] = [];

  const flush = (ws: WebSocket) => {
    for (const frame of queue.splice(0)) ws.send(frame);
  };

  const sync = (ws: WebSocket) => {
    if (pending) return;
    pending = true;
    ws.send(JSON.stringify({ type: 'sync', payload: { jwt: token, last_time: cursor } }));
    timeoutTimer = setTimeout(() => ws.close(), 15_000);
  };

  const cleanupTimers = () => {
    clearInterval(syncTimer);
    clearTimeout(rotateTimer);
    clearTimeout(timeoutTimer);
    syncTimer = rotateTimer = timeoutTimer = undefined;
  };

  const scheduleReconnect = () => {
    clearTimeout(retryTimer);
    const delay = Math.min(30_000, 1_000 * 2 ** Math.min(attempts, 5)) + Math.random() * 400;
    attempts += 1;
    retryTimer = setTimeout(open, delay);
  };

  function open() {
    if (stopped) return;
    handlers.onState('connecting');
    let ws: WebSocket;
    try {
      ws = new WebSocket(socketUrl('/connect', token));
    } catch {
      handlers.onState('offline');
      scheduleReconnect();
      return;
    }
    socket = ws;

    ws.onopen = () => {
      if (stopped) return;
      attempts = 0;
      pending = false;
      handlers.onState('online');
      flush(ws);
      sync(ws);
      syncTimer = setInterval(() => sync(ws), SYNC_INTERVAL);
      rotateTimer = setTimeout(() => ws.close(), ROTATE_AFTER);
    };

    ws.onmessage = event => {
      let data: unknown;
      try {
        data = JSON.parse(typeof event.data === 'string' ? event.data : 'null');
      } catch {
        return;
      }
      if (Array.isArray(data)) {
        const parsed = z.array(messageSchema).safeParse(data);
        pending = false;
        clearTimeout(timeoutTimer);
        if (!parsed.success) {
          handlers.onError('Сервер вернул сообщения неизвестного формата');
          return;
        }
        cursor = nextCursor(parsed.data, cursor);
        if (parsed.data.length) handlers.onMessages(parsed.data);
        return;
      }
      if (data && typeof data === 'object') {
        if ('error' in data) handlers.onError(String((data as { error: unknown }).error));
        return;
      }
      if (data === 101) handlers.onAck?.();
    };

    ws.onerror = () => ws.close();
    ws.onclose = () => {
      cleanupTimers();
      pending = false;
      if (socket === ws) socket = null;
      if (stopped) return;
      handlers.onState('offline');
      scheduleReconnect();
    };
  }

  open();

  return {
    close: () => {
      stopped = true;
      cleanupTimers();
      clearTimeout(retryTimer);
      queue = [];
      socket?.close();
      socket = null;
    },
    send: (type, payload) => {
      const frame = JSON.stringify({ type, payload });
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(frame);
        return true;
      }
      queue.push(frame);
      if (queue.length > 20) queue.shift();
      return false;
    },
    isOnline: () => socket?.readyState === WebSocket.OPEN,
  };
}

/* ---------- Chunked upload over /upload (base64, <=1 MiB chunks) ---------- */

export type UploadProgress = { percent: number; stage: 'start' | 'chunks' | 'finish' };

const UPLOAD_CHUNK = 64 * 1024;

export function uploadFile(
  token: string,
  roomName: string,
  file: File,
  onProgress: (p: UploadProgress) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(socketUrl('/upload', token));
    let index = 0;
    let offset = 0;
    let done = false;
    const fail = (message: string) => {
      if (done) return;
      done = true;
      ws.close();
      reject(new Error(message));
    };
    const timeout = setTimeout(() => fail('Таймаут загрузки файла'), 120_000);

    ws.onerror = () => fail('Не удалось подключиться для загрузки файла');
    ws.onclose = () => {
      clearTimeout(timeout);
      if (!done) fail('Соединение загрузки закрыто');
    };
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'upload_start', payload: { file_name: file.name, file_size: file.size, room_name: roomName } }));
      onProgress({ percent: 0, stage: 'start' });
    };

    const sendNext = async () => {
      if (done) return;
      if (offset >= file.size) {
        onProgress({ percent: 99, stage: 'finish' });
        ws.send(JSON.stringify({ type: 'upload_finish', payload: {} }));
        return;
      }
      const slice = file.slice(offset, offset + UPLOAD_CHUNK);
      const buffer = await slice.arrayBuffer();
      const data = base64FromArrayBuffer(buffer);
      ws.send(JSON.stringify({ type: 'chunk', payload: { index, data } }));
      index += 1;
      offset += slice.size;
      onProgress({ percent: Math.min(98, Math.round((offset / file.size) * 100)), stage: 'chunks' });
    };

    ws.onmessage = async event => {
      let data: { type?: string; error?: string; path?: string } | null = null;
      try {
        data = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!data) return;
      if (data.type === 'error') {
        fail(data.error || 'Ошибка загрузки');
        return;
      }
      if (data.type === 'upload_started') {
        void sendNext();
        return;
      }
      if (data.type === 'chunk_ack') {
        void sendNext();
        return;
      }
      if (data.type === 'upload_complete') {
        if (!data.path) {
          fail('Сервер не вернул путь файла');
          return;
        }
        done = true;
        clearTimeout(timeout);
        onProgress({ percent: 100, stage: 'finish' });
        ws.close();
        resolve(data.path);
      }
    };
  });
}