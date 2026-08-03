import csv
import os
import threading
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Employee Goals Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
EMPLOYEES_FILE = os.path.join(DATA_DIR, "employees.csv")

# Team → team_key → goals file
TEAM_MAP = {
    "צוות טובי": "tovi",
    "צוות חיה": "chaya",
}

# Simple file-based password store (read/write from CSV)
PASSWORDS_FILE = os.path.join(DATA_DIR, "passwords.csv")

DEFAULT_CREDENTIALS = {
    "tobi":   {"password": "t1234", "team": "צוות טובי"},
    "chaya":  {"password": "c1234", "team": "צוות חיה"},
}

file_lock = threading.Lock()


def _ensure_passwords_file():
    """Create passwords file from defaults if it doesn't exist."""
    if not os.path.exists(PASSWORDS_FILE):
        rows = [
            {"username": u, "password": d["password"], "team": d["team"]}
            for u, d in DEFAULT_CREDENTIALS.items()
        ]
        _write_csv(PASSWORDS_FILE, rows, ["username", "password", "team"])


def _load_credentials() -> dict[str, dict[str, str]]:
    """Load credentials from CSV file."""
    _ensure_passwords_file()
    rows = _read_csv(PASSWORDS_FILE)
    return {r["username"]: {"password": r["password"], "team": r["team"]} for r in rows}


def _save_credentials(creds: dict[str, dict[str, str]]):
    """Save credentials back to CSV file."""
    rows = [
        {"username": u, "password": d["password"], "team": d["team"]}
        for u, d in creds.items()
    ]
    _write_csv(PASSWORDS_FILE, rows, ["username", "password", "team"])


def _goals_file_for_team(team_name: str) -> str:
    team_key = TEAM_MAP.get(team_name)
    if not team_key:
        raise HTTPException(status_code=400, detail=f"צוות לא מוכר: {team_name}")
    return os.path.join(DATA_DIR, f"{team_key}_goals.csv")


def _all_goals_files() -> list[str]:
    """Return all goals CSV paths for reading dashboard."""
    return [os.path.join(DATA_DIR, f"{k}_goals.csv") for k in TEAM_MAP.values()]


# ── Pydantic models ──────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


class EmployeeCreate(BaseModel):
    name: str
    team_name: str
    role: str


class GoalCreate(BaseModel):
    employee_id: int
    month: str
    period_label: Optional[str] = ""
    goal_description: str
    target_amount: float
    current_amount: float = 0.0
    unit: str = "%"


class GoalUpdate(BaseModel):
    current_amount: float


class GoalFullUpdate(BaseModel):
    employee_id: int
    month: str
    period_label: Optional[str] = ""
    goal_description: str
    target_amount: float
    current_amount: float = 0.0
    unit: str = "%"


class ChangePasswordRequest(BaseModel):
    username: str
    current_password: str
    new_password: str


# ── CSV helpers ──────────────────────────────────────────────────

def _read_csv(filepath: str) -> list[dict]:
    with open(filepath, "r", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _write_csv(filepath: str, rows: list[dict], fieldnames: list[str]):
    with open(filepath, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def _next_id(filepath: str, id_field: str) -> int:
    rows = _read_csv(filepath)
    if not rows:
        return 1
    return max(int(r[id_field]) for r in rows) + 1


GOAL_FIELDS = [
    "goal_id", "employee_id", "month", "period_label",
    "goal_description", "target_amount", "current_amount", "unit",
]


# ── Login ────────────────────────────────────────────────────────

@app.post("/login")
def login(req: LoginRequest):
    creds = _load_credentials()
    user = creds.get(req.username)
    if not user or user["password"] != req.password:
        raise HTTPException(status_code=401, detail="שם משתמש או סיסמה שגויים")
    return {"username": req.username, "team": user["team"]}


@app.post("/change-password")
def change_password(req: ChangePasswordRequest):
    with file_lock:
        creds = _load_credentials()
        user = creds.get(req.username)
        if not user or user["password"] != req.current_password:
            raise HTTPException(status_code=401, detail="סיסמה נוכחית שגויה")
        if len(req.new_password) < 3:
            raise HTTPException(status_code=400, detail="הסיסמה החדשה חייבת להכיל לפחות 3 תווים")
        creds[req.username]["password"] = req.new_password
        _save_credentials(creds)
    return {"message": "הסיסמה שונתה בהצלחה"}


# ── Employees ────────────────────────────────────────────────────

@app.get("/employees")
def get_employees(team: Optional[str] = Query(None)):
    with file_lock:
        employees = _read_csv(EMPLOYEES_FILE)
    if team:
        employees = [e for e in employees if e["team_name"] == team]
    return employees


@app.post("/employees")
def add_employee(emp: EmployeeCreate):
    # Validate team
    if emp.team_name not in TEAM_MAP:
        raise HTTPException(status_code=400, detail="שם צוות לא תקין")
    with file_lock:
        employees = _read_csv(EMPLOYEES_FILE)
        new_id = _next_id(EMPLOYEES_FILE, "employee_id")
        new_row = {
            "employee_id": str(new_id),
            "name": emp.name,
            "team_name": emp.team_name,
            "role": emp.role,
        }
        employees.append(new_row)
        _write_csv(EMPLOYEES_FILE, employees, ["employee_id", "name", "team_name", "role"])
        return new_row


@app.delete("/employees/{employee_id}")
def delete_employee(employee_id: int):
    with file_lock:
        employees = _read_csv(EMPLOYEES_FILE)
        before = len(employees)
        emp_to_delete = None
        for e in employees:
            if int(e["employee_id"]) == employee_id:
                emp_to_delete = e
                break
        if not emp_to_delete:
            raise HTTPException(status_code=404, detail="עובד לא נמצא")

        employees = [e for e in employees if int(e["employee_id"]) != employee_id]
        _write_csv(EMPLOYEES_FILE, employees, ["employee_id", "name", "team_name", "role"])

        # Also delete this employee's goals from their team file
        goals_file = _goals_file_for_team(emp_to_delete["team_name"])
        goals = _read_csv(goals_file)
        goals = [g for g in goals if int(g["employee_id"]) != employee_id]
        _write_csv(goals_file, goals, GOAL_FIELDS)

    return {"deleted": employee_id}


@app.get("/teams")
def get_teams():
    return list(TEAM_MAP.keys())


# ── Goals ────────────────────────────────────────────────────────

def _get_team_goals_file(employee_id: int) -> str:
    """Find which team file an employee belongs to."""
    with file_lock:
        employees = _read_csv(EMPLOYEES_FILE)
    for e in employees:
        if int(e["employee_id"]) == employee_id:
            return _goals_file_for_team(e["team_name"])
    raise HTTPException(status_code=404, detail="עובד לא נמצא")


@app.get("/goals")
def get_goals(
    employee_id: Optional[int] = Query(None),
    month: Optional[str] = Query(None),
    team: Optional[str] = Query(None),
):
    """Get goals. If team is specified, only that team's file is read."""
    with file_lock:
        if team:
            try:
                goals_files = [_goals_file_for_team(team)]
            except HTTPException:
                return []
        else:
            goals_files = _all_goals_files()

        all_goals = []
        for gf in goals_files:
            all_goals.extend(_read_csv(gf))

    if employee_id is not None:
        all_goals = [g for g in all_goals if int(g["employee_id"]) == employee_id]
    if month:
        all_goals = [g for g in all_goals if g["month"] == month]
    return all_goals


@app.post("/goals")
def add_goal(goal: GoalCreate):
    goals_file = _get_team_goals_file(goal.employee_id)
    with file_lock:
        new_id = _next_id(goals_file, "goal_id")
        new_row = {
            "goal_id": str(new_id),
            "employee_id": str(goal.employee_id),
            "month": goal.month,
            "period_label": goal.period_label or "",
            "goal_description": goal.goal_description,
            "target_amount": str(goal.target_amount),
            "current_amount": str(goal.current_amount),
            "unit": goal.unit,
        }
        goals = _read_csv(goals_file)
        goals.append(new_row)
        _write_csv(goals_file, goals, GOAL_FIELDS)
        return new_row


def _find_goal_and_file(goal_id: int) -> tuple[dict, str]:
    """Find a goal across all team files. Returns (goal_dict, filepath)."""
    with file_lock:
        for gf in _all_goals_files():
            goals = _read_csv(gf)
            for g in goals:
                if int(g["goal_id"]) == goal_id:
                    return g, gf
    raise HTTPException(status_code=404, detail="יעד לא נמצא")


@app.patch("/goals/{goal_id}")
def update_goal(goal_id: int, update: GoalUpdate):
    goal, goals_file = _find_goal_and_file(goal_id)
    with file_lock:
        goals = _read_csv(goals_file)
        for g in goals:
            if int(g["goal_id"]) == goal_id:
                g["current_amount"] = str(update.current_amount)
                _write_csv(goals_file, goals, GOAL_FIELDS)
                return g
        raise HTTPException(status_code=404, detail="יעד לא נמצא")


@app.patch("/goals/{goal_id}/full")
def update_goal_full(goal_id: int, update: GoalFullUpdate):
    goal, goals_file = _find_goal_and_file(goal_id)
    with file_lock:
        goals = _read_csv(goals_file)
        for g in goals:
            if int(g["goal_id"]) == goal_id:
                g["employee_id"] = str(update.employee_id)
                g["month"] = update.month
                g["period_label"] = update.period_label or ""
                g["goal_description"] = update.goal_description
                g["target_amount"] = str(update.target_amount)
                g["current_amount"] = str(update.current_amount)
                g["unit"] = update.unit
                _write_csv(goals_file, goals, GOAL_FIELDS)
                return g
        raise HTTPException(status_code=404, detail="יעד לא נמצא")


@app.delete("/goals/{goal_id}")
def delete_goal(goal_id: int):
    goal, goals_file = _find_goal_and_file(goal_id)
    with file_lock:
        goals = _read_csv(goals_file)
        before = len(goals)
        goals = [g for g in goals if int(g["goal_id"]) != goal_id]
        if len(goals) == before:
            raise HTTPException(status_code=404, detail="יעד לא נמצא")
        _write_csv(goals_file, goals, GOAL_FIELDS)
        return {"deleted": goal_id}


# ── Dashboard ────────────────────────────────────────────────────

@app.get("/dashboard")
def get_dashboard(month: Optional[str] = Query(None), team: Optional[str] = Query(None)):
    """Main analytics endpoint. Optionally filter by team."""
    if not month:
        month = datetime.now().strftime("%Y-%m")

    with file_lock:
        employees = _read_csv(EMPLOYEES_FILE)
        if team:
            employees = [e for e in employees if e["team_name"] == team]

        goals_files = [_goals_file_for_team(team)] if team else _all_goals_files()
        all_goals = []
        for gf in goals_files:
            all_goals.extend(_read_csv(gf))

    # Determine previous month
    year, mon = int(month[:4]), int(month[5:7])
    if mon == 1:
        prev_month = f"{year - 1}-12"
    else:
        prev_month = f"{year}-{mon - 1:02d}"

    # Helper: get avg % for an employee for a given month
    def _emp_avg(emp_id: str, target_month: str) -> Optional[float]:
        emp_goals = [
            g for g in all_goals
            if g["employee_id"] == emp_id and g["month"] == target_month
        ]
        if not emp_goals:
            return None
        pcts = []
        for g in emp_goals:
            tg = float(g["target_amount"])
            cur = float(g["current_amount"])
            pcts.append((cur / tg * 100) if tg > 0 else 0)
        return sum(pcts) / len(pcts)

    employee_data = []
    team_totals: dict[str, list[float]] = {}
    improved_count = 0
    hitting_count = 0
    just_hit_goals: list[dict] = []

    for emp in employees:
        eid = emp["employee_id"]
        current_goals = [
            g for g in all_goals
            if g["employee_id"] == eid
            and (g["month"] == month or (g["period_label"] and g["period_label"].strip()))
        ]

        goal_list = []
        pcts = []
        for g in current_goals:
            tg = float(g["target_amount"])
            cur = float(g["current_amount"])
            pct = (cur / tg * 100) if tg > 0 else 0
            pcts.append(pct)
            goal_list.append({
                "goal_id": int(g["goal_id"]),
                "month": g["month"],
                "period_label": g["period_label"],
                "goal_description": g["goal_description"],
                "target_amount": tg,
                "current_amount": cur,
                "unit": g["unit"],
                "percent": round(pct, 1),
            })

        current_avg = round(sum(pcts) / len(pcts), 1) if pcts else None
        prev_avg = _emp_avg(eid, prev_month)
        change = None
        change_str = None
        if current_avg is not None and prev_avg is not None:
            change = round(current_avg - prev_avg, 1)
            change_str = f"{'+' if change >= 0 else ''}{change}%"
            if change > 0:
                improved_count += 1

        if current_avg is not None and current_avg >= 100:
            hitting_count += 1

        emp_team = emp["team_name"]
        if current_avg is not None:
            team_totals.setdefault(emp_team, []).append(current_avg)

        if current_avg is not None and current_avg >= 100 and (prev_avg is None or prev_avg < 100):
            just_hit_goals.append({
                "name": emp["name"],
                "team": emp_team,
                "current_avg": current_avg,
            })

        employee_data.append({
            "employee_id": int(eid),
            "name": emp["name"],
            "team_name": emp_team,
            "role": emp["role"],
            "goals": goal_list,
            "current_avg": current_avg,
            "prev_avg": prev_avg,
            "change": change,
            "change_str": change_str,
        })

    team_averages = {
        t: round(sum(vals) / len(vals), 1) if vals else None
        for t, vals in team_totals.items()
    }

    all_vals = [v for vals in team_totals.values() for v in vals]
    org_avg = round(sum(all_vals) / len(all_vals), 1) if all_vals else None

    return {
        "month": month,
        "prev_month": prev_month,
        "org_avg": org_avg,
        "team_averages": team_averages,
        "employees": employee_data,
        "improved_count": improved_count,
        "hitting_count": hitting_count,
        "total_employees": len(employees),
        "just_hit_goal": just_hit_goals,
    }
