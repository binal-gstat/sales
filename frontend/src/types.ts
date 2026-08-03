export interface Employee {
  employee_id: string;
  name: string;
  team_name: string;
  role: string;
}

export interface Goal {
  goal_id: string;
  employee_id: string;
  month: string;
  period_label: string;
  goal_description: string;
  target_amount: string;
  current_amount: string;
  unit: string;
}

export interface GoalDisplay {
  goal_id: number;
  month: string;
  period_label: string;
  goal_description: string;
  target_amount: number;
  current_amount: number;
  unit: string;
  percent: number;
}

export interface EmployeeDashboard {
  employee_id: number;
  name: string;
  team_name: string;
  role: string;
  goals: GoalDisplay[];
  current_avg: number | null;
  prev_avg: number | null;
  change: number | null;
  change_str: string | null;
}

export interface JustHitGoal {
  name: string;
  team: string;
  current_avg: number;
}

export interface DashboardResponse {
  month: string;
  prev_month: string;
  org_avg: number | null;
  team_averages: Record<string, number | null>;
  employees: EmployeeDashboard[];
  improved_count: number;
  hitting_count: number;
  total_employees: number;
  just_hit_goal: JustHitGoal[];
}
