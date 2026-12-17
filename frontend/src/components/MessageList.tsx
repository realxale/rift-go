import { Check, Download, Paperclip, Trash2 } from 'lucide-react';
import * as api from '../api';

const FILE_LINK_RE = /(https?:\/\/[^\s<]+|[^\s<]*\/download\?path=[^\s<]+)/g;

type FileInfo = { name: string; url: string };

function extractFiles(text: string): FileInfo[] {
  const files: FileInfo[] = [];
  let match: RegExpExecArray | null;
  FILE_LINK_RE.lastIndex = 0;
  while ((match = FILE_LINK_RE.exec(text))) {
    const url = match[1];
    const tail = url.split('?path=')[1] ?? url.split('/').pop() ?? url;
    const name = decodeURIComponent(tail).split('/').pop() || 'Файл';
    files.push({ name, url });
  }
  return files;
}

export default function MessageList({
  room,
  messages,
  username,
  onDelete,
}: {
  room: api.Room;
  messages: api.Message[];
  username: string;
  onDelete?: (text: string) => void;
}) {
  const groups = api.messageGroups(messages, 5 * 60_000);

  return (
    <div className="message-list">
      <div className="messages-scroll">
        {groups.map((group, gi) => (
          <div key={gi} className="msg-group">
            <div className="group-author">{group.author}</div>
            <div className="group-items">
              {group.items.map((m, i) => {
                const own = m.username === username;
                const last = i === group.items.length - 1;
                const showTime = last || i === 0;
                const files = extractFiles(m.text);
                return (
                  <div
                    key={api.messageKey(m)}
                    className={`message ${own ? 'own' : 'other'}`}
                    onMouseEnter={(e) => {
                      if (own) {
                        const btn = e.currentTarget.querySelector('.msg-delete');
                        if (btn) (btn as HTMLElement).style.display = 'flex';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (own) {
                        const btn = e.currentTarget.querySelector('.msg-delete');
                        if (btn) (btn as HTMLElement).style.display = 'none';
                      }
                    }}
                  >
                    <button
                      className="msg-delete"
                      title="Удалить"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete?.(m.text);
                      }}
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                    <div className="message-bubble">
                      {files.length > 0 ? (
                        <>
                          <div className="message-files">
                            {files.map((f, fi) => (
                              <a
                                key={fi}
                                href={f.url}
                                download
                                rel="noopener noreferrer"
                                target="_blank"
                                className="file-card"
                              >
                                <Paperclip size={14} />
                                <span className="file-name">{f.name}</span>
                                <Download size={14} className="file-download" />
                              </a>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="message-text">
                          {m.text.split('\n').map((line, li) => (
                            <span key={li} style={{ whiteSpace: 'pre-wrap' }}>
                              {line}
                              {li < m.text.split('\n').length - 1 && <br />}
                            </span>
                          ))}
                        </div>
                      )}
                      {showTime && (
                        <time className="message-time">
                          {new Date(m.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                      )}
                      {own && last && <Check className="message-status" size={12} strokeWidth={2} />}
                    </div>
                    {!own && <div className="message-author">{m.username}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {messages.length === 0 && (
          <div className="empty-chat">Сообщений пока нет. Напишите первое.</div>
        )}
      </div>
    </div>
  );
}
