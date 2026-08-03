import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { useAuth } from '../contexts/AuthContext';
import LoginModal from '../components/LoginModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import EditGoalModal from '../components/EditGoalModal';
import type { Employee, Goal } from '../types';
import { monthLabel } from '../components/MonthPicker';

function getUserDisplayName(username: string): string {
  return username === 'tobi' ? 'טובי' : 'חיה';
}

export default function Manage() {
  const { user, logout } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [tab, setTab] = useState<'employees' | 'goals'>('employees');

  // Show login modal if not logged in
  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">ניהול</h1>
        <div className="text-center py-16">
          <p className="text-gray-500 mb-4">יש להתחבר כדי לגשת לניהול</p>
          <button
            onClick={() => setShowLogin(true)}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            התחבר
          </button>
          {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">ניהול</h1>
          <p className="text-sm text-gray-500">
            מחובר בתור {getUserDisplayName(user.username)} — צוות: {user.team}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowChangePassword(true)}
            className="text-sm text-blue-600 hover:text-blue-800 border border-blue-300 rounded-lg px-3 py-1"
          >
            שינוי סיסמה
          </button>
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-red-600 border rounded-lg px-3 py-1"
          >
            התנתק
          </button>
        </div>
      </div>

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b">
        <button
          onClick={() => setTab('employees')}
          className={`px-4 py-2 border-b-2 transition-colors ${
            tab === 'employees'
              ? 'border-blue-600 text-blue-600 font-medium'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          עובדים
        </button>
        <button
          onClick={() => setTab('goals')}
          className={`px-4 py-2 border-b-2 transition-colors ${
            tab === 'goals'
              ? 'border-blue-600 text-blue-600 font-medium'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          יעדים
        </button>
      </div>

      {tab === 'employees' ? <EmployeesSection team={user.team} /> : <GoalsSection team={user.team} />}
    </div>
  );
}

/* ─── Employees Section ─────────────────────────────────────── */

function EmployeesSection({ team }: { team: string }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchEmployees = useCallback(async () => {
    const emps = await api.getEmployees(team);
    setEmployees(emps);
  }, [team]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim()) return;
    setLoading(true);
    try {
      await api.addEmployee({ name: name.trim(), team_name: team, role: role.trim() });
      setName('');
      setRole('');
      fetchEmployees();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (empId: string, empName: string) => {
    if (!confirm(`האם למחוק את ${empName}? כל היעדים של עובד זה יימחקו גם כן.`)) return;
    try {
      await api.deleteEmployee(parseInt(empId));
      fetchEmployees();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Add form */}
      <div>
        <h2 className="text-lg font-semibold mb-4">הוסף עובד</h2>
        <form onSubmit={handleAdd} className="space-y-4 bg-white border rounded-xl p-5" autoComplete="off">
          <div>
            <label className="block text-sm mb-1">שם</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="הכנס שם עובד"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">צוות</label>
            <input
              value={team}
              disabled
              className="w-full border rounded-lg px-3 py-2 bg-gray-100 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">תפקיד</label>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="הכנס תפקיד"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? '...' : 'הוסף'}
          </button>
        </form>
      </div>

      {/* Employee list */}
      <div>
        <h2 className="text-lg font-semibold mb-4">רשימת עובדים ({employees.length})</h2>
        <div className="space-y-3">
          {employees.map((emp) => (
            <div key={emp.employee_id} className="bg-white border rounded-lg p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{emp.name}</div>
                <div className="text-sm text-gray-500">{emp.role}</div>
              </div>
              <button
                onClick={() => handleDelete(emp.employee_id, emp.name)}
                className="text-red-400 hover:text-red-600 text-lg"
                title="מחק עובד"
              >
                🗑
              </button>
            </div>
          ))}
          {employees.length === 0 && (
            <p className="text-gray-400">אין עובדים בצוות</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Goals Section ─────────────────────────────────────────── */

function GoalsSection({ team }: { team: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  // Form state
  const [employeeId, setEmployeeId] = useState('');
  const [month, setMonth] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('0');
  const [unit, setUnit] = useState('%');

  const fetchData = useCallback(async () => {
    const [emps, teamGoals] = await Promise.all([
      api.getEmployees(team),
      api.getGoals({ team }),
    ]);
    setEmployees(emps);
    setGoals(teamGoals);
    if (emps.length > 0 && !employeeId) {
      setEmployeeId(emps[0].employee_id);
    }
    if (!month) {
      const now = new Date();
      setMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    }
  }, [team]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !month || !goalDesc.trim() || !target) return;
    setLoading(true);
    try {
      await api.addGoal({
        employee_id: parseInt(employeeId),
        month,
        period_label: periodLabel.trim() || undefined,
        goal_description: goalDesc.trim(),
        target_amount: parseFloat(target),
        current_amount: parseFloat(current) || 0,
        unit,
      });
      setGoalDesc('');
      setTarget('');
      setCurrent('0');
      setPeriodLabel('');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (goalId: string) => {
    if (!confirm('האם למחוק את היעד?')) return;
    try {
      await api.deleteGoal(parseInt(goalId));
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getEmployeeName = (id: string) =>
    employees.find((e) => e.employee_id === id)?.name || `עובד #${id}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Add form */}
      <div>
        <h2 className="text-lg font-semibold mb-4">הוסף יעד</h2>
        <form onSubmit={handleAddGoal} className="space-y-4 bg-white border rounded-xl p-5">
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
            <label className="block text-sm mb-1">תווית תקופה (אופציונלי, לדוגמה: Q1-2026)</label>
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
              placeholder="תיאור היעד"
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
                placeholder="100"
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
            <div>
              <label className="block text-sm mb-1">יחידה</label>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-24 border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? '...' : 'הוסף יעד'}
          </button>
        </form>
      </div>

      {/* Goals list */}
      <div>
        <h2 className="text-lg font-semibold mb-4">רשימת יעדים ({goals.length})</h2>
        <div className="space-y-3 max-h-[70vh] overflow-y-auto">
          {goals.map((goal) => (
            <div key={goal.goal_id} className="bg-white border rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium">{goal.goal_description}</div>
                  <div className="text-sm text-gray-500">
                    {getEmployeeName(goal.employee_id)}
                    {' • '}
                    {goal.period_label
                      ? `${monthLabel(goal.month)} (${goal.period_label})`
                      : monthLabel(goal.month)}
                  </div>
                  <div className="text-sm mt-1">
                    {goal.current_amount} / {goal.target_amount} {goal.unit}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingGoal(goal)}
                    className="text-blue-400 hover:text-blue-600 text-sm"
                    title="ערוך יעד"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(goal.goal_id)}
                    className="text-red-400 hover:text-red-600 text-sm"
                    title="מחק יעד"
                  >
                    🗑
                  </button>
                </div>
              </div>
            </div>
          ))}
          {goals.length === 0 && (
            <p className="text-gray-400">אין יעדים בצוות</p>
          )}
        </div>
      </div>

      {/* Edit Goal Modal */}
      {editingGoal && (
        <EditGoalModal
          goal={editingGoal}
          employees={employees}
          onClose={() => setEditingGoal(null)}
          onSaved={() => {
            setEditingGoal(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
