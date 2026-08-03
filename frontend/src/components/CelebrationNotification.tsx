import { useEffect } from 'react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import type { JustHitGoal } from '../types';

interface Props {
  items: JustHitGoal[];
}

export default function CelebrationNotification({ items }: Props) {
  useEffect(() => {
    if (items.length === 0) return;

    // Fire confetti once
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.1, x: 0.9 },
      colors: ['#22c55e', '#3b82f6', '#eab308', '#a855f7'],
    });

    // Show a toast per employee
    items.forEach((item, i) => {
      setTimeout(() => {
        toast.success(
          `${item.name} 🎉 השיגה את היעד! (${item.current_avg}%)`,
          { duration: 5000 }
        );
      }, i * 600);
    });
  }, [items]);

  return null;
}
