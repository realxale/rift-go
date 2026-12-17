import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import * as api from './api';
import { connectRealtime } from './realtime';
import ChatScreen from './pages/ChatScreen';
import AuthScreen from './pages/AuthScreen';

export default function App() {
  const [session, setSession] = useLocalStorage<{ username: string; token: string } | null>(
    'rift_session',
    null,
  );
  const [mode, setMode] = useState<'auth' | 'chat'>(session ? 'chat' : 'auth');
  const [error, setError] = useState<string | null>(null);

  const clearSession = () => {
    setSession(null);
    setMode('auth');
    setError(null);
  };

  const handleAuth = useCallback(
    async (username: string, password: string, kind: 'reg' | 'auth') => {
      setError(null);
      try {
        if (kind === 'reg') await api.register(username, password);
        const s = await api.authenticate(username, password);
        setSession(s);
        setMode('chat');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Ошибка входа');
      }
    },
    [setSession, setMode],
  );

  return (
    <div className="app">
      {mode === 'auth' ? (
        <AuthScreen onAuth={handleAuth} error={error} />
      ) : (
        <ChatScreen session={session!} onSignOut={clearSession} />
      )}
    </div>
  );
}
