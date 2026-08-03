import type { DashboardResponse, Employee, Goal } from './types';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || 'שגיאה בשרת');
  }
  return res.json();
}

export const api = {
  login: (username: string, password: string) =>
    request<{ username: string; team: string }>('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  changePassword: (username: string, current_password: string, new_password: string) =>
    request<{ message: string }>('/change-password', {
      method: 'POST',
      body: JSON.stringify({ username, current_password, new_password }),
    }),

  getDashboard: (month?: string, team?: string) => {
    const qs = new URLSearchParams();
    if (month) qs.set('month', month);
    if (team) qs.set('team', team);
    const q = qs.toString();
    return request<DashboardResponse>(`/dashboard${q ? `?${q}` : ''}`);
  },

  getEmployees: (team?: string) =>
    request<Employee[]>(`/employees${team ? `?team=${encodeURIComponent(team)}` : ''}`),

  addEmployee: (data: { name: string; team_name: string; role: string }) =>
    request<Employee>('/employees', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteEmployee: (employeeId: number) =>
    request<{ deleted: number }>(`/employees/${employeeId}`, {
      method: 'DELETE',
    }),

  getGoals: (params?: { employee_id?: number; month?: string; team?: string }) => {
    const qs = new URLSearchParams();
    if (params?.employee_id) qs.set('employee_id', String(params.employee_id));
    if (params?.month) qs.set('month', params.month);
    if (params?.team) qs.set('team', params.team);
    const q = qs.toString();
    return request<Goal[]>(`/goals${q ? `?${q}` : ''}`);
  },

  addGoal: (data: {
    employee_id: number;
    month: string;
    period_label?: string;
    goal_description: string;
    target_amount: number;
    current_amount?: number;
    unit: string;
  }) =>
    request<Goal>('/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateGoal: (goalId: number, current_amount: number) =>
    request<Goal>(`/goals/${goalId}`, {
      method: 'PATCH',
      body: JSON.stringify({ current_amount }),
    }),

  updateGoalFull: (goalId: number, data: {
    employee_id: number;
    month: string;
    period_label?: string;
    goal_description: string;
    target_amount: number;
    current_amount: number;
    unit: string;
  }) =>
    request<Goal>(`/goals/${goalId}/full`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteGoal: (goalId: number) =>
    request<{ deleted: number }>(`/goals/${goalId}`, {
      method: 'DELETE',
    }),

  getTeams: () => request<string[]>('/teams'),
};
