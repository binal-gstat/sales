import { useState } from 'react';
import type { EmployeeDashboard, GoalDisplay } from '../types';
import { api } from '../api';

interface Props {
  employee: EmployeeDashboard;
  onClose: () => void;
  onUpdated: () => void;
}

function GoalRow({ goal, onUpdate }: { goal: GoalDisplay; onUpdate: () => void }) {
  const [amount, setAmount] = useState(String(goal.current_amount));
  const [saving, setSaving] = useState(false);

  const handleUpdate = async () => {
    const num = parseFloat(amount);
    if (isNaN(num) || num < 0) return;
    setSaving(true);
    try {
      await api.updateGoal(goal.goal_id, num);
      onUpdate();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const pctColor =
    goal.percent >= 90 ? 'text-green-600' :
    goal.percent >= 70 ? 'text-yellow-600' : 'text-red-600';

  const barColor =
    goal.percent >= 90 ? 'bg-green-500' :
    goal.percent >= 70 ? 'bg-yellow-500' : 'bg-red-500';

  const periodInfo = goal.period_label
    ? ` (${goal.period_label})`
    : ` (${goal.month})`;

  return (
    <div className="border rounded-lg p-4 mb-3">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="font-medium">{goal.goal_description}</span>
          <span className="text-sm text-gray-500 mr-2">{periodInfo}</span>
        </div>
        <span className={`font-bold ${pctColor}`}>{goal.percent}%</span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
        <div
          className={`${barColor} h-3 rounded-full transition-all`}
          style={{ width: `${Math.min(goal.percent, 100)}%` }}
        />
      </div>

      <div className="text-sm text-gray-600 mb-3">
        {goal.current_amount} / {goal.target_amount} {goal.unit}
      </div>

      {/* Inline update */}
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border rounded px-2 py-1 w-24 text-sm"
          step="any"
        />
        <button
          onClick={handleUpdate}
          disabled={saving}
          className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? '...' : 'עדכן'}
        </button>
      </div>
    </div>
  );
}

export default function EmployeeDetailModal({ employee, onClose, onUpdated }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 m-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold">{employee.name}</h2>
            <p className="text-sm text-gray-500">
              {employee.team_name} • {employee.role}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
            ✕
          </button>
        </div>

        {/* Current average */}
        {employee.current_avg !== null && (
          <div className="bg-blue-50 rounded-lg p-4 mb-6 text-center">
            <div className="text-sm text-blue-600">ממוצע נוכחי</div>
            <div className="text-3xl font-bold text-blue-700">{employee.current_avg}%</div>
            {employee.change_str && (
              <div className={`text-sm mt-1 ${employee.change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                vs חודש קודם: {employee.change_str}
              </div>
            )}
          </div>
        )}

        {/* Goals list */}
        <h3 className="font-semibold mb-3">יעדים</h3>
        {employee.goals.length === 0 ? (
          <p className="text-gray-400">אין יעדים לתקופה זו</p>
        ) : (
          employee.goals.map((goal) => (
            <GoalRow key={goal.goal_id} goal={goal} onUpdate={onUpdated} />
          ))
        )}
      </div>
    </div>
  );
}
