import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { EmployeeDashboard, DashboardResponse, GoalDisplay } from '../types';
import { useDragOrder } from '../hooks/useDragOrder';
import EmployeeDetailModal from './EmployeeDetailModal';

interface Props {
  data: DashboardResponse;
  onUpdated: () => void;
}

function barColorHex(pct: number): string {
  if (pct >= 90) return '#22c55e';
  if (pct >= 70) return '#eab308';
  return '#ef4444';
}

function goalLabel(goal: GoalDisplay): string {
  return goal.percent >= 100 ? `${goal.goal_description} ✔` : goal.goal_description;
}

interface ChartEntry {
  empName: string;
  empAvg: number | null;
  goalDesc: string;
  percent: number;
  color: string;
}

/* ─── Custom Tooltip ─────────────────────────────────────────── */

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload[0]) return null;
  const entry: ChartEntry = payload[0].payload;
  return (
    <div className="bg-white rounded-xl shadow-xl border p-4 text-right min-w-[180px]">
      <div className="font-bold text-base mb-1">{entry.empName}</div>
      <div className="text-sm text-gray-500 mb-2">{entry.goalDesc}</div>
      <div className="flex items-center gap-2">
        <div className="text-2xl font-extrabold" style={{ color: entry.color }}>
          {entry.percent}%
        </div>
        <div className="text-xs text-gray-400">עמידה ביעד</div>
      </div>
      {entry.empAvg !== null && (
        <div className="text-xs text-gray-400 mt-1">ממוצע: {entry.empAvg}%</div>
      )}
    </div>
  );
}

/* ─── Dot indicator ──────────────────────────────────────────── */

function TeamDot({ avg }: { avg: number | null | undefined }) {
  if (avg === null || avg === undefined) return null;
  const color = avg >= 90 ? 'bg-green-500' : avg >= 70 ? 'bg-yellow-500' : 'bg-red-500';
  const pulse = avg >= 90 ? 'animate-pulse-glow' : '';
  return (
    <span className={`inline-block w-3 h-3 rounded-full ${color} ${pulse} ml-1`} />
  );
}

/* ─── Main component ─────────────────────────────────────────── */

export default function TeamView({ data, onUpdated }: Props) {
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDashboard | null>(null);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const teams = [...new Set(data.employees.map((e) => e.team_name))];
  const { items: orderedTeams, draggedIndex, dragOverIndex, handleDragStart, handleDragOver, handleDragEnd } =
    useDragOrder(teams);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {orderedTeams.map((team, ti) => {
        const members = data.employees.filter((e) => e.team_name === team);
        const teamAvg = data.team_averages[team];

        const chartData: ChartEntry[] = members
          .flatMap((emp) =>
            emp.goals
              .filter((g) => g.period_label || g.month === data.month)
              .map((g) => ({
                empName: emp.name,
                empAvg: emp.current_avg,
                goalDesc: goalLabel(g),
                percent: g.percent,
                color: barColorHex(g.percent),
              }))
          )
          .sort((a, b) => b.percent - a.percent);

        return (
          <div
            key={team}
            draggable
            onDragStart={() => handleDragStart(ti)}
            onDragOver={(e) => handleDragOver(e, ti)}
            onDragEnd={handleDragEnd}
            className={`animate-count-up transition-all duration-300 rounded-2xl ${
              dragOverIndex === ti ? 'ring-4 ring-blue-300 scale-[1.02]' : ''
            } ${draggedIndex === ti ? 'opacity-40 scale-95' : ''}`}
            style={{ animationDelay: '0.2s' }}
          >
            {/* Drag handle */}
            <div className="flex justify-center mb-1 opacity-0 hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing">
              <span className="text-gray-300 text-sm">⠿ ⠿ ⠿</span>
            </div>

            {/* Team header */}
            <div className="flex items-center gap-3 mb-4 bg-white rounded-xl border px-4 py-3 shadow-sm">
              <TeamDot avg={teamAvg} />
              <h3 className="text-lg font-bold">{team}</h3>
              {teamAvg !== null && teamAvg !== undefined && (
                <span
                  className={`px-3 py-1 rounded-full text-sm font-bold ml-auto ${
                    teamAvg >= 90 ? 'bg-green-100 text-green-700' :
                    teamAvg >= 70 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}
                >
                  {teamAvg}%
                </span>
              )}
            </div>

            {/* Bar chart */}
            <div className="bg-white border rounded-xl p-4 pt-6 shadow-sm" style={{ height: 340 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 25, right: 10, bottom: 10, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <YAxis hide />
                  <XAxis
                    type="category"
                    dataKey="empName"
                    fontSize={11}
                    tick={(props: any) => {
                      const { x, y, payload } = props;
                      const entry = chartData[payload.index];
                      return (
                        <g>
                          <text x={x} y={y + 10} textAnchor="middle" fill="#333" fontSize={11} fontWeight={600}>
                            {entry.empName}
                          </text>
                          <text x={x} y={y + 24} textAnchor="middle" fill="#999" fontSize={9}>
                            {entry.goalDesc.length > 16 ? entry.goalDesc.slice(0, 16) + '…' : entry.goalDesc}
                          </text>
                        </g>
                      );
                    }}
                    height={55}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }} />
                  <Bar
                    dataKey="percent"
                    radius={[8, 8, 0, 0]}
                    barSize={44}
                    maxBarSize={60}
                    onMouseEnter={(_: any, index: number) => setHoveredBar(index)}
                    onMouseLeave={() => setHoveredBar(null)}
                    label={({ x, y, width, value }) => (
                      <g>
                        <rect
                          x={x + width / 2 - 18}
                          y={y - 28}
                          width={36}
                          height={20}
                          rx={10}
                          fill="#1f2937"
                          opacity={0.85}
                        />
                        <text
                          x={x + width / 2}
                          y={y - 14}
                          textAnchor="middle"
                          fill="#fff"
                          fontSize={11}
                          fontWeight={700}
                        >
                          {value}%
                        </text>
                      </g>
                    )}
                  >
                    {chartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.color}
                        opacity={hoveredBar === null ? 1 : hoveredBar === i ? 1 : 0.45}
                        style={{
                          transition: 'opacity 0.25s, transform 0.2s',
                          transform: hoveredBar === i ? 'scaleY(1.04)' : 'scaleY(1)',
                          transformOrigin: 'bottom',
                        }}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}

      {/* Modal */}
      {selectedEmployee && (
        <EmployeeDetailModal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
          onUpdated={() => {
            setSelectedEmployee(null);
            onUpdated();
          }}
        />
      )}
    </div>
  );
}
