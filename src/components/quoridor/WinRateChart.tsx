import { useState } from 'react';

export interface Rate { turn: number; value: number } // value: AI 기준 0~1

const W = 560, H = 160, L = 40, R = 12, T = 10, B = 22;
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** AI 가 자기 수를 둘 때마다 본 승률. 탐색 트리에서 고른 수의 평균 평가값이다. */
export default function WinRateChart({ rates }: { rates: Rate[] }) {
  const [at, setAt] = useState<number>();
  const last = rates[rates.length - 1];
  const span = Math.max(last?.turn ?? 1, 10);
  const x = (turn: number) => L + ((turn - 1) / (span - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v) * (H - T - B);
  const shown = at === undefined ? last : rates[at];

  return (
    <figure className="mt-6">
      <figcaption className="mb-2 flex items-baseline justify-between gap-4">
        <span className="font-bold">AI win rate</span>
        {shown && (
          <span className="text-muted">
            AI move {shown.turn} <span className="ml-1 font-display text-2xl font-black text-text">{pct(shown.value)}</span>
          </span>
        )}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={last ? `AI win rate chart, latest ${pct(last.value)}` : 'AI win rate chart'}
        onPointerLeave={() => setAt(undefined)}
        onPointerMove={(e) => {
          if (!rates.length) return;
          const box = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * W;
          let best = 0;
          rates.forEach((r, i) => { if (Math.abs(x(r.turn) - px) < Math.abs(x(rates[best].turn) - px)) best = i; });
          setAt(best);
        }}
      >
        <rect width={W} height={H} fill="transparent" />
        {[1, 0.5, 0].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray={v === 0.5 ? '4 4' : undefined} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={11} className="fill-muted">{pct(v)}</text>
          </g>
        ))}
        <text x={L} y={H - 4} fontSize={11} className="fill-muted">1</text>
        <text x={W - R} y={H - 4} fontSize={11} textAnchor="end" className="fill-muted">move {span}</text>
        {shown && at !== undefined && <line x1={x(shown.turn)} x2={x(shown.turn)} y1={T} y2={H - B} className="stroke-muted" />}
        <polyline points={rates.map((r) => `${x(r.turn)},${y(r.value)}`).join(' ')} fill="none" className="stroke-text" strokeWidth={2} strokeLinejoin="round" />
        {shown && <circle cx={x(shown.turn)} cy={y(shown.value)} r={4.5} className="fill-text stroke-surface" strokeWidth={2} />}
      </svg>
      <p className="mt-2 text-sm text-muted">
        AI가 탐색 트리에서 고른 수의 평균 평가값입니다. 남은 거리와 벽 수로 계산한 값이라 실제 승리 확률과는 다를 수 있고, 탐색 없이 바로 둔 차례는 점이 없습니다.
      </p>
    </figure>
  );
}
