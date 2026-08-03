import { useState } from 'react';
import { api } from '../api';
import type { Employee, Goal } from '../types';

interface Props {
  goal: Goal;
  employees: Employee[];
  onClose: () => void;
  onSaved: () => void;
}

export default function EditGoalModal({ goal, employees, onClose, onSaved }: Props) {
  const [employeeId, setEmployeeId] = useState(goal.employee_id);
  const [month, setMonth] = useState(goal.month);
  const [periodLabel, setPeriodLabel] = useState(goal.period_label || '');
  const [goalDesc, setGoalDesc] = useState(goal.goal_description);
  const [target, setTarget] = useState(goal.target_amount);
  const [current, setCurrent] = useState(goal.current_amount);
  const unit = goal.unit;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !month || !goalDesc.trim() || !target) return;
    setLoading(true);
    setError('');
    try {
      await api.updateGoalFull(parseInt(goal.goal_id), {
        employee_id: parseInt(employeeId),
        month,
        period_label: periodLabel.trim() || undefined,
        goal_description: goalDesc.trim(),
        target_amount: parseFloat(target),
        current_amount: parseFloat(current) || 0,
        unit,
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || 'שגיאה בעדכון');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 m-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">עריכת יעד</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
          <div>
            <label className="block text-sm mb-1">עובד</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {employees.map((emp) => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.name} — {emp.role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">חודש</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">תווית תקופה (אופציונלי)</label>
            <input
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="להשאיר ריק ליעד חודשי"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">תיאור היעד</label>
            <input
              value={goalDesc}
              onChange={(e) => setGoalDesc(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-sm mb-1">יעד</label>
              <input
                type="number"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="any"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm mb-1">ביצוע נוכחי</label>
              <input
                type="number"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="any"
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'שומר...' : 'שמור שינויים'}
          </button>
        </form>
      </div>
    </div>
  );
}
