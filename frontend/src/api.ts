import { z } from 'zod';

/* ---------- Contracts (mirror rift-go internal models) ---------- */

export const roomSchema = z.object({
  room_name: z.string(),
  room_type: z.string(),
  access_type: z.string(),
  role: z.string(),
});
export const messageSchema = z.object({
  text: z.string(),
  username: z.string(),
  room_name: z.string(),
  created_at: z.string(),
});
/** Go's FileRow has no json tags, so keys arrive in PascalCase. */
export const fileSchema = z.object({
  ID: z.number(),
  FileName: z.string(),
  FileExtension: z.string(),
  FileType: z.string(),
  FileSize: z.number(),
  FilePath: z.string(),
  Username: z.string(),
  RoomName: z.string(),
  CreatedAt: z.string(),
});
export const sessionSchema = z.object({ username: z.string(), token: z.string() });

export type Room = z.infer<typeof roomSchema>;
export type Message = z.infer<typeof messageSchema>;
export type RoomFile = z.infer<typeof fileSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type RoomType = 'group' | 'channel' | '1v1';
export type AccessType = 'public' | 'private';

/* ---------- HTTP ---------- */

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function errorText(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  return fallback;
}

export async function post(path: string, body: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Сервер недоступен. Проверьте подключение.', 0);
  }
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError(`Некорректный ответ сервера (${res.status})`, res.status);
    }
  }
  if (!res.ok) throw new ApiError(errorText(data, `Ошибка сервера (${res.status})`), res.status);
  return data;
}

export async function register(username: string, password: string): Promise<void> {
  await post('/auth/reg', { username, password });
}

export async function authenticate(username: string, password: string): Promise<Session> {
  const data = z.object({ token: z.string() }).parse(await post('/auth/auth', { username, password }));
  return { username, token: data.token };
}

export async function listRooms(jwt: string): Promise<Room[]> {
  const parsed = z
    .object({ rooms: z.array(roomSchema).nullable().optional() })
    .parse(await post('/chats/rooms_list', { jwt }));
  return parsed.rooms ?? [];
}

export async function createRoom(
  jwt: string, roomName: string, roomType: RoomType, accessType: AccessType,
): Promise<void> {
  await post('/chats/room_create', {
    jwt, room_name: roomName, room_type: roomType, access_type: accessType,
  });
}

export async function joinRoom(jwt: string, roomName: string, token = ''): Promise<void> {
  await post('/chats/room_sign', { jwt, room_name: roomName, token, move: 'sign' });
}

export async function leaveRoom(jwt: string, roomName: string): Promise<void> {
  await post('/chats/manage', { jwt, room_name: roomName, move: 'leave' });
}

export async function sendMessage(jwt: string, roomName: string, text: string): Promise<void> {
  await post('/chats/send', { jwt, room_name: roomName, text });
}

export async function roomFiles(roomName: string): Promise<RoomFile[]> {
  const parsed = z
    .object({ files: z.array(fileSchema).nullable().optional() })
    .safeParse(await post('/room_files', { room_name: roomName }));
  return parsed.success ? parsed.data.files ?? [] : [];
}

export function downloadUrl(path: string): string {
  return `/download?path=${encodeURIComponent(path)}`;
}

/** Plain-text log messages need an absolute URL to be reusable later. */
export function absoluteDownloadUrl(path: string): string {
  return new URL(downloadUrl(path), window.location.origin).toString();
}

/* ---------- Realtime URL ---------- */

export function socketUrl(path: string, token: string): string {
  const url = new URL(path, window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('jwt', token);
  return url.toString();
}

export function base64FromArrayBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  // Safe chunked conversion without spread to avoid call-stack overflow on large buffers.
  for (let i = 0; i < bytes.length; i += 4096) {
    const chunk = bytes.subarray(i, i + 4096);
    for (let j = 0; j < chunk.length; j++) {
      binary += String.fromCharCode(chunk[j]);
    }
  }
  return btoa(binary);
}

/* ---------- Pure helpers (unit-tested) ---------- */

export function messageKey(
  m: Pick<Message, 'room_name' | 'username' | 'created_at' | 'text'>,
): string {
  return JSON.stringify([m.room_name, m.username, m.created_at, m.text]);
}

export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map(current.map(m => [messageKey(m), m]));
  for (const m of incoming) byId.set(messageKey(m), m);
  return [...byId.values()].sort((a, b) => {
    const diff = Date.parse(a.created_at) - Date.parse(b.created_at);
    return diff !== 0 ? diff : a.username.localeCompare(b.username);
  });
}

/**
 * Server filter is `created_at > $2`, so cursor must be the newest timestamp we
 * already have. Tie-break on string length to keep nanosecond precision.
 */
export function nextCursor(messages: Message[], previous: string): string {
  let cursor = previous;
  let cursorMs = Date.parse(previous);
  for (const m of messages) {
    const ms = Date.parse(m.created_at);
    if (!Number.isFinite(ms)) continue;
    if (ms > cursorMs || (ms === cursorMs && m.created_at.length > cursor.length)) {
      cursor = m.created_at;
      cursorMs = ms;
    }
  }
  return cursor;
}

/** Groups consecutive messages of one author within `windowMs`. */
export type MessageGroup = { author: string; items: Message[]; first: number };

export function messageGroups(
  messages: Message[], windowMs = 5 * 60_000,
): MessageGroup[] {
  const groups: MessageGroup[] = [];
  for (const m of messages) {
    const last = groups[groups.length - 1];
    const ms = Date.parse(m.created_at);
    if (last && last.author === m.username && ms - last.first < windowMs)
      last.items.push(m);
    else
      groups.push({ author: m.username, items: [m], first: ms });
  }
  return groups;
}