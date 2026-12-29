import { useEffect, useRef, useState } from 'react';
import type { Request } from '../../quoridor/worker.ts';
import WinRateChart, { Rate } from './WinRateChart.tsx';
import MoveList from './MoveList.tsx';
import QuoridorRules from './QuoridorRules.tsx';

interface View {
  pos: [number, number];
  left: [number, number];
  walls: [number, number, number][]; // x, y, 방향(0 가로, 1 세로)
  turn: 0 | 1;
  winner: 0 | 1 | null;
  legal: number[];
  visits: number | null; // AI 가 둔 직후에만 값이 있다
  rate: number | null;
  last: number | null; // 방금 둔 수
}

// 시작 전에도 판을 보여 준다 (파이썬을 불러오기 전)
const INITIAL: View = { pos: [4, 76], left: [10, 10], walls: [], turn: 0, winner: null, legal: [], visits: null, rate: null, last: null };

const CELL = 48;
const GAP = 12;
const STEP = CELL + GAP;
const SIZE = 9 * CELL + 8 * GAP;

const chip = (on: boolean) =>
  `rounded-card px-4 py-2 font-bold transition-colors ${on ? 'bg-signal text-ink' : 'bg-surface text-text hover:bg-surface-2'}`;

export default function QuoridorGame() {
  const worker = useRef<Worker>();
  const [view, setView] = useState<View>();
  const [busy, setBusy] = useState<'load' | 'ai' | 'play'>();
  const [error, setError] = useState('');
  const [me, setMe] = useState<0 | 1>(0); // 0 = 선공
  const [seconds, setSeconds] = useState(2);
  const [hover, setHover] = useState<number>();
  const [visits, setVisits] = useState<number>();
  const [rates, setRates] = useState<Rate[]>([]);
  const aiTurn = useRef(0);
  const [moves, setMoves] = useState<number[]>([]);
  const settings = useRef({ me, seconds });
  settings.current = { me, seconds };

  useEffect(() => () => worker.current?.terminate(), []);

  const send = (req: Request) => worker.current!.postMessage(req);
  const askAi = () => {
    setBusy('ai');
    send({ type: 'ai', seconds: settings.current.seconds });
  };

  const start = () => {
    setError('');
    setVisits(undefined);
    setRates([]);
    setMoves([]);
    aiTurn.current = 0;
    setHover(undefined);
    setView(undefined);
    // 생각 중에 새 판을 누를 수 있으므로 워커를 새로 만든다
    worker.current?.terminate();
    const w = new Worker(new URL('../../quoridor/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = ({ data }: MessageEvent<{ view?: View; error?: string }>) => {
      if (!data.view) {
        setError(data.error ?? '알 수 없는 오류가 발생했습니다.');
        setBusy(undefined);
        return;
      }
      const v = data.view;
      setView(v);
      if (v.last != null) setMoves((list) => [...list, v.last!]);
      const byAi = v.visits != null;
      if (byAi) {
        setVisits(v.visits!);
        aiTurn.current += 1;
      }
      // 판이 끝나면 결과(AI 승 100%, 패 0%)를 마지막 점으로 찍는다
      const value = v.winner !== null ? (v.winner === settings.current.me ? 0 : 1) : v.rate;
      if (value != null && (byAi || v.winner !== null)) {
        const turn = byAi ? aiTurn.current : aiTurn.current + 1;
        setRates((list) => [...list, { turn, value }]);
      }
      if (v.winner === null && v.turn !== settings.current.me) askAi();
      else setBusy(undefined);
    };
    w.onerror = () => {
      setError('파이썬 실행 환경을 불러올 수 없습니다.');
      setBusy(undefined);
    };
    setBusy('load');
    send({ type: 'new' });
  };

  const myTurn = !!view && !busy && view.winner === null && view.turn === me;
  const play = (action: number) => {
    if (!myTurn) return;
    setHover(undefined);
    setBusy('play');
    send({ type: 'play', action });
  };

  // 내 말이 항상 아래에서 위로 가도록 뒤집는다
  const row = (y: number) => (me === 0 ? 8 - y : y);
  const gapRow = (y: number) => (me === 0 ? 7 - y : y); // y 행과 y+1 행 사이
  const wallRect = (x: number, y: number, d: number) => {
    const py = d === 0 ? y : y - 1; // 세로 벽의 y 는 위쪽 칸 번호
    const cx = x * STEP + CELL + GAP / 2;
    const cy = gapRow(py) * STEP + CELL + GAP / 2;
    const long = CELL * 2 + GAP;
    return d === 0
      ? { x: cx - long / 2, y: cy - GAP / 2, width: long, height: GAP, cx, cy }
      : { x: cx - GAP / 2, y: cy - long / 2, width: GAP, height: long, cx, cy };
  };
  const wallOf = (a: number) => {
    const d = a < 162 ? 0 : 1;
    const i = a - (d === 0 ? 81 : 162);
    return [i % 9, Math.floor(i / 9), d] as const;
  };

  const board = view ?? INITIAL;
  const idle = !view && !busy;

  const status = error
    ? error
    : busy === 'load'
      ? '파이썬을 불러오는 중입니다. 처음에는 몇 초 걸립니다.'
      : busy === 'ai'
        ? 'AI가 생각하는 중입니다.'
        : !view
          ? ''
          : view.winner !== null
            ? view.winner === me ? '이겼습니다.' : 'AI가 이겼습니다.'
            : '내 차례입니다. 칸을 눌러 이동하거나, 칸 사이를 눌러 벽을 놓으세요.';

  return (
    <section>
      <h3 className="mb-4 font-display text-2xl font-extrabold">Play against the AI</h3>
      <div className="rounded-card bg-surface p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            {([0, 1] as const).map((s) => (
              <button key={s} type="button" disabled={!!view && view.winner === null} onClick={() => { setMe(s); setView(undefined); setVisits(undefined); setRates([]); setMoves([]); }} className={`${chip(me === s)} disabled:opacity-50`}>
                {s === 0 ? 'First' : 'Second'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted">Thinking time</span>
            {[1, 2, 4.5].map((s) => (
              <button key={s} type="button" onClick={() => setSeconds(s)} className={chip(seconds === s)}>{s}s</button>
            ))}
          </div>
          {!idle && (
            <button type="button" onClick={start} className="rounded-card bg-surface-2 px-5 py-2 font-bold text-text transition-colors hover:text-signal">
              New game
            </button>
          )}
          <div className="ml-auto">
            <QuoridorRules />
          </div>
        </div>

        <p className="mb-4 min-h-6 text-muted" role="status">{status}</p>

        <div className="mx-auto max-w-[57rem]">
            <p className="mb-2 flex justify-between sm:pl-48 sm:pr-32">
              <span><span className="mr-2 inline-block h-3 w-3 rounded-full bg-muted" />AI</span>
              {!!visits && <span className="text-muted">Last search: {visits.toLocaleString()} visits</span>}
            </p>
            <div className="flex flex-col items-stretch gap-4 sm:flex-row">
            <MoveList moves={moves} me={me} />
            <div className="relative min-w-0 flex-1">
            <svg viewBox={`-22 0 ${SIZE + 22} ${SIZE + 22}`} className="block w-full select-none" role="img" aria-label="Quoridor board">
              {Array.from({ length: 9 }, (_, i) => (
                <g key={i} className="fill-muted" fontSize={14}>
                  <text x={i * STEP + CELL / 2} y={SIZE + 18} textAnchor="middle">{'abcdefghi'[i]}</text>
                  <text x={-10} y={row(i) * STEP + CELL / 2 + 5} textAnchor="end">{i + 1}</text>
                </g>
              ))}
              {Array.from({ length: 81 }, (_, a) => {
                const x = (a % 9) * STEP;
                const y = row(Math.floor(a / 9)) * STEP;
                const can = myTurn && board.legal.includes(a);
                return (
                  <g key={a} onClick={() => can && play(a)} className={can ? 'cursor-pointer' : ''}>
                    <rect x={x} y={y} width={CELL} height={CELL} rx={8} className={`fill-surface-2 ${can ? 'hover:opacity-70' : ''}`} />
                    {can && <circle cx={x + CELL / 2} cy={y + CELL / 2} r={6} className="fill-signal opacity-60" />}
                  </g>
                );
              })}
              {board.pos.map((p, who) => (
                <circle
                  key={who}
                  cx={(p % 9) * STEP + CELL / 2}
                  cy={row(Math.floor(p / 9)) * STEP + CELL / 2}
                  r={16}
                  className={`pointer-events-none ${who === me ? 'fill-signal' : 'fill-muted'}`}
                />
              ))}
              {board.walls.map(([x, y, d]) => {
                const { cx: _, cy: __, ...r } = wallRect(x, y, d);
                return <rect key={`${x}-${y}-${d}`} {...r} rx={4} className="fill-text" />;
              })}
              {hover !== undefined && myTurn && (() => {
                const { cx: _, cy: __, ...r } = wallRect(...wallOf(hover));
                return <rect {...r} rx={4} className="pointer-events-none fill-signal" />;
              })()}
              {myTurn && board.legal.filter((a) => a >= 81).map((a) => {
                const [x, y, d] = wallOf(a);
                const { cx, cy } = wallRect(x, y, d);
                // 교차점 양옆(가로) 또는 위아래(세로)의 틈이 누르는 영역
                const hit = d === 0
                  ? { x: cx - CELL / 2, y: cy - GAP / 2, width: CELL, height: GAP }
                  : { x: cx - GAP / 2, y: cy - CELL / 2, width: GAP, height: CELL };
                return (
                  <rect key={a} {...hit} fill="transparent" className="cursor-pointer" onMouseEnter={() => setHover(a)} onMouseLeave={() => setHover(undefined)} onClick={() => play(a)} />
                );
              })}
            </svg>
              {idle && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <button type="button" onClick={start} className="rounded-card bg-signal px-8 py-4 font-display text-xl font-extrabold text-ink shadow-lg transition-transform hover:scale-105">
                    Start
                  </button>
                </div>
              )}
            </div>
            {/* 남은 벽: 판 오른쪽 가운데에 위는 AI, 아래는 나 */}
            <div className="order-first flex shrink-0 gap-3 sm:order-none sm:w-28 sm:flex-col sm:justify-center">
              {([['AI', board.left[1 - me], 'bg-muted'], ['You', board.left[me], 'bg-signal']] as const).map(([who, n, dot]) => (
                <div key={who} className="flex-1 rounded-card bg-surface-2 py-3 text-center sm:flex-none sm:py-4">
                  <p className="text-sm text-muted"><span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${dot}`} />{who} walls</p>
                  <p className="mt-1 font-display text-4xl font-black tabular-nums">{n}</p>
                </div>
              ))}
            </div>
            </div>
          {!idle && <WinRateChart rates={rates} />}
        </div>
      </div>
    </section>
  );
}
