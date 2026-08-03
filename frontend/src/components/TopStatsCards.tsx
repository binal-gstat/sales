import { useEffect, useState } from 'react';
import type { DashboardResponse } from '../types';
import { useDragOrder } from '../hooks/useDragOrder';

interface Props {
  data: DashboardResponse;
}

function AnimatedNumber({ target, suffix = '', decimals = 0 }: { target: number; suffix?: string; decimals?: number }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (target === 0) { setCurrent(0); return; }
    const duration = 800;
    const steps = 30;
    const increment = target / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      if (step >= steps) { setCurrent(target); clearInterval(timer); }
      else setCurrent((prev) => Math.min(prev + increment, target));
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target]);

  return <>{current.toFixed(decimals)}{suffix}</>;
}

interface CardDef {
  id: string;
  label: string;
  target: number;
  suffix: string;
  decimals: number;
  gradient: string;
  bgGradient: string;
  border: string;
  icon: string;
  textColor: string;
}

export default function TopStatsCards({ data }: Props) {
  const cardDefs: CardDef[] = [
    {
      id: 'org-avg',
      label: 'ממוצע ארגוני החודש',
      target: data.org_avg ?? 0,
      suffix: '%',
      decimals: 0,
      gradient: 'from-blue-500 to-blue-700',
      bgGradient: 'from-blue-50 to-blue-100',
      border: 'border-blue-200',
      icon: '📊',
      textColor: 'text-blue-800',
    },
    {
      id: 'hitting',
      label: 'עומדים ביעד 🎯',
      target: data.hitting_count,
      suffix: ` / ${data.total_employees}`,
      decimals: 0,
      gradient: 'from-emerald-500 to-emerald-700',
      bgGradient: 'from-emerald-50 to-emerald-100',
      border: 'border-emerald-200',
      icon: '🎯',
      textColor: 'text-emerald-800',
    },
    {
      id: 'just-hit',
      label: 'הגיעו החודש ל-100%',
      target: data.just_hit_goal.length,
      suffix: '',
      decimals: 0,
      gradient: 'from-purple-500 to-purple-700',
      bgGradient: 'from-purple-50 to-purple-100',
      border: 'border-purple-200',
      icon: '🎉',
      textColor: 'text-purple-800',
    },
  ];

  const { items, draggedIndex, dragOverIndex, handleDragStart, handleDragOver, handleDragEnd } =
    useDragOrder(cardDefs);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {items.map((card, i) => (
        <div
          key={card.id}
          draggable
          onDragStart={() => handleDragStart(i)}
          onDragOver={(e) => handleDragOver(e, i)}
          onDragEnd={handleDragEnd}
          className={`relative overflow-hidden rounded-xl border-2 ${card.border} bg-gradient-to-br ${card.bgGradient} p-5 text-center group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 animate-count-up cursor-grab active:cursor-grabbing ${
            dragOverIndex === i ? 'ring-4 ring-blue-300 scale-105' : ''
          } ${draggedIndex === i ? 'opacity-50 scale-95' : ''}`}
          style={{ animationDelay: `${i * 0.1}s` }}
        >
          {/* Drag handle hint */}
          <div className="absolute top-1 left-1/2 -translate-x-1/2 text-gray-300 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
            ⠿
          </div>
          {/* Icon watermark */}
          <div className="absolute -left-3 -bottom-3 text-5xl opacity-10 select-none">{card.icon}</div>
          <div className="relative z-10">
            <div className={`text-sm mb-1 ${card.textColor} opacity-80`}>{card.label}</div>
            <div className={`text-4xl font-extrabold bg-gradient-to-r ${card.gradient} bg-clip-text text-transparent`}>
              <AnimatedNumber target={card.target} suffix={card.suffix} decimals={card.decimals} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
