import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { downloadLedger, parseLedger } from '../lib/exportImport';
import { useLedger } from '../store/useLedger';
import { useToast } from '../components/Toast';
import { Btn, Sheet } from '../components/ui';

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useLedger();
  const rename = useLedger((s) => s.rename);
  const replaceAll = useLedger((s) => s.replaceAll);
  const resetAll = useLedger((s) => s.resetAll);
  const show = useToast((s) => s.show);
  const [name, setName] = useState(data.memberName);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = () => {
    downloadLedger(data);
    show('JSON 파일로 내보냈어요');
  };

  const doImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = parseLedger(String(reader.result));
        replaceAll(next);
        show('가계부를 가져왔어요');
        onClose();
      } catch (err) {
        show(err instanceof Error ? err.message : '파일을 읽지 못했어요');
      }
    };
    reader.readAsText(file);
  };

  return (
    <Sheet open={open} onClose={onClose} title="설정" subtitle="이 기기에만 저장돼요">
      <div className="space-y-5 pb-3">
        <div>
          <label htmlFor="member" className="mb-1.5 block text-[11.5px] font-medium text-sub">
            내 이름
          </label>
          <div className="flex gap-2">
            <input
              id="member"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 rounded-2xl border border-line px-3.5 py-2.5 text-[14px]"
            />
            <Btn
              variant="line"
              className="shrink-0 whitespace-nowrap"
              onClick={() => {
                rename(name);
                show('이름을 바꿨어요');
              }}
            >
              저장
            </Btn>
          </div>
        </div>

        <div className="rounded-2xl bg-bg px-4 py-3 text-[11.5px] leading-relaxed text-sub">
          부부가 함께 쓰는 걸 전제로 만든 장부예요. 개인별 순위는 기본으로 보여주지 않고, 지출은 나무라지 않는 말로
          적어요. 알림은 하루 2건, 밤 10시부터 아침 8시까진 보내지 않아요.
        </div>

        <div className="space-y-2">
          <p className="text-[11.5px] font-medium text-sub">데이터</p>
          <button
            type="button"
            onClick={doExport}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-line px-4 py-3 text-left text-[13.5px] hover:bg-bg"
          >
            <Download size={16} className="text-sub" /> JSON으로 내보내기
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-line px-4 py-3 text-left text-[13.5px] hover:bg-bg"
          >
            <Upload size={16} className="text-sub" /> JSON 가져오기 (복원)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) doImport(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="space-y-2">
          <p className="text-[11.5px] font-medium text-sub">처음부터</p>
          {confirmReset ? (
            <div className="rounded-2xl bg-lovely-50 px-4 py-3">
              <p className="text-[12px] leading-relaxed text-ink">
                이 기기의 장부를 전부 지워요. 되돌릴 수 없어요.
                <br />
                먼저 JSON으로 내보내는 걸 권해요.
              </p>
              <div className="mt-2 flex gap-2">
                <Btn
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    resetAll();
                    setConfirmReset(false);
                    onClose();
                  }}
                >
                  지우기
                </Btn>
                <Btn size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                  그만두기
                </Btn>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex w-full items-center gap-2.5 rounded-2xl border border-line px-4 py-3 text-left text-[13.5px] text-sub hover:bg-bg"
            >
              <RotateCcw size={16} /> 전체 지우고 새로 시작
            </button>
          )}
        </div>

        <p className="pb-2 text-center text-[11px] text-sub">Lovely Ledger v2 · 이 기기 저장 · 서버 동기화는 다음 단계</p>
      </div>
    </Sheet>
  );
}
