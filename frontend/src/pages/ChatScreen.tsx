import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import { connectRealtime } from '../realtime';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import RoomCreateModal from '../components/RoomCreateModal';
import ModerationPanel from '../components/ModerationPanel';

export default function ChatScreen({
  session,
  onSignOut,
}: {
  session: { username: string; token: string };
  onSignOut: () => void;
}) {
  const { username, token } = session;
  const [rooms, setRooms] = useState<api.Room[]>([]);
  const [current, setCurrent] = useState<api.Room | null>(null);
  const [messages, setMessages] = useState<api.Message[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [creating, setCreating] = useState(false);
  const [roomNameInput, setRoomNameInput] = useState('');
  const [roomType, setRoomType] = useState<api.RoomType>('group');
  const [accessType, setAccessType] = useState<'public' | 'private'>('public');
  const [showModeration, setShowModeration] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [joinName, setJoinName] = useState('');
  const [joinToken, setJoinToken] = useState('');

  const realtimeRef = useRef<ReturnType<typeof connectRealtime> | null>(null);

  useEffect(() => {
    if (!current) return;
    realtimeRef.current?.close();
    const ctrl = connectRealtime(
      token,
      {
        onMessages: incoming => {
          setMessages(prev => {
            const merged = api.mergeMessages(prev, incoming);
            const trimmed = merged.slice(-500);
            return trimmed.length !== merged.length ? trimmed : merged;
          });
        },
        onState: () => {},
        onError: msg => console.warn('WS:', msg),
        onAck: () => {},
      },
    );
    realtimeRef.current = ctrl;
    return () => ctrl.close();
  }, [token, current]);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const list = await api.listRooms(token);
      setRooms(list);
      if (
        !current ||
        !list.some(r => r.room_name === current.room_name)
      ) {
        setCurrent(list[0] ?? null);
        setMessages([]);
      }
    } finally {
      setLoadingRooms(false);
    }
  }, [token, current]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const selectRoom = useCallback((room: api.Room) => {
    setCurrent(room);
    setMessages([]);
  }, []);

  const handleCreateRoom = useCallback(async () => {
    if (!roomNameInput.trim()) return;
    setCreating(true);
    try {
      await api.createRoom(token, roomNameInput.trim(), roomType, accessType);
      setRoomNameInput('');
      setShowCreate(false);
      await loadRooms();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ошибка создания комнаты');
    } finally {
      setCreating(false);
    }
  }, [token, roomNameInput, roomType, accessType, loadRooms]);

  const handleJoinRoom = useCallback(async (name?: string, t?: string) => {
    const roomName = name ?? joinName;
    const token = t ?? joinToken;
    if (!roomName.trim()) return;
    await api.joinRoom(token, roomName, token || '');
    await loadRooms();
  }, [token, loadRooms]);

  const handleLeaveRoom = useCallback(async () => {
    if (!current) return;
    await api.leaveRoom(token, current.room_name);
    setCurrent(
      rooms.find(r => r.room_name !== current!.room_name) ?? null,
    );
    setMessages([]);
  }, [token, current, rooms]);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!current) return;
      // Optimistic add — show immediately, WS sync will confirm/replace.
      const optimistic: api.Message = {
        text,
        username,
        room_name: current.room_name,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => {
        const merged = api.mergeMessages(prev, [optimistic]);
        return merged.slice(-500);
      });
      try {
        await api.sendMessage(token, current.room_name, text);
      } catch (err: unknown) {
        setMessages(prev =>
          prev.filter(m => api.messageKey(m) !== api.messageKey(optimistic)),
        );
        alert(err instanceof Error ? err.message : 'Ошибка отправки');
      }
    },
    [token, current, username],
  );

  const handleDeleteMessage = useCallback(
    (text: string) => {
      if (!current) return;
      if (!window.confirm('Удалить это сообщение?')) return;
      // Optimistic remove
      setMessages(prev =>
        prev.filter(m => api.messageKey(m) !== api.messageKey({ ...m, text })),
      );
      realtimeRef.current?.send('moderation', {
        jwt: token,
        room_name: current.room_name,
        target: text,
        action: 'deletemsg',
      });
    },
    [token, current],
  );

  const handleModerationResult = useCallback(
    async (_result: string, action: string, _roomName: string) => {
      if (action === 'deleteroom') {
        await loadRooms();
        return;
      }
      if (action === 'ban' || action === 'kick' || action === 'mute') {
        await loadRooms();
      }
    },
    [loadRooms],
  );

  return (
    <div className="chat-app">
      <Sidebar
        username={username}
        rooms={rooms}
        current={current}
        loading={loadingRooms}
        onSelect={selectRoom}
        onLeave={handleLeaveRoom}
        onJoin={handleJoinRoom}
        onCreate={() => setShowCreate(true)}
        joinName={joinName}
        setJoinName={setJoinName}
        joinToken={joinToken}
        setJoinToken={setJoinToken}
        onSignOut={onSignOut}
        roomName={roomNameInput}
        setRoomName={setRoomNameInput}
        roomType={roomType}
        setRoomType={setRoomType}
        accessType={accessType}
        setAccessType={setAccessType}
        creating={creating}
      />
      <div className="chat-main">
        {current ? (
          <>
            <Header room={current} onLeave={handleLeaveRoom} onModeration={() => setShowModeration(true)} />
            <div className="messages-wrap">
              <MessageList
                room={current}
                messages={messages}
                username={username}
                onDelete={handleDeleteMessage}
              />
            </div>
            <MessageInput room={current} messages={messages} username={username} token={token} onSend={handleSendMessage} />
          </>
        ) : (
          <div className="empty-state">
            <p>Нет комнат. Создайте первую комнату слева.</p>
          </div>
        )}
      </div>
      {showModeration && current && (
        <ModerationPanel
          room={current}
          token={token}
          username={username}
          onClose={() => setShowModeration(false)}
          onResult={handleModerationResult}
        />
      )}
      <RoomCreateModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreateRoom}
        roomName={roomNameInput}
        setRoomName={setRoomNameInput}
        roomType={roomType}
        setRoomType={setRoomType}
        accessType={accessType}
        setAccessType={setAccessType}
        creating={creating}
      />
    </div>
  );
}
