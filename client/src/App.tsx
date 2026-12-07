import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Landing from './pages/Landing';
import Projects from './pages/Projects';
import Studio from './pages/Studio';
import Published from './pages/Published';
import NotFound from './pages/NotFound';

export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/studio/:id" element={<Studio />} />
      <Route path="/p/:slug" element={<Published />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
