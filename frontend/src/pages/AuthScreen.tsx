import { useCallback, useState, type FormEvent } from 'react';
import { LogIn, UserPlus, Mail, Lock, AlertCircle, CheckCircle } from 'lucide-react';
import * as api from '../api';

export default function AuthScreen({
  onAuth,
  error,
}: {
  onAuth: (username: string, password: string, kind: 'reg' | 'auth') => void;
  error: string | null;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<'reg' | 'auth'>('auth');

  const submit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!username || !password) return;
      if (username.length < 5 || username.length > 20) {
        setLocalError('Логин должен быть от 5 до 20 символов');
        return;
      }
      if (password.length < 5 || password.length > 20) {
        setLocalError('Пароль должен быть от 5 до 20 символов');
        return;
      }
      setLocalError(null);
      setLoading(true);
      await onAuth(username, password, kind);
      setLoading(false);
    },
    [username, password, kind, onAuth],
  );

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-header">
          {kind === 'auth' ? <LogIn className="icon" size={28} /> : <UserPlus className="icon" size={28} />}
          <h1>{kind === 'auth' ? 'Вход' : 'Регистрация'}</h1>
          <p className="subtitle">
            {kind === 'auth' ? 'Войдите в аккаунт Rift' : 'Создайте новый аккаунт'}
          </p>
        </div>
        <form onSubmit={submit} className="auth-form">
          <div className="field">
            <Mail className="field-icon" size={18} />
            <input
              autoCapitalize="none"
              autoComplete={kind === 'reg' ? 'new-username' : 'username'}
              maxLength={20}
              minLength={5}
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Имя пользователя"
            />
          </div>
          <div className="field">
            <Lock className="field-icon" size={18} />
            <input
              autoComplete={kind === 'reg' ? 'new-password' : 'current-password'}
              maxLength={20}
              minLength={5}
              required
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Пароль"
            />
          </div>
          <button className="btn btn-primary" disabled={loading} type="button" onClick={() => submit()}>
            {loading ? '…' : kind === 'auth' ? 'Войти' : 'Создать'}
          </button>
          <p className="toggle" onClick={() => setKind(kind === 'auth' ? 'reg' : 'auth')}>
            {kind === 'auth'
              ? 'Нет аккаунта? Создать'
              : 'Уже есть аккаунт? Войти'}
          </p>
        </form>
        {error || localError && (
          <div className="alert alert-error">{error ?? localError}</div>
        )}
      </div>
      <div className="auth-footer">
        Rift Messenger &nbsp;·&nbsp; WebSocket + PostgreSQL backend
      </div>
    </div>
  );
}
