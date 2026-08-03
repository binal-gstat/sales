import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import type { DashboardResponse } from '../types';
import TopStatsCards from '../components/TopStatsCards';
import MonthPicker from '../components/MonthPicker';
import TeamView from '../components/TeamView';
import CelebrationBanner from '../components/CelebrationBanner';
import SkeletonLoader from '../components/SkeletonLoader';

export default function Dashboard() {
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.getDashboard(month);
      setData(result);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading && !data) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">דשבורד יעדים</h1>
          <MonthPicker value={month} onChange={setMonth} />
        </div>
        <SkeletonLoader />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center text-red-500 mt-10">
        <p>שגיאה בטעינת הנתונים</p>
        <p className="text-sm">{error}</p>
        <button
          onClick={fetchData}
          className="mt-3 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          נסה שוב
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">דשבורד יעדים</h1>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {/* Celebration */}
      <CelebrationBanner items={data.just_hit_goal} />

      {/* Top cards */}
      <TopStatsCards data={data} />

      {/* Team sections */}
      <TeamView data={data} onUpdated={fetchData} />
    </div>
  );
}
