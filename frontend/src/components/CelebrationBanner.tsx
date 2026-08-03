import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import type { JustHitGoal } from '../types';

interface Props {
  items: JustHitGoal[];
}

const STORAGE_KEY = 'celebrated_employees';

function getCelebrated(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function markCelebrated(names: string[]) {
  const existing = getCelebrated();
  names.forEach((n) => existing.add(n));
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing]));
}

export default function CelebrationBanner({ items }: Props) {
  const [visible, setVisible] = useState(false);
  const [newHits, setNewHits] = useState<JustHitGoal[]>([]);

  useEffect(() => {
    if (items.length === 0) return;

    const celebrated = getCelebrated();
    const fresh = items.filter((i) => !celebrated.has(i.name));

    if (fresh.length > 0) {
      setNewHits(fresh);
      setVisible(true);

      // Fire confetti
      confetti({
        particleCount: 200,
        spread: 120,
        origin: { y: 0.3, x: 0.5 },
        colors: ['#22c55e', '#3b82f6', '#eab308', '#a855f7', '#f59e0b'],
      });

      // Mark as seen so it won't show again
      markCelebrated(fresh.map((i) => i.name));
    }
  }, [items]);

  // Separate effect for auto-hide timer — runs whenever visible becomes true
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      setVisible(false);
      setNewHits([]);
    }, 30000);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 pointer-events-none">
      <div className="bg-white rounded-2xl shadow-2xl p-10 text-center max-w-lg mx-4 animate-bounce-in pointer-events-auto">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold mb-2">
          {newHits.length === 1
            ? `${newHits[0].name} השיגה את היעד!`
            : `${newHits.length} עובדים השיגו את היעד!`}
        </h2>
        <div className="space-y-2 mt-4">
          {newHits.map((h) => (
            <div key={h.name} className="text-lg">
              <span className="font-medium">{h.name}</span>
              {' — '}
              <span className="text-green-600 font-bold">{h.current_avg}%</span>
              {' • '}
              <span className="text-gray-500">{h.team}</span>
            </div>
          ))}
        </div>
        <button
          onClick={() => setVisible(false)}
          className="mt-6 bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600 text-lg"
        >
          כל הכבוד!
        </button>
      </div>
    </div>
  );
}
