export interface LiveChatMessagePageMeta {
  has_more: boolean;
  before_id: number | null;
  before_created_at: string | null;
}

export function mergeLiveChatMessages<T extends { id: number; created_at?: string | null }>(current: T[], incoming: T[]): T[] {
  const messages = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => messages.set(message.id, message));
  return [...messages.values()].sort((first, second) => {
    const firstTime = first.created_at ? Date.parse(first.created_at) : Number.NaN;
    const secondTime = second.created_at ? Date.parse(second.created_at) : Number.NaN;

    return Number.isFinite(firstTime) && Number.isFinite(secondTime) && firstTime !== secondTime
      ? firstTime - secondTime
      : first.id - second.id;
  });
}
