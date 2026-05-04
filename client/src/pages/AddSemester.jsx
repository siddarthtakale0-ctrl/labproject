import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlinePlusCircle, HiOutlineTrash, HiOutlineCheckCircle } from 'react-icons/hi2';
import { semesterAPI } from '../api';
import toast from 'react-hot-toast';

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
const GRADE_POINTS = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'D': 4, 'F': 0 };

const emptySubject = () => ({ id: Date.now(), subject_name: '', credits: 3, grade: 'A' });

export default function AddSemester() {
  const navigate = useNavigate();
  const [semesterNumber, setSemesterNumber] = useState('');
  const [subjects, setSubjects] = useState([emptySubject()]);
  const [loading, setLoading] = useState(false);

  const addSubject = () => setSubjects([...subjects, emptySubject()]);

  const removeSubject = (id) => {
    if (subjects.length === 1) { toast.error('At least one subject required'); return; }
    setSubjects(subjects.filter(s => s.id !== id));
  };

  const updateSubject = (id, field, value) => {
    setSubjects(subjects.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const calculatePreviewSGPA = () => {
    let totalWeighted = 0, totalCredits = 0;
    for (const s of subjects) {
      if (s.credits > 0 && s.grade) {
        totalWeighted += (GRADE_POINTS[s.grade] ?? 0) * s.credits;
        totalCredits += s.credits;
      }
    }
    return totalCredits > 0 ? (totalWeighted / totalCredits).toFixed(2) : '0.00';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!semesterNumber) { toast.error('Enter semester number'); return; }
    for (const s of subjects) {
      if (!s.subject_name.trim()) { toast.error('All subjects must have a name'); return; }
      if (s.credits <= 0) { toast.error('Credits must be positive'); return; }
    }
    setLoading(true);
    try {
      await semesterAPI.create({
        semester_number: parseInt(semesterNumber),
        subjects: subjects.map(s => ({ subject_name: s.subject_name, credits: parseInt(s.credits), grade: s.grade })),
      });
      toast.success('Semester added successfully!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add semester');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
          <span className="gradient-text">Add Semester</span>
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Enter your subjects and grades for the semester</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Semester Number */}
        <div className="glass-card p-6">
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Semester Number</label>
          <input type="number" value={semesterNumber} onChange={e => setSemesterNumber(e.target.value)} placeholder="e.g. 1" min="1" max="12" required
            className="w-full sm:w-48 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" style={inputStyle} />
        </div>

        {/* Subjects */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Subjects ({subjects.length})</h3>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="button" onClick={addSubject}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
              <HiOutlinePlusCircle className="w-4 h-4" /> Add Subject
            </motion.button>
          </div>

          <AnimatePresence mode="popLayout">
            {subjects.map((subject, index) => (
              <motion.div key={subject.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20, height: 0 }}
                layout className="mb-3 p-4 rounded-xl" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium px-2 py-0.5 rounded-md" style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>#{index + 1}</span>
                  <button type="button" onClick={() => removeSubject(subject.id)} className="p-1 rounded-lg hover:bg-red-500/10 text-red-400 transition">
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Subject Name</label>
                    <input type="text" value={subject.subject_name} onChange={e => updateSubject(subject.id, 'subject_name', e.target.value)}
                      placeholder="Mathematics" className="w-full px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }} />
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Credits</label>
                    <input type="number" value={subject.credits} onChange={e => updateSubject(subject.id, 'credits', parseInt(e.target.value) || 0)}
                      min="1" max="10" className="w-full px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }} />
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Grade</label>
                    <select value={subject.grade} onChange={e => updateSubject(subject.id, 'grade', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                      {GRADES.map(g => <option key={g} value={g}>{g} ({GRADE_POINTS[g]} pts)</option>)}
                    </select>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Preview SGPA */}
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Estimated SGPA</p>
            <p className="text-3xl font-bold gradient-text">{calculatePreviewSGPA()}</p>
          </div>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}>
            <HiOutlineCheckCircle className="w-5 h-5" /> {loading ? 'Saving...' : 'Save Semester'}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}
