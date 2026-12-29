// AI 탐색이 화면을 멈추지 않도록 파이썬은 워커에서 돌린다
import { loadPyodide } from 'pyodide';
import bridge from './bridge.py?raw';

export type Request =
  | { type: 'new' }
  | { type: 'play'; action: number }
  | { type: 'ai'; seconds: number };

async function boot() {
  const py = await loadPyodide({ indexURL: '/pyodide/' });
  // 화면의 코드 뷰어에 보이는 것과 같은 파일을 그대로 실행한다
  const res = await fetch('/code/quoridor_ai.py');
  if (!res.ok) throw new Error('AI 코드를 불러올 수 없습니다.');
  py.FS.writeFile('quoridor_ai.py', await res.text());
  py.FS.writeFile('bridge.py', bridge);
  py.runPython('import sys; sys.path.insert(0, "."); import bridge');
  return py.pyimport('bridge');
}

const ready = boot();

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    const b = await ready;
    const json: string =
      data.type === 'new' ? b.new_game() : data.type === 'play' ? b.play(data.action) : b.ai_move(data.seconds);
    self.postMessage({ view: JSON.parse(json) });
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) });
  }
};
