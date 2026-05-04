import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { semesterAPI } from '../api';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isDark } = useTheme();

  useEffect(() => { fetchAnalytics(); }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await semesterAPI.getAnalytics();
      setData(res.data);
    } catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-72 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!data || data.sgpaTrend?.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No data yet</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Add semesters to see analytics</p>
      </div>
    );
  }

  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#334155' : '#e2e8f0';

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: textColor, font: { family: 'Inter' } } } },
    scales: {
      x: { ticks: { color: textColor }, grid: { color: gridColor } },
      y: { ticks: { color: textColor }, grid: { color: gridColor }, min: 0, max: 10 },
    },
  };

  // SGPA Line Chart
  const sgpaLineData = {
    labels: data.sgpaTrend.map(s => `Sem ${s.semester}`),
    datasets: [{
      label: 'SGPA', data: data.sgpaTrend.map(s => s.sgpa),
      borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)',
      tension: 0.4, fill: true, pointBackgroundColor: '#6366f1', pointBorderWidth: 2, pointRadius: 5,
    }],
  };

  // CGPA Trend Line
  const cgpaTrend = data.sgpaTrend.map((_, i, arr) => {
    const sum = arr.slice(0, i + 1).reduce((a, b) => a + b.sgpa, 0);
    return parseFloat((sum / (i + 1)).toFixed(2));
  });
  const cgpaLineData = {
    labels: data.sgpaTrend.map(s => `Sem ${s.semester}`),
    datasets: [
      { label: 'SGPA', data: data.sgpaTrend.map(s => s.sgpa), borderColor: '#6366f1', backgroundColor: 'transparent', tension: 0.4, borderDash: [5, 5], pointRadius: 3 },
      { label: 'CGPA', data: cgpaTrend, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', tension: 0.4, fill: true, pointBackgroundColor: '#10b981', pointRadius: 5 },
    ],
  };

  // Subject Performance Bar Chart
  const subjectData = {
    labels: data.subjectPerformance.map(s => s.name.length > 12 ? s.name.slice(0, 12) + '...' : s.name),
    datasets: [{
      label: 'Grade Points', data: data.subjectPerformance.map(s => s.gradePoint),
      backgroundColor: data.subjectPerformance.map((s) => {
        if (s.gradePoint >= 9) return '#10b981';
        if (s.gradePoint >= 7) return '#6366f1';
        if (s.gradePoint >= 5) return '#f59e0b';
        return '#ef4444';
      }),
      borderRadius: 8, borderSkipped: false,
    }],
  };

  // Grade Distribution Doughnut
  const gradeCounts = {};
  data.subjectPerformance.forEach(s => { gradeCounts[s.grade] = (gradeCounts[s.grade] || 0) + 1; });
  const gradeColors = { 'O': '#10b981', 'A+': '#06b6d4', 'A': '#6366f1', 'B+': '#8b5cf6', 'B': '#f59e0b', 'C': '#f97316', 'D': '#ef4444', 'F': '#dc2626' };
  const doughnutData = {
    labels: Object.keys(gradeCounts),
    datasets: [{
      data: Object.values(gradeCounts),
      backgroundColor: Object.keys(gradeCounts).map(g => gradeColors[g] || '#94a3b8'),
      borderWidth: 0, hoverOffset: 8,
    }],
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl sm:text-3xl font-bold"><span className="gradient-text">Analytics</span></h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Detailed visual analysis of your performance</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SGPA per Semester */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>SGPA per Semester</h3>
          <div className="h-64"><Line data={sgpaLineData} options={chartOptions} /></div>
        </motion.div>

        {/* CGPA Trend */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>CGPA Trend</h3>
          <div className="h-64"><Line data={cgpaLineData} options={chartOptions} /></div>
        </motion.div>

        {/* Subject Performance */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Subject Performance</h3>
          <div className="h-64"><Bar data={subjectData} options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales.y } } }} /></div>
        </motion.div>

        {/* Grade Distribution */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Grade Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: textColor, font: { family: 'Inter' }, padding: 12 } } }, cutout: '65%' }} />
          </div>
        </motion.div>
      </div>

      {/* Summary Stats */}
      <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold" style={{ color: '#6366f1' }}>{data.cgpa.toFixed(2)}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>CGPA</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold" style={{ color: '#10b981' }}>{data.bestSemester?.sgpa.toFixed(2) || '-'}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Best SGPA</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold" style={{ color: '#f59e0b' }}>{data.avgGradePoint}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Avg Grade Pt</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold" style={{ color: '#06b6d4' }}>{data.totalSubjects}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Total Subjects</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
