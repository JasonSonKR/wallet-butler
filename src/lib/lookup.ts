import type { Category, LedgerData, Tag } from './data';

export function getCategory(data: LedgerData, id?: string): Category | undefined {
  if (!id) return undefined;
  return data.categories.find((c) => c.id === id);
}

export function getTag(data: LedgerData, id?: string): Tag | undefined {
  if (!id) return undefined;
  return data.tags.find((t) => t.id === id);
}

export function tagLabel(tag?: Tag): string {
  return tag ? `${tag.emoji} ${tag.name}` : '이름 없음';
}
