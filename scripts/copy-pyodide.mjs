// 브라우저에서 파이썬을 돌리는 데 필요한 파일만 public/pyodide 로 복사한다 (git 에는 넣지 않음)
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('public/pyodide', { recursive: true });
for (const f of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  cpSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`);
}
