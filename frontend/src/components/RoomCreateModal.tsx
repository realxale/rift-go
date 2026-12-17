import { useCallback, useState } from 'react';
import { X, Plus, ShieldCheck, Lock, Users, Globe } from 'lucide-react';
import * as api from '../api';

export default function RoomCreateModal({
  open,
  onClose,
  onCreate,
  roomName,
  setRoomName,
  roomType,
  setRoomType,
  accessType,
  setAccessType,
  creating,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: () => void;
  roomName: string;
  setRoomName: (v: string) => void;
  roomType: api.RoomType;
  setRoomType: (v: api.RoomType) => void;
  accessType: 'public' | 'private';
  setAccessType: (v: 'public' | 'private') => void;
  creating: boolean;
}) {
  const labels: Record<api.RoomType, string> = {
    group: 'Группа',
    channel: 'Канал',
    '1v1': 'Личный чат',
  };

  return (
    <div
      className={`modal-overlay${open ? ' show' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Создать комнату</h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="field">
            <label>Название комнаты</label>
            <input
              autoFocus
              maxLength={100}
              value={roomName}
              onChange={e => setRoomName(e.target.value)}
              placeholder="например, общий чат команды"
            />
          </div>
          <div className="field row">
            <div>
              <label>Тип</label>
              <select value={roomType} onChange={e => setRoomType(e.target.value as api.RoomType)}>
                {Object.entries(labels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Доступ</label>
              <select value={accessType} onChange={e => setAccessType(e.target.value as 'public' | 'private')}>
                <option value="public">Открытая</option>
                <option value="private">Закрытая (по токену)</option>
              </select>
            </div>
          </div>
          <div className="hint">
            <ShieldCheck size={14} />
            {accessType === 'private'
              ? 'Для входа в закрытую комнату участник должен знать токен комнаты.'
              : 'Любой зарегистрированный пользователь может присоединиться.'}
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-outline" onClick={onClose}>
            Отмена
          </button>
          <button className="btn btn-primary" disabled={creating || !roomName.trim()} onClick={onCreate}>
            {creating ? 'Создаём…' : <><Plus size={16} /> Создать</>}
          </button>
        </div>
      </div>
    </div>
  );
}
