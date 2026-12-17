import { describe, expect, it } from 'vitest';
import { mergeMessages, nextCursor, messageKey, messageGroups, type Message } from '../src/api';

const m = (overrides: Partial<Message> = {}): Message => ({
  room_name: 'room',
  username: 'alice',
  created_at: '2024-01-01T00:00:00Z',
  text: 'hi',
  ...overrides,
});

describe('messageKey', () => {
  it('stable for identical messages', () => {
    const a = m(); const b = m();
    expect(messageKey(a)).toBe(messageKey(b));
  });
  it('differs when any field differs', () => {
    expect(messageKey(m({ text: 'a' }))).not.toBe(messageKey(m({ text: 'b' })));
  });
});

describe('mergeMessages', () => {
  it('dedupes by key and sorts chronologically', () => {
    const current = [m({ created_at: '2024-01-01T00:00:02Z', text: 'b' })];
    const incoming = [m({ created_at: '2024-01-01T00:00:01Z', text: 'a' }), m({ created_at: '2024-01-01T00:00:02Z', text: 'b' })];
    const merged = mergeMessages(current, incoming);
    expect(merged.map(x => x.text)).toEqual(['a', 'b']);
    expect(merged).toHaveLength(2);
  });
});

describe('nextCursor', () => {
  it('keeps previous when messages are older', () => {
    expect(nextCursor([m({ created_at: '2024-01-01T00:00:01Z' })], '2024-01-01T00:00:10Z'))
      .toBe('2024-01-01T00:00:10Z');
  });
  it('advances to the newest timestamp', () => {
    expect(nextCursor([m({ created_at: '2024-01-01T00:00:05Z' }), m({ created_at: '2024-01-01T00:00:09Z' })], '2024-01-01T00:00:01Z'))
      .toBe('2024-01-01T00:00:09Z');
  });
});

describe('messageGroups', () => {
  it('groups same-author messages within window', () => {
    const groups = messageGroups([
      m({ username: 'alice', created_at: '2024-01-01T00:00:00Z', text: 'a' }),
      m({ username: 'alice', created_at: '2024-01-01T00:01:00Z', text: 'b' }),
      m({ username: 'bob', created_at: '2024-01-01T00:02:00Z', text: 'c' }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].author).toBe('alice');
    expect(groups[0].items).toHaveLength(2);
    expect(groups[1].author).toBe('bob');
  });
  it('splits groups across window boundary', () => {
    const groups = messageGroups([
      m({ username: 'alice', created_at: '2024-01-01T00:00:00Z', text: 'a' }),
      m({ username: 'alice', created_at: '2024-01-01T00:06:00Z', text: 'b' }),
    ], 5 * 60_000);
    expect(groups).toHaveLength(2);
  });
});
