import { ShieldAlert, LogOut } from 'lucide-react';
import * as api from '../api';

export default function Header({
  room,
  onLeave,
  onModeration,
}: {
  room: api.Room;
  onLeave: () => void;
  onModeration: () => void;
}) {
  return (
    <header className="chat-header">
      <div className="header-left">
        <div className="room-badge">{room.access_type === 'private' ? '🔒' : '💬'}</div>
        <div className="room-title">
          <div className="name">{room.room_name}</div>
          <div className="sub">
            {room.access_type === 'private' ? 'Приватная комната' : 'Открытая комната'} ·
            {room.role === 'owner' ? 'Вы — владелец' : `Роль: ${room.role}`}
          </div>
        </div>
      </div>
      <div className="header-actions">
        {room.role === 'owner' || room.role === 'admin' ? (
          <button className="mod-toggle" title="Модерация" onClick={onModeration}>
            <ShieldAlert size={18} />
          </button>
        ) : null}
        <button className="btn-icon" title="Покинуть комнату" onClick={onLeave}>
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
