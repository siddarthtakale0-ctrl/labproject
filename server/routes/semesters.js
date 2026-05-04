const express = require('express');
const { pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Grade point mapping (10-point scale)
const GRADE_POINTS = {
  'O': 10,
  'A+': 9,
  'A': 8,
  'B+': 7,
  'B': 6,
  'C': 5,
  'D': 4,
  'F': 0,
};

/**
 * Calculate SGPA from subjects
 * SGPA = Σ(grade_points × credits) / Σ(credits)
 */
function calculateSGPA(subjects) {
  let totalWeighted = 0;
  let totalCredits = 0;

  for (const subject of subjects) {
    const gradePoint = GRADE_POINTS[subject.grade] ?? 0;
    totalWeighted += gradePoint * subject.credits;
    totalCredits += subject.credits;
  }

  return totalCredits > 0 ? parseFloat((totalWeighted / totalCredits).toFixed(2)) : 0;
}

/**
 * POST /api/semester
 * Add a new semester with subjects
 */
router.post('/', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { semester_number, subjects } = req.body;
    const studentId = req.user.id;

    if (!semester_number || !subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ error: 'Semester number and at least one subject are required.' });
    }

    // Validate all subjects
    for (const subject of subjects) {
      if (!subject.subject_name || !subject.credits || !subject.grade) {
        return res.status(400).json({ error: 'Each subject must have a name, credits, and grade.' });
      }
      if (!GRADE_POINTS.hasOwnProperty(subject.grade)) {
        return res.status(400).json({ error: `Invalid grade: ${subject.grade}. Valid grades: ${Object.keys(GRADE_POINTS).join(', ')}` });
      }
    }

    // Calculate SGPA
    const sgpa = calculateSGPA(subjects);

    await connection.beginTransaction();

    // Insert semester
    const [semResult] = await connection.query(
      'INSERT INTO semesters (student_id, semester_number, sgpa) VALUES (?, ?, ?)',
      [studentId, semester_number, sgpa]
    );

    const semesterId = semResult.insertId;

    // Insert subjects
    const subjectValues = subjects.map(s => [semesterId, s.subject_name, s.credits, s.grade]);
    await connection.query(
      'INSERT INTO subjects (semester_id, subject_name, credits, grade) VALUES ?',
      [subjectValues]
    );

    await connection.commit();

    res.status(201).json({
      message: 'Semester added successfully',
      semester: {
        id: semesterId,
        semester_number,
        sgpa,
        subjects,
      },
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'This semester number already exists.' });
    }
    console.error('Add semester error:', error);
    res.status(500).json({ error: 'Server error while adding semester.' });
  } finally {
    connection.release();
  }
});

/**
 * GET /api/semesters
 * Fetch all semesters with subjects for the logged-in student
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get all semesters
    const [semesters] = await pool.query(
      'SELECT * FROM semesters WHERE student_id = ? ORDER BY semester_number ASC',
      [studentId]
    );

    // Get subjects for each semester
    const semestersWithSubjects = await Promise.all(
      semesters.map(async (sem) => {
        const [subjects] = await pool.query(
          'SELECT * FROM subjects WHERE semester_id = ? ORDER BY id ASC',
          [sem.id]
        );
        return { ...sem, subjects };
      })
    );

    // Calculate CGPA
    const cgpa = semesters.length > 0
      ? parseFloat((semesters.reduce((sum, s) => sum + parseFloat(s.sgpa), 0) / semesters.length).toFixed(2))
      : 0;

    res.json({
      semesters: semestersWithSubjects,
      cgpa,
      totalSemesters: semesters.length,
    });
  } catch (error) {
    console.error('Fetch semesters error:', error);
    res.status(500).json({ error: 'Server error while fetching semesters.' });
  }
});

/**
 * GET /api/semester/:id
 * Fetch a single semester with subjects
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const studentId = req.user.id;
    const semesterId = req.params.id;

    const [semesters] = await pool.query(
      'SELECT * FROM semesters WHERE id = ? AND student_id = ?',
      [semesterId, studentId]
    );

    if (semesters.length === 0) {
      return res.status(404).json({ error: 'Semester not found.' });
    }

    const [subjects] = await pool.query(
      'SELECT * FROM subjects WHERE semester_id = ? ORDER BY id ASC',
      [semesterId]
    );

    res.json({ semester: { ...semesters[0], subjects } });
  } catch (error) {
    console.error('Fetch semester error:', error);
    res.status(500).json({ error: 'Server error while fetching semester.' });
  }
});

/**
 * PUT /api/semester/:id
 * Update a semester and its subjects
 */
router.put('/:id', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const studentId = req.user.id;
    const semesterId = req.params.id;
    const { semester_number, subjects } = req.body;

    // Verify semester belongs to student
    const [existing] = await connection.query(
      'SELECT * FROM semesters WHERE id = ? AND student_id = ?',
      [semesterId, studentId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Semester not found.' });
    }

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ error: 'At least one subject is required.' });
    }

    // Validate all subjects
    for (const subject of subjects) {
      if (!subject.subject_name || !subject.credits || !subject.grade) {
        return res.status(400).json({ error: 'Each subject must have a name, credits, and grade.' });
      }
      if (!GRADE_POINTS.hasOwnProperty(subject.grade)) {
        return res.status(400).json({ error: `Invalid grade: ${subject.grade}` });
      }
    }

    const sgpa = calculateSGPA(subjects);

    await connection.beginTransaction();

    // Update semester
    await connection.query(
      'UPDATE semesters SET semester_number = ?, sgpa = ? WHERE id = ?',
      [semester_number || existing[0].semester_number, sgpa, semesterId]
    );

    // Delete old subjects and insert new ones
    await connection.query('DELETE FROM subjects WHERE semester_id = ?', [semesterId]);

    const subjectValues = subjects.map(s => [semesterId, s.subject_name, s.credits, s.grade]);
    await connection.query(
      'INSERT INTO subjects (semester_id, subject_name, credits, grade) VALUES ?',
      [subjectValues]
    );

    await connection.commit();

    res.json({
      message: 'Semester updated successfully',
      semester: { id: parseInt(semesterId), semester_number: semester_number || existing[0].semester_number, sgpa, subjects },
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'This semester number already exists.' });
    }
    console.error('Update semester error:', error);
    res.status(500).json({ error: 'Server error while updating semester.' });
  } finally {
    connection.release();
  }
});

/**
 * DELETE /api/semester/:id
 * Delete a semester and its subjects
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const studentId = req.user.id;
    const semesterId = req.params.id;

    const [result] = await pool.query(
      'DELETE FROM semesters WHERE id = ? AND student_id = ?',
      [semesterId, studentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Semester not found.' });
    }

    res.json({ message: 'Semester deleted successfully.' });
  } catch (error) {
    console.error('Delete semester error:', error);
    res.status(500).json({ error: 'Server error while deleting semester.' });
  }
});

/**
 * GET /api/semesters/analytics/summary
 * Get analytics summary for the dashboard
 */
router.get('/analytics/summary', authenticateToken, async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get all semesters
    const [semesters] = await pool.query(
      'SELECT * FROM semesters WHERE student_id = ? ORDER BY semester_number ASC',
      [studentId]
    );

    // Get all subjects count
    const [subjectCount] = await pool.query(
      `SELECT COUNT(*) as total FROM subjects s 
       INNER JOIN semesters sem ON s.semester_id = sem.id 
       WHERE sem.student_id = ?`,
      [studentId]
    );

    // Get all subjects with grades for analytics
    const [allSubjects] = await pool.query(
      `SELECT sub.*, sem.semester_number FROM subjects sub 
       INNER JOIN semesters sem ON sub.semester_id = sem.id 
       WHERE sem.student_id = ? 
       ORDER BY sem.semester_number ASC`,
      [studentId]
    );

    const sgpaValues = semesters.map(s => parseFloat(s.sgpa));
    const cgpa = sgpaValues.length > 0
      ? parseFloat((sgpaValues.reduce((a, b) => a + b, 0) / sgpaValues.length).toFixed(2))
      : 0;

    const bestSemester = semesters.length > 0
      ? semesters.reduce((best, s) => parseFloat(s.sgpa) > parseFloat(best.sgpa) ? s : best)
      : null;

    const worstSemester = semesters.length > 0
      ? semesters.reduce((worst, s) => parseFloat(s.sgpa) < parseFloat(worst.sgpa) ? s : worst)
      : null;

    // Calculate average grade points across all subjects
    let totalGradePoints = 0;
    let totalSubjects = allSubjects.length;
    for (const sub of allSubjects) {
      totalGradePoints += GRADE_POINTS[sub.grade] ?? 0;
    }
    const avgGradePoint = totalSubjects > 0 ? parseFloat((totalGradePoints / totalSubjects).toFixed(2)) : 0;

    res.json({
      cgpa,
      totalSemesters: semesters.length,
      totalSubjects: subjectCount[0].total,
      avgGradePoint,
      bestSemester: bestSemester ? { number: bestSemester.semester_number, sgpa: parseFloat(bestSemester.sgpa) } : null,
      worstSemester: worstSemester ? { number: worstSemester.semester_number, sgpa: parseFloat(worstSemester.sgpa) } : null,
      sgpaTrend: semesters.map(s => ({ semester: s.semester_number, sgpa: parseFloat(s.sgpa) })),
      subjectPerformance: allSubjects.map(s => ({
        name: s.subject_name,
        grade: s.grade,
        gradePoint: GRADE_POINTS[s.grade] ?? 0,
        credits: s.credits,
        semester: s.semester_number,
      })),
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Server error while fetching analytics.' });
  }
});

module.exports = router;
