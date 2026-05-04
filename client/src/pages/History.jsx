import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlinePencilSquare, HiOutlineTrash, HiOutlineXMark, HiOutlineCheckCircle, HiOutlineChevronDown, HiOutlineChevronUp, HiOutlinePlusCircle } from 'react-icons/hi2';
import { semesterAPI } from '../api';
import toast from 'react-hot-toast';

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
const GRADE_POINTS = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'D': 4, 'F': 0 };

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function History() {
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => { fetchSemesters(); }, []);

  const fetchSemesters = async () => {
    try {
      const res = await semesterAPI.getAll();
      setSemesters(res.data.semesters);
    } catch { toast.error('Failed to load history'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    try {
      await semesterAPI.delete(id);
      setSemesters(prev => prev.filter(s => s.id !== id));
      toast.success('Semester deleted');
      setDeleteId(null);
    } catch { toast.error('Failed to delete'); }
  };

  const startEdit = (sem) => {
    setEditingId(sem.id);
    setEditData({
      semester_number: sem.semester_number,
      subjects: sem.subjects.map(s => ({ ...s, _id: s.id || Date.now() + Math.random() })),
    });
  };

  const addEditSubject = () => {
    setEditData(prev => ({ ...prev, subjects: [...prev.subjects, { _id: Date.now(), subject_name: '', credits: 3, grade: 'A' }] }));
  };

  const removeEditSubject = (id) => {
    if (editData.subjects.length <= 1) { toast.error('At least one subject required'); return; }
    setEditData(prev => ({ ...prev, subjects: prev.subjects.filter(s => s._id !== id) }));
  };

  const updateEditSubject = (id, field, value) => {
    setEditData(prev => ({ ...prev, subjects: prev.subjects.map(s => s._id === id ? { ...s, [field]: value } : s) }));
  };

  const handleUpdate = async () => {
    if (!editData.subjects.every(s => s.subject_name.trim() && s.credits > 0)) {
      toast.error('All subjects must have name and credits'); return;
    }
    try {
      await semesterAPI.update(editingId, {
        semester_number: editData.semester_number,
        subjects: editData.subjects.map(s => ({ subject_name: s.subject_name, credits: parseInt(s.credits), grade: s.grade })),
      });
      toast.success('Semester updated!');
      setEditingId(null);
      fetchSemesters();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to update'); }
  };

  const getGradeColor = (grade) => {
    const pt = GRADE_POINTS[grade] ?? 0;
    if (pt >= 9) return '#10b981'; if (pt >= 7) return '#6366f1'; if (pt >= 5) return '#f59e0b'; return '#ef4444';
  };

  const inputStyle = { background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' };

  if (loading) {
    return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>;
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl sm:text-3xl font-bold"><span className="gradient-text">History</span></h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>View and manage all your semesters</p>
      </motion.div>

      {semesters.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No semesters found</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Add your first semester to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {semesters.map((sem) => (
            <motion.div key={sem.id} variants={item} layout className="glass-card overflow-hidden">
              {/* Semester Header */}
              <div className="flex items-center justify-between p-5 cursor-pointer" onClick={() => setExpandedId(expandedId === sem.id ? null : sem.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
                    {sem.semester_number}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Semester {sem.semester_number}</h3>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{sem.subjects?.length || 0} subjects</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right mr-2">
                    <p className="text-lg font-bold" style={{ color: '#6366f1' }}>{parseFloat(sem.sgpa).toFixed(2)}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>SGPA</p>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); startEdit(sem); }} className="p-2 rounded-lg hover:bg-indigo-500/10 transition" style={{ color: '#6366f1' }}>
                    <HiOutlinePencilSquare className="w-4 h-4" />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setDeleteId(sem.id); }} className="p-2 rounded-lg hover:bg-red-500/10 transition text-red-400">
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                  {expandedId === sem.id ? <HiOutlineChevronUp className="w-4 h-4" style={{ color: 'var(--text-muted)' }} /> : <HiOutlineChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
                </div>
              </div>

              {/* Expanded Subjects */}
              <AnimatePresence>
                {expandedId === sem.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t" style={{ borderColor: 'var(--border-color)' }}>
                    <div className="p-5">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr style={{ color: 'var(--text-muted)' }}>
                              <th className="text-left pb-3 font-medium text-xs">Subject</th>
                              <th className="text-center pb-3 font-medium text-xs">Credits</th>
                              <th className="text-center pb-3 font-medium text-xs">Grade</th>
                              <th className="text-center pb-3 font-medium text-xs">Points</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sem.subjects?.map((sub, i) => (
                              <tr key={sub.id || i} className="border-t" style={{ borderColor: 'var(--border-color)' }}>
                                <td className="py-3" style={{ color: 'var(--text-primary)' }}>{sub.subject_name}</td>
                                <td className="py-3 text-center" style={{ color: 'var(--text-secondary)' }}>{sub.credits}</td>
                                <td className="py-3 text-center">
                                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold" style={{ background: `${getGradeColor(sub.grade)}22`, color: getGradeColor(sub.grade) }}>
                                    {sub.grade}
                                  </span>
                                </td>
                                <td className="py-3 text-center font-medium" style={{ color: 'var(--text-primary)' }}>{GRADE_POINTS[sub.grade] ?? 0}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-card p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Delete Semester?</h3>
              <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setDeleteId(null)} className="px-4 py-2 rounded-xl text-sm font-medium" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>Cancel</button>
                <button onClick={() => handleDelete(deleteId)} className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-red-500 hover:bg-red-600">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingId && editData && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setEditingId(null)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="glass-card p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Edit Semester {editData.semester_number}</h3>
                <button onClick={() => setEditingId(null)} className="p-1"><HiOutlineXMark className="w-5 h-5" style={{ color: 'var(--text-muted)' }} /></button>
              </div>
              <div className="space-y-3">
                {editData.subjects.map((sub, idx) => (
                  <div key={sub._id} className="p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-medium" style={{ color: '#6366f1' }}>#{idx + 1}</span>
                      <button onClick={() => removeEditSubject(sub._id)} className="text-red-400 hover:bg-red-500/10 p-1 rounded"><HiOutlineTrash className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="text" value={sub.subject_name} onChange={e => updateEditSubject(sub._id, 'subject_name', e.target.value)} placeholder="Subject"
                        className="px-3 py-2 rounded-lg text-sm outline-none" style={inputStyle} />
                      <input type="number" value={sub.credits} onChange={e => updateEditSubject(sub._id, 'credits', parseInt(e.target.value) || 0)} min="1"
                        className="px-3 py-2 rounded-lg text-sm outline-none" style={inputStyle} />
                      <select value={sub.grade} onChange={e => updateEditSubject(sub._id, 'grade', e.target.value)} className="px-3 py-2 rounded-lg text-sm outline-none" style={inputStyle}>
                        {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={addEditSubject} className="w-full mt-3 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5"
                style={{ border: '1px dashed var(--border-color)', color: 'var(--text-secondary)' }}>
                <HiOutlinePlusCircle className="w-4 h-4" /> Add Subject
              </button>
              <div className="flex gap-3 justify-end mt-4">
                <button onClick={() => setEditingId(null)} className="px-4 py-2 rounded-xl text-sm font-medium" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>Cancel</button>
                <button onClick={handleUpdate} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
                  <HiOutlineCheckCircle className="w-4 h-4" /> Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
