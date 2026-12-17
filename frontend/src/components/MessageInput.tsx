import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Paperclip, Send } from 'lucide-react';
import * as api from '../api';
import { uploadFile } from '../realtime';
import { absoluteDownloadUrl } from '../api';

export default function MessageInput({
  room,
  messages,
  username,
  token,
  onSend,
}: {
  room: api.Room;
  messages: api.Message[];
  username: string;
  token: string;
  onSend: (text: string) => void | Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const t = text.trim();
      if (!t) return;
      setText('');
      if (inputRef.current) inputRef.current.focus();
      await onSend(t);
      if (inputRef.current) inputRef.current.focus();
    },
    [text, onSend],
  );

  const handleFile = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) return;
      const file = files[0];
      setUploading(true);
      try {
        const path = await uploadFile(token, room.room_name, file, p =>
          setProgress(p.percent),
        );
        // Surface uploaded file as a message so it appears in history after sync.
        await onSend(`[Файл] ${file.name} — ${absoluteDownloadUrl(path)}`);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Ошибка загрузки файла');
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [token, room.room_name, onSend],
  );

  const disabled = !text.trim() || uploading;

  // Keep the text field always editable; only the send button is gated.
  useEffect(() => {
    if (inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  return (
    <div className="input-area">
      <div className="input-row">
        <label className="attach" title="Прикрепить файл">
          <Paperclip size={18} />
          <input type="file" accept="*" multiple={false} onChange={e =>
            handleFile(e.target.files)
          } style={{ display: 'none' }} />
        </label>
        <input
          ref={inputRef}
          className="message-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Сообщение…"
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
        />
        <button className="send-btn" disabled={disabled} type="button" onClick={handleSubmit} title="Отправить">
          {uploading ? `Загрузка ${progress}%` : <Send size={16} />}
        </button>
      </div>
      {uploading && (
        <div className="upload-progress">
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
          <span className="progress-text">Отправка файла…</span>
        </div>
      )}
    </div>
  );
}
