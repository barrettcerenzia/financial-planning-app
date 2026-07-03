require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3004;

app.use(cors({ origin: '*' }));
app.use(express.json());

const db = new Database(path.join(__dirname, 'data', 'financial.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY,
    current_age INTEGER DEFAULT 22,
    retirement_age INTEGER DEFAULT 65,
    return_rate_401k REAL DEFAULT 7.0,
    return_rate_roth REAL DEFAULT 7.0,
    return_rate_brokerage REAL DEFAULT 7.0,
    return_rate_hsa REAL DEFAULT 7.0,
    inflation_rate REAL DEFAULT 3.0
  );
  CREATE TABLE IF NOT EXISTS income (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    age INTEGER NOT NULL,
    amount REAL DEFAULT 0,
    raise_pct REAL DEFAULT 3.0
  );
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    age INTEGER NOT NULL,
    category TEXT NOT NULL,
    amount REAL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS investments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    age INTEGER NOT NULL,
    account_type TEXT NOT NULL,
    contribution REAL DEFAULT 0,
    employer_match REAL DEFAULT 0,
    balance REAL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS deductions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    age INTEGER NOT NULL,
    category TEXT NOT NULL,
    amount REAL DEFAULT 0
  );
`);

// Safe migration in case the settings table existed before return_rate_hsa was added
try {
  db.exec(`ALTER TABLE settings ADD COLUMN return_rate_hsa REAL DEFAULT 7.0`);
} catch (e) {
  // Column already exists, ignore
}

const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get();
if (settingsCount.count === 0) {
  db.prepare('INSERT INTO settings (id, current_age, retirement_age) VALUES (1, 22, 65)').run();
}

// ── Settings Routes ──────────────────────────────────────
app.get('/api/settings', (req, res) => {
  res.json(db.prepare('SELECT * FROM settings WHERE id = 1').get());
});

app.put('/api/settings', (req, res) => {
  const { current_age, retirement_age, return_rate_401k, return_rate_roth, return_rate_brokerage, return_rate_hsa, inflation_rate } = req.body;
  db.prepare(`
    UPDATE settings SET
      current_age=?, retirement_age=?, return_rate_401k=?,
      return_rate_roth=?, return_rate_brokerage=?, return_rate_hsa=?, inflation_rate=?
    WHERE id=1
  `).run(current_age, retirement_age, return_rate_401k, return_rate_roth, return_rate_brokerage, return_rate_hsa, inflation_rate);
  res.json({ success: true });
});

// ── Income Routes ────────────────────────────────────────
app.get('/api/income', (req, res) => {
  res.json(db.prepare('SELECT * FROM income ORDER BY year').all());
});

app.put('/api/income/:year', (req, res) => {
  const { year, age, amount, raise_pct } = req.body;
  const existing = db.prepare('SELECT id FROM income WHERE year = ?').get(year);
  if (existing) {
    db.prepare('UPDATE income SET amount=?, raise_pct=? WHERE year=?').run(amount, raise_pct, year);
  } else {
    db.prepare('INSERT INTO income (year, age, amount, raise_pct) VALUES (?,?,?,?)').run(year, age, amount, raise_pct);
  }
  res.json({ success: true });
});

// ── Expenses Routes ──────────────────────────────────────
app.get('/api/expenses', (req, res) => {
  res.json(db.prepare('SELECT * FROM expenses ORDER BY year, category').all());
});

app.put('/api/expenses/:year', (req, res) => {
  const year = req.params.year;
  const { age, category, amount } = req.body;
  const existing = db.prepare('SELECT id FROM expenses WHERE year=? AND category=?').get(year, category);
  if (existing) {
    db.prepare('UPDATE expenses SET amount=? WHERE year=? AND category=?').run(amount, year, category);
  } else {
    db.prepare('INSERT INTO expenses (year, age, category, amount) VALUES (?,?,?,?)').run(year, age, category, amount);
  }
  res.json({ success: true });
});

// ── Investments Routes ───────────────────────────────────
app.get('/api/investments', (req, res) => {
  res.json(db.prepare('SELECT * FROM investments ORDER BY year, account_type').all());
});

app.put('/api/investments/:year/:account_type', (req, res) => {
  const { year, age, account_type, contribution, employer_match } = req.body;
  const existing = db.prepare('SELECT id FROM investments WHERE year=? AND account_type=?').get(year, account_type);
  if (existing) {
    db.prepare('UPDATE investments SET contribution=?, employer_match=? WHERE year=? AND account_type=?')
      .run(contribution, employer_match, year, account_type);
  } else {
    db.prepare('INSERT INTO investments (year, age, account_type, contribution, employer_match) VALUES (?,?,?,?,?)')
      .run(year, age, account_type, contribution, employer_match);
  }
  res.json({ success: true });
});

// ── Deductions Routes ────────────────────────────────────
app.get('/api/deductions', (req, res) => {
  res.json(db.prepare('SELECT * FROM deductions ORDER BY year, category').all());
});

app.put('/api/deductions/:year', (req, res) => {
  const year = req.params.year;
  const { age, category, amount } = req.body;
  const existing = db.prepare('SELECT id FROM deductions WHERE year=? AND category=?').get(year, category);
  if (existing) {
    db.prepare('UPDATE deductions SET amount=? WHERE year=? AND category=?').run(amount, year, category);
  } else {
    db.prepare('INSERT INTO deductions (year, age, category, amount) VALUES (?,?,?,?)').run(year, age, category, amount);
  }
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));