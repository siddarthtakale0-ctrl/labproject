import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HiOutlineAcademicCap, HiOutlineBookOpen, HiOutlineTrophy, HiOutlineArrowTrendingUp, HiOutlineArrowTrendingDown, HiOutlineDocumentArrowDown } from 'react-icons/hi2';
import { semesterAPI, exportAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const GRADE_POINTS = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'D': 4, 'F': 0 };

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [semRes, analyticsRes] = await Promise.all([semesterAPI.getAll(), semesterAPI.getAnalytics()]);
      setData({ ...semRes.data, ...analyticsRes.data });
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      toast.loading('Generating PDF...', { id: 'pdf' });
      const res = await exportAPI.downloadPDF();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'CGPA_Report.pdf'; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded!', { id: 'pdf' });
    } catch { toast.error('Failed to export PDF', { id: 'pdf' }); }
  };

  const handleExportCSV = async () => {
    try {
      const res = await exportAPI.downloadCSV();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'Grade_Summary.csv'; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV downloaded!');
    } catch { toast.error('Failed to export CSV'); }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
        <div className="skeleton h-48 rounded-2xl" />
      </div>
    );
  }

  const cgpa = data?.cgpa ?? 0;
  const totalSemesters = data?.totalSemesters ?? 0;
  const totalSubjects = data?.totalSubjects ?? 0;
  const avgGradePoint = data?.avgGradePoint ?? 0;
  const bestSem = data?.bestSemester;
  const worstSem = data?.worstSemester;
  const latestSGPA = data?.sgpaTrend?.length > 0 ? data.sgpaTrend[data.sgpaTrend.length - 1].sgpa : 0;

  const getCGPAColor = (val) => {
    if (val >= 9) return '#10b981';
    if (val >= 7) return '#6366f1';
    if (val >= 5) return '#f59e0b';
    return '#ef4444';
  };

  const statCards = [
    { label: 'Total Semesters', value: totalSemesters, icon: HiOutlineBookOpen, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
    { label: 'Total Subjects', value: totalSubjects, icon: HiOutlineAcademicCap, color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
    { label: 'Avg Grade Point', value: avgGradePoint, icon: HiOutlineTrophy, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Latest SGPA', value: latestSGPA, icon: HiOutlineArrowTrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Welcome back, <span className="gradient-text">{user?.name || 'Student'}</span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Here's your academic performance overview</p>
        </div>
        <div className="flex gap-2">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
            <HiOutlineDocumentArrowDown className="w-4 h-4" /> PDF
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
            <HiOutlineDocumentArrowDown className="w-4 h-4" /> CSV
          </motion.button>
        </div>
      </motion.div>

      {/* CGPA Highlight Card */}
      <motion.div variants={item} className="glass-card p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 opacity-10 rounded-full -translate-y-1/2 translate-x-1/2"
          style={{ background: `radial-gradient(circle, ${getCGPAColor(cgpa)}, transparent 70%)` }} />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="w-28 h-28 rounded-2xl flex flex-col items-center justify-center pulse-glow"
            style={{ background: `linear-gradient(135deg, ${getCGPAColor(cgpa)}22, ${getCGPAColor(cgpa)}11)`, border: `2px solid ${getCGPAColor(cgpa)}33` }}>
            <span className="text-3xl font-bold" style={{ color: getCGPAColor(cgpa) }}>{cgpa.toFixed(2)}</span>
            <span className="text-xs font-medium mt-1" style={{ color: 'var(--text-muted)' }}>CGPA</span>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Cumulative GPA</h2>
            <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>Your overall academic performance across {totalSemesters} semester{totalSemesters !== 1 ? 's' : ''}</p>
            <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: 'var(--bg-tertiary)' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${(cgpa / 10) * 100}%` }} transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${getCGPAColor(cgpa)}, ${getCGPAColor(cgpa)}aa)` }} />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>0</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>10</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <motion.div key={stat.label} whileHover={{ y: -2 }} className="glass-card p-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: stat.bg }}>
              <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Best & Worst Semester */}
      {bestSem && worstSem && (
        <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass-card p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)' }}>
              <HiOutlineArrowTrendingUp className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Best Semester</p>
              <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Semester {bestSem.number}</p>
              <p className="text-sm font-semibold text-emerald-500">SGPA: {bestSem.sgpa.toFixed(2)}</p>
            </div>
          </div>
          <div className="glass-card p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.1)' }}>
              <HiOutlineArrowTrendingDown className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Needs Improvement</p>
              <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Semester {worstSem.number}</p>
              <p className="text-sm font-semibold text-red-500">SGPA: {worstSem.sgpa.toFixed(2)}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* SGPA Trend Mini */}
      {data?.sgpaTrend?.length > 0 && (
        <motion.div variants={item} className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>SGPA Trend</h3>
          <div className="flex items-end gap-3 h-32">
            {data.sgpaTrend.map((s, i) => (
              <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${(s.sgpa / 10) * 100}%` }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="flex-1 rounded-t-lg relative group cursor-pointer min-w-[24px]"
                style={{ background: `linear-gradient(to top, #6366f1, #818cf8)` }}>
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--text-primary)' }}>{s.sgpa}</div>
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs" style={{ color: 'var(--text-muted)' }}>S{s.semester}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {totalSemesters === 0 && (
        <motion.div variants={item} className="glass-card p-12 text-center">
          <HiOutlineAcademicCap className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
          <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No semesters yet</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Add your first semester to see your dashboard come alive!</p>
        </motion.div>
      )}
    </motion.div>
  );
}
