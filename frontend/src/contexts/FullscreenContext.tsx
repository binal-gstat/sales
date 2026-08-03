import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';

interface FullscreenContextType {
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  isOverview: boolean;
  toggleOverview: () => void;
}

const FullscreenContext = createContext<FullscreenContextType | null>(null);

export function FullscreenProvider({ children }: { children: ReactNode }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOverview, setIsOverview] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  // Listen for F11 / Escape
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggleOverview = useCallback(() => {
    setIsOverview((prev) => !prev);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    }
  }, []);

  return (
    <FullscreenContext.Provider value={{ isFullscreen, toggleFullscreen, isOverview, toggleOverview }}>
      <div ref={containerRef}>
        {children}
      </div>
    </FullscreenContext.Provider>
  );
}

export function useFullscreen() {
  const ctx = useContext(FullscreenContext);
  if (!ctx) throw new Error('useFullscreen must be inside FullscreenProvider');
  return ctx;
}
