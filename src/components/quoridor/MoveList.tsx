import { useEffect, useRef } from 'react';

const FILES = 'abcdefghi';

/** 쿼리도 표기: 이동은 도착 칸(e2), 벽은 왼쪽 아래 칸 + h(가로)·v(세로) */
export function notation(a: number) {
  const d = a < 81 ? undefined : a < 162 ? 'h' : 'v';
  const i = a - (d === undefined ? 0 : d === 'h' ? 81 : 162);
  const x = i % 9, y = Math.floor(i / 9);
  // 세로 벽의 y 는 위쪽 칸 번호라 한 줄 내린다
  return `${FILES[x]}${d === 'v' ? y : y + 1}${d ?? ''}`;
}

export default function MoveList({ moves, me }: { moves: number[]; me: 0 | 1 }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [moves.length]);
  const rows = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));

  return (
    <div className="relative hidden w-44 shrink-0 sm:block">
      <div className="absolute inset-0 flex flex-col rounded-card bg-surface-2 p-5">
        {/* 왼쪽 열이 선공. 점 색은 판의 말 색과 같다 */}
        <div className="mb-3 grid grid-cols-[1.75rem_1fr_1fr] gap-2 border-b border-line pb-3">
          <span />
          {([0, 1] as const).map((side) => (
            <div key={side}>
              <span className={`mb-1.5 inline-block rounded px-1.5 py-0.5 text-xs ${side === 0 ? 'bg-text font-bold text-ink' : 'text-muted'}`}>
                {side === 0 ? 'First' : 'Second'}
              </span>
              <p className="flex items-center gap-1.5 font-bold">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${side === me ? 'bg-signal' : 'bg-muted'}`} />
                {side === me ? 'You' : 'AI'}
              </p>
            </div>
          ))}
        </div>
        <ol ref={box} className="min-h-0 flex-1 overflow-auto font-mono text-base tabular-nums">
          {rows.map((pair, i) => (
            <li key={i} className="grid grid-cols-[1.75rem_1fr_1fr] gap-2 py-1">
              <span className="text-muted">{i + 1}</span>
              {pair.map((a, k) => <span key={k}>{notation(a)}</span>)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
