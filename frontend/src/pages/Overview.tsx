import { useEffect, useState, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { api } from '../api';
import type { DashboardResponse } from '../types';
import { useFullscreen } from '../contexts/FullscreenContext';

function barColorHex(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 70) return '#eab308';
  return '#ef4444';
}

export default function Overview() {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const { toggleOverview } = useFullscreen();

  useEffect(() => {
    api.getDashboard(month).then((d) => {
      setData(d);
      setLoading(false);
    }).catch(() => setLoading(false));

    // Auto-exit after 10 minutes
    const timer = setTimeout(() => {
      document.exitFullscreen().catch(() => {});
      toggleOverview();
    }, 600000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white text-2xl">
        טוען נתונים...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white text-2xl">
        <div>
          <p>שגיאה בטעינת נתונים</p>
          <button onClick={toggleOverview} className="mt-4 bg-blue-600 px-6 py-2 rounded-lg">
            חזור
          </button>
        </div>
      </div>
    );
  }

  const teams = [...new Set(data.employees.map((e) => e.team_name))];

  return (
    <div className="fixed inset-0 z-50 bg-gray-900 text-white overflow-hidden" dir="rtl">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-gray-800 flex items-center justify-between px-8 border-b border-gray-700 z-10">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">📊 לוח יעדים — מבט על</h1>
          <span className="text-gray-400 text-sm">
            {new Date().toLocaleDateString('he-IL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
        <div className="flex items-center gap-6">
          {/* Org average big */}
          <div className="text-center">
            <div className="text-xs text-gray-400">ממוצע ארגוני</div>
            <div className="text-3xl font-extrabold text-blue-400">
              {data.org_avg !== null ? `${data.org_avg}%` : '—'}
            </div>
          </div>
          <button
            onClick={toggleOverview}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            יציאה
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="pt-20 px-8 pb-8 h-full flex flex-col gap-6 overflow-auto">
        {/* Stat row */}
        <div className="grid grid-cols-4 gap-4 flex-shrink-0">
          <StatCard label="ממוצע ארגוני" value={data.org_avg !== null ? `${data.org_avg}%` : '—'} color="text-blue-400" icon="📊" />
          <StatCard label="עומדים ביעד" value={`${data.hitting_count} / ${data.total_employees}`} color="text-emerald-400" icon="🎯" />
          <StatCard label="הגיעו ל-100%" value={String(data.just_hit_goal.length)} color="text-purple-400" icon="🎉" />
          <StatCard label="השעה" value={new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} color="text-gray-400" icon="🕐" />
        </div>

        {/* Team charts row */}
        <div className="grid grid-cols-2 gap-6 flex-1 min-h-0">
          {teams.map((team) => {
            const members = data.employees.filter((e) => e.team_name === team);
            const teamAvg = data.team_averages[team];

            const chartData = members
              .flatMap((emp) =>
                emp.goals
                  .filter((g) => g.period_label || g.month === data.month)
                  .map((g) => ({
                    name: emp.name,
                    desc: g.goal_description,
                    pct: g.percent,
                    color: barColorHex(g.percent),
                  }))
              )
              .sort((a, b) => b.pct - a.pct);

            return (
              <div key={team} className="bg-gray-800 rounded-2xl p-5 flex flex-col">
                <div className="flex items-center gap-3 mb-4 flex-shrink-0">
                  <h2 className="text-xl font-bold">{team}</h2>
                  {teamAvg !== null && teamAvg !== undefined && (
                    <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                      teamAvg >= 90 ? 'bg-green-900 text-green-300' :
                      teamAvg >= 70 ? 'bg-yellow-900 text-yellow-300' :
                      'bg-red-900 text-red-300'
                    }`}>
                      {teamAvg}%
                    </span>
                  )}
                </div>

                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" />
                      <YAxis hide />
                      <XAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: '#9ca3af', fontSize: 13, fontWeight: 500 }}
                        height={40}
                      />
                      <Tooltip
                        contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                        formatter={(value: number, _: any, props: any) => [`${value}% — ${props.payload.desc}`, '']}
                      />
                      <Bar dataKey="pct" radius={[8, 8, 0, 0]} barSize={50} maxBarSize={70}>
                        {chartData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: string; color: string; icon: string }) {
  return (
    <div className="bg-gray-800 rounded-xl p-5 flex items-center gap-4">
      <div className="text-3xl">{icon}</div>
      <div>
        <div className="text-xs text-gray-400">{label}</div>
        <div className={`text-2xl font-extrabold ${color}`}>{value}</div>
      </div>
    </div>
  );
}
