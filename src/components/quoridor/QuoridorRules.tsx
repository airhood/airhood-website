import { ReactNode, useRef } from 'react';

// 설명용 5×5 작은 판. 색은 실제 판과 같다 (주황 = 나, 회색 = AI)
const STEP = 34;
const at = (i: number) => i * STEP + 14;

const Pawn = ({ x, y, ai }: { x: number; y: number; ai?: boolean }) => <circle cx={at(x)} cy={at(y)} r={10} className={ai ? 'fill-muted' : 'fill-signal'} />;
const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={at(x)} cy={at(y)} r={4.5} className="fill-signal opacity-70" />;
/** 가로벽은 (x, y) 칸 아래, 세로벽은 (x, y) 칸 오른쪽에서 시작해 두 칸 길이 */
const Wall = ({ x, y, v, bad }: { x: number; y: number; v?: boolean; bad?: boolean }) => (
  <rect
    x={x * STEP + (v ? 28 : 0)}
    y={y * STEP + (v ? 0 : 28)}
    width={v ? 6 : 62}
    height={v ? 62 : 6}
    rx={3}
    className={bad ? '' : 'fill-text'}
    fill={bad ? '#e5484d' : undefined}
  />
);
const Arrow = ({ d }: { d: string }) => <path d={d} fill="none" className="stroke-signal" strokeWidth={2.5} strokeLinecap="round" markerEnd="url(#quoridor-arrow)" />;

const rules: { title: string; text: string; art: ReactNode; goal?: boolean }[] = [
  {
    title: 'Goal',
    text: '반대편 끝줄에 먼저 닿으면 승리',
    goal: true,
    art: <><Pawn x={2} y={4} /><Pawn x={2} y={0} ai /><Arrow d={`M ${at(1)} ${at(3) + 8} V ${at(0) + 6}`} /></>,
  },
  {
    title: 'Move',
    text: '상하좌우로 한 칸',
    art: <><Pawn x={2} y={2} /><Dot x={1} y={2} /><Dot x={3} y={2} /><Dot x={2} y={1} /><Dot x={2} y={3} /></>,
  },
  {
    title: 'Jump',
    text: '상대가 바로 옆이면 건너뛰기',
    art: <><Pawn x={2} y={3} /><Pawn x={2} y={2} ai /><Dot x={2} y={1} /><Arrow d={`M ${at(2) - 12} ${at(3)} Q ${at(0) + 14} ${at(2)} ${at(2) - 12} ${at(1)}`} /></>,
  },
  {
    title: 'Diagonal',
    text: '상대 뒤가 막혔으면 옆으로',
    art: <><Wall x={1} y={1} /><Pawn x={2} y={3} /><Pawn x={2} y={2} ai /><Dot x={1} y={2} /><Dot x={3} y={2} /></>,
  },
  {
    title: 'Wall',
    text: '두 칸 길이, 한 사람당 10개.\n넘어갈 수 없습니다',
    art: <><Wall x={1} y={1} /><Wall x={2} y={2} v /><Pawn x={2} y={3} ai /></>,
  },
  {
    title: 'Illegal wall',
    text: '겹치거나 엇갈리기, 길을 완전히 막기',
    art: <><Wall x={1} y={2} /><Wall x={1} y={2} v bad /><path d="M 84 30 l 20 20 m 0 -20 l -20 20" stroke="#e5484d" strokeWidth={5} strokeLinecap="round" /></>,
  },
];

const Board = ({ goal, children }: { goal?: boolean; children: ReactNode }) => (
  <svg viewBox="0 0 164 164" className="mx-auto block w-full max-w-[10rem]" aria-hidden>
    {Array.from({ length: 25 }, (_, i) => {
      const x = i % 5, y = Math.floor(i / 5);
      const tint = goal && y === 0 ? 'fill-signal opacity-30' : goal && y === 4 ? 'fill-muted opacity-30' : 'fill-surface-2';
      return <rect key={i} x={x * STEP} y={y * STEP} width={28} height={28} rx={5} className={tint} />;
    })}
    {children}
  </svg>
);

export default function QuoridorRules() {
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<number>();
  const open = () => {
    clearTimeout(timer.current);
    const d = dialog.current!;
    d.removeAttribute('data-closing');
    if (!d.open) d.showModal();
    d.focus();
  };
  // 사라지는 애니메이션(0.16초)만큼 기다렸다 닫는다. 애니메이션 신호에 기대지 않아 항상 닫힌다
  const close = () => {
    dialog.current?.setAttribute('data-closing', '');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dialog.current?.close();
      dialog.current?.removeAttribute('data-closing');
    }, 160);
  };

  return (
    <>
      <button type="button" onClick={open} className="rounded-card bg-surface-2 px-4 py-2 font-bold text-text transition-colors hover:text-signal">
        Rules
      </button>
      {/* 바깥 어두운 부분을 누르거나 Esc 로도 닫힌다 */}
      <dialog
        ref={dialog}
        tabIndex={-1} // 열 때 닫기 버튼에 테두리가 생기지 않게 창에 초점을 둔다
        aria-labelledby="quoridor-rules-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        onCancel={(e) => { e.preventDefault(); close(); }} // Esc
        className={`popup m-auto max-h-[85vh] !outline-none w-[min(46rem,calc(100vw-2rem))] rounded-card bg-surface p-0 text-text backdrop:bg-black/70`}
      >
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h4 id="quoridor-rules-title" className="font-display text-2xl font-extrabold">Quoridor rules</h4>
            <button type="button" onClick={close} className="rounded-card bg-surface-2 px-4 py-2 font-bold transition-colors hover:text-signal">Close</button>
          </div>
          <p className="mb-6 font-ko">차례마다 <b>말 옮기기</b>나 <b>벽 놓기</b> 중 하나를 합니다.</p>
          {/* 화살촉 */}
          <svg width="0" height="0" className="absolute" aria-hidden>
            <marker id="quoridor-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" className="fill-signal" />
            </marker>
          </svg>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 font-ko sm:grid-cols-3">
            {rules.map((r) => (
              <li key={r.title} className="text-center">
                <Board goal={r.goal}>{r.art}</Board>
                <p className="mt-3 font-bold">{r.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{r.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 rounded-card bg-surface-2 p-4 text-center font-ko">점이 찍힌 칸을 누르면 이동하고, 칸 사이 틈을 누르면 벽이 놓입니다.</p>
        </div>
      </dialog>
    </>
  );
}
