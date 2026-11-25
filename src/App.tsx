import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import Header from './components/layout/Header.tsx';
import Footer from './components/layout/Footer.tsx';
import BuildStrip from './components/layout/BuildStrip.tsx';
import Home from './pages/Home.tsx';
import Projects from './pages/Projects.tsx';
import ProjectDetail from './pages/ProjectDetail.tsx';
import Apps from './pages/Apps.tsx';
import { pageTransition } from './lib/motion.ts';
import './styles/globals.css';

// 뒤로/앞으로 가기(POP)는 떠나기 전 스크롤 위치로, 새 이동(PUSH)은 맨 위로.
// 이전 페이지가 사라진 뒤 새 페이지가 마운트된 시점에 처리해야 문서 높이가 확보된 상태다.
const scrollByKey = new Map<string, number>();
const shown = { key: '' };

const ScrollManager: React.FC = () => {
  const { key, hash } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    shown.key = key;
    if (hash) return;
    const target = type === 'POP' ? scrollByKey.get(key) ?? 0 : 0;
    window.scrollTo({ top: target, left: 0, behavior: 'instant' as ScrollBehavior });
    if (!target) return;
    // 이미지 등이 늦게 로드되어 높이가 모자라면 몇 프레임 더 맞춘다
    let tries = 0;
    let raf = requestAnimationFrame(function fix() {
      if (Math.abs(window.scrollY - target) > 1 && tries++ < 30) {
        window.scrollTo({ top: target, left: 0, behavior: 'instant' as ScrollBehavior });
        raf = requestAnimationFrame(fix);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [key, hash, type]);

  return null;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const currentKey = useRef(location.key);
  currentKey.current = location.key;

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const save = () => {
      // 전환 중(이전 페이지가 사라지며 높이가 줄어드는 중)에는 저장하지 않는다
      if (shown.key === currentKey.current) scrollByKey.set(shown.key, window.scrollY);
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageTransition}
      >
        <ScrollManager />
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
          <Route path="/apps" element={<Apps />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-ink text-text flex flex-col">
        <Header />

        <main className="flex-1">
          <AnimatedRoutes />
        </main>

        <Footer />
        <BuildStrip />
      </div>
    </BrowserRouter>
  );
};

export default App;
