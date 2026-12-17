import {
  MessageCircle,
  LogOut,
  ShieldAlert,
  Plus,
  ShieldCheck,
  Lock,
  Users,
  Globe,
  TrendingUp,
} from 'lucide-react';
import * as api from '../api';

type RoomTypeLabel = Record<string, string>;
const ROOM_TYPE_LABEL: RoomTypeLabel = {
  group: 'Группа',
  channel: 'Канал',
  '1v1': 'Личное',
};

export default function Sidebar({
  username,
  rooms,
  current,
  loading,
  onSelect,
  onLeave,
  onJoin,
  onCreate,
  onSignOut,
  roomName,
  setRoomName,
  roomType,
  setRoomType,
  accessType,
  setAccessType,
  creating,
  joinName,
  setJoinName,
  joinToken,
  setJoinToken,
}: {
  username: string;
  rooms: api.Room[];
  current: api.Room | null;
  loading: boolean;
  onSelect: (room: api.Room) => void;
  onLeave: () => void;
  onJoin: (name: string, token?: string) => void;
  onCreate: () => void;
  onSignOut: () => void;
  roomName: string;
  setRoomName: (v: string) => void;
  roomType: api.RoomType;
  setRoomType: (v: api.RoomType) => void;
  accessType: 'public' | 'private';
  setAccessType: (v: 'public' | 'private') => void;
  creating: boolean;
  joinName: string;
  setJoinName: (v: string) => void;
  joinToken: string;
  setJoinToken: (v: string) => void;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="avatar">
          {username.charAt(0).toUpperCase()}
        </div>
        <div className="user-meta">
          <div className="user-name">{username}</div>
          <div className="user-status">в сети</div>
        </div>
        <button className="btn-icon" title="Выйти" onClick={onSignOut}>
          <LogOut size={18} />
        </button>
      </div>
      <h2 className="section-title">Комнаты</h2>
      <div className="rooms-list" role="list">
        {loading ? (
          <div className="room-item disabled">Загрузка комнат…</div>
        ) : rooms.length === 0 ? (
          <div className="room-item empty">Комнат нет</div>
        ) : (
          rooms.map(room => (
            <button
              key={room.room_name}
              className={`room-item${current?.room_name === room.room_name ? ' active' : ''}`}
              onClick={() => onSelect(room)}
              role="listitem"
            >
              <div className="room-avatar">
                {room.room_name.charAt(0).toUpperCase()}
              </div>
              <div className="room-info">
                <div className="room-name">{room.room_name}</div>
                <div className="room-meta">
                  {ROOM_TYPE_LABEL[room.room_type]} ·
                  {room.access_type === 'private' ? 'закрытая' : 'открытая'} ·
                  {room.role}
                </div>
              </div>
              <span className="room-badge">{room.role}</span>
            </button>
          ))
        )}
      </div>
      <div className="sidebar-actions">
        <button className="btn btn-outline" onClick={() => onCreate()}>
          <Plus size={16} /> Создать комнату
        </button>
        <button className="btn btn-outline" onClick={() => onJoin(joinName, joinToken)}>
          <MessageCircle size={16} /> Присоединиться
        </button>
        {current && (
          <button
            className="btn btn-outline"
            onClick={() => {
              if (window.confirm('Покинуть комнату ' + current.room_name + '?'))
                onLeave();
            }}
          >
            <LogOut size={16} /> Покинуть
          </button>
        )}
      </div>
      {current && (
        <div className="room-card">
          <h3 className="section-title">Информация</h3>
          <div className="meta-row">
            <ShieldCheck size={14} />
            <span>{current.role === 'owner' ? 'Владелец' : 'Участник'}</span>
          </div>
          <div className="meta-row">
            <Lock size={14} />
            <span>
              {current.access_type === 'private' ? 'Закрытая комната' : 'Открытая комната'}
            </span>
          </div>
          <div className="meta-row">
            <Globe size={14} />
            <span>{ROOM_TYPE_LABEL[current.room_type]}</span>
          </div>
          <button
            className="btn btn-outline"
            onClick={() => {
              if (window.confirm('Удалить комнату ' + current.room_name + '?')) {
                alert('Удаление комнаты через панель модерации');
              }
            }}
          >
            <TrendingUp size={14} /> Управление
          </button>
        </div>
      )}
    </aside>
  );
}
