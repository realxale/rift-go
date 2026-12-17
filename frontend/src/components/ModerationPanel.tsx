import { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import * as api from '../api';

type ModAction = { label: string; action: 'ban' | 'kick' | 'mute' | 'deletemsg' | 'deleteroom' };

const ACTIONS: ModAction[] = [
  { label: 'Забанить пользователя', action: 'ban' },
  { label: 'Замутить пользователя', action: 'mute' },
  { label: 'Кикнуть пользователя', action: 'kick' },
  { label: 'Удалить сообщение', action: 'deletemsg' },
  { label: 'Удалить комнату', action: 'deleteroom' },
];

export default function ModerationPanel({
  room,
  token,
  username,
  onClose,
  onResult,
}: {
  room: api.Room;
  token: string;
  username: string;
  onClose: () => void;
  onResult?: (result: string, action: string, roomName: string) => void;
}) {
  const [action, setAction] = useState<ModAction | null>(null);
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const sendMod = async () => {
    if (!action) return;
    setLoading(true);
    setResult(null);
    try {
      const ws = new WebSocket(
        new URL('/connect', window.location.origin).toString() + `?jwt=${token}`,
      );
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'moderation',
              payload: {
                jwt: token,
                room_name: room.room_name,
                target,
                action: action.action,
              },
            }),
          );
        };
        ws.onmessage = event => {
          try {
            const data = JSON.parse(String(event.data));
            if (typeof data === 'string') {
              setResult(data);
              onResult?.(data, action.action, room.room_name);
            } else if (data?.error) {
              setResult(`Ошибка: ${data.error}`);
            } else {
              setResult('Готово');
              onResult?.('Готово', action.action, room.room_name);
            }
          } catch {}
          ws.close();
          resolve();
        };
        ws.onerror = () => {
          reject(new Error('Ошибка соединения'));
        };
        setTimeout(() => { ws.close(); reject(new Error('Таймаут')); }, 10_000);
      });
    } catch (err: unknown) {
      setResult(err instanceof Error ? err.message : 'Ошибка действия');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay show" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Модерация комнаты</h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <p className="muted">Комната: <b>{room.room_name}</b></p>
          <div className="field">
            <label>Действие</label>
            <select
              value={action?.action ?? ''}
              onChange={e =>
                setAction(
                  ACTIONS.find(a => a.action === e.target.value as ModAction['action']) ?? null,
                )
              }
              disabled={loading}
            >
              <option value="">Выберите действие</option>
              {ACTIONS.map(a => (
                <option key={a.action} value={a.action}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          {action && action.action !== 'deleteroom' && (
            <div className="field">
              <label>Целевое имя пользователя</label>
              <input
                value={target}
                onChange={e => setTarget(e.target.value)}
                placeholder="username"
                disabled={loading}
              />
            </div>
          )}
          {result && (
            <div className={`alert ${result.startsWith('Ошибка') ? 'alert-error' : 'alert-success'}`}>
              {result}
            </div>
          )}
        </div>
        <div className="modal-foot">
          <button className="btn btn-outline" onClick={onClose}>
            Закрыть
          </button>
          <button
            className="btn btn-danger"
            disabled={loading || !action || (action.action !== 'deleteroom' && !target)}
            onClick={sendMod}
            style={{ minWidth: 140 }}
          >
            {loading ? 'Выполняется…' : 'Выполнить'}
          </button>
        </div>
      </div>
    </div>
  );
}
