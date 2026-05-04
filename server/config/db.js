const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
require('dotenv').config();

let dbPromise = null;

// Mock pool to be compatible with MySQL syntax used in other files
const pool = {
  query: async (sql, params = []) => {
    const db = await dbPromise;
    const isSelect = sql.trim().toUpperCase().startsWith('SELECT');
    
    // Handle bulk inserts
    if (sql.includes('VALUES ?')) {
      const valuesArray = params[0];
      const placeholders = valuesArray.map(row => '(' + row.map(()=>'?').join(',') + ')').join(',');
      const flatParams = valuesArray.flat();
      const newSql = sql.replace('VALUES ?', 'VALUES ' + placeholders);
      const result = await db.run(newSql, flatParams);
      return [{ insertId: result.lastID, affectedRows: result.changes }, []];
    }

    if (isSelect) {
      const rows = await db.all(sql, params);
      return [rows, []];
    } else {
      const result = await db.run(sql, params);
      return [{ insertId: result.lastID, affectedRows: result.changes }, []];
    }
  },
  getConnection: async () => {
    return {
      query: pool.query,
      beginTransaction: async () => { const db = await dbPromise; await db.run('BEGIN TRANSACTION'); },
      commit: async () => { const db = await dbPromise; await db.run('COMMIT'); },
      rollback: async () => { const db = await dbPromise; await db.run('ROLLBACK'); },
      release: () => {}
    };
  }
};

// Initialize database tables
async function initializeDatabase() {
  dbPromise = open({
    filename: './database.sqlite',
    driver: sqlite3.Database
  });

  const db = await dbPromise;

  try {
    // Create students table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create semesters table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS semesters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        semester_number INTEGER NOT NULL,
        sgpa DECIMAL(4,2) DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        UNIQUE (student_id, semester_number)
      )
    `);

    // Create subjects table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        semester_id INTEGER NOT NULL,
        subject_name TEXT NOT NULL,
        credits INTEGER NOT NULL,
        grade TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ Database initialized successfully (SQLite)');
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
    throw error;
  }
}

module.exports = { pool, initializeDatabase };
