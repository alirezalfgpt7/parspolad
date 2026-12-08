import { describe, expect, it } from 'vitest';
import { mergeLiveChatMessages } from './liveChatMessages.ts';

describe('mergeLiveChatMessages', () => {
  it('deduplicates messages and keeps chronological order with id tie-breaking', () => {
    const merged = mergeLiveChatMessages(
      [
        { id: 3, created_at: '2026-01-01T10:02:00.000Z', body: 'latest' },
        { id: 1, created_at: '2026-01-01T10:00:00.000Z', body: 'first' },
      ],
      [
        { id: 2, created_at: '2026-01-01T10:01:00.000Z', body: 'middle' },
        { id: 3, created_at: '2026-01-01T10:02:00.000Z', body: 'latest updated' },
      ],
    );

    expect(merged.map((message) => message.id)).toEqual([1, 2, 3]);
    expect(merged[2].body).toBe('latest updated');
  });
});
