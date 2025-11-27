
import React, { useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProjectProvider } from './src/context/ProjectContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { BackgroundWave } from './src/components/ui/BackgroundWave';
import Welcome from './src/pages/Welcome';
import CreateProject from './src/pages/CreateProject';
import AreaSetup from './src/pages/AreaSetup';
import ProjectDashboard from './src/pages/ProjectDashboard';
import ItemEditor from './src/pages/ItemEditor';
import SpecBookView from './src/pages/SpecBookView';

const AppRoutes: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/create" element={<CreateProject />} />
            <Route path="/project/:projectId/setup-areas" element={<AreaSetup />} />
            <Route path="/project/:projectId" element={<ProjectDashboard />} />
            <Route path="/project/:projectId/category/:categoryId" element={<ProjectDashboard />} />
            <Route path="/project/:projectId/item/:itemId" element={<ItemEditor />} />
            <Route path="/project/:projectId/export" element={<SpecBookView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

const App: React.FC = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        audioCtxRef.current = new AudioContext();
      }
    } catch (e) {
      console.warn("Web Audio API not supported");
    }

    const playTapSound = () => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      try {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.04, ctx.currentTime); 
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.05);
        oscillator.onended = () => {
            oscillator.disconnect();
            gainNode.disconnect();
        };
      } catch (e) { }
    };

    window.addEventListener('mousedown', playTapSound);
    return () => {
      window.removeEventListener('mousedown', playTapSound);
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  return (
    <ThemeProvider>
      <ProjectProvider>
          <BackgroundWave />
          <HashRouter>
              <AppRoutes />
          </HashRouter>
      </ProjectProvider>
    </ThemeProvider>
  );
};

export default App;
