import { currentYm } from './date';
import { emptyData } from './data';
import type { LedgerData } from './data';

export function serialize(data: LedgerData): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2);
}

export function downloadLedger(data: LedgerData): void {
  const blob = new Blob([serialize(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lovely-ledger-${currentYm()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseLedger(text: string): LedgerData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('JSON 파일이 아니에요.');
  }
  if (!raw || typeof raw !== 'object') throw new Error('가계부 파일이 아니에요.');
  const obj = raw as Record<string, unknown>;
  if (obj.schema !== 'll2') {
    if (Array.isArray(obj.transactions) || Array.isArray(obj.assets)) {
      throw new Error('예전(v1) 가계부 파일이에요. 이번 버전에서는 아직 옮길 수 없어요.');
    }
    throw new Error('Lovely Ledger v2 파일이 아니에요.');
  }
  if (!Array.isArray(obj.txns) || !Array.isArray(obj.envelopes)) {
    throw new Error('파일 안에 내역·예산이 없어요.');
  }
  const base = emptyData();
  return {
    ...base,
    ...(obj as unknown as LedgerData),
    schema: 'll2',
  };
}
