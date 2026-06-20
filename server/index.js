import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { requireAuth } from './auth.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, passwordHash);

  const token = jwt.sign({ userId: lastInsertRowid }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: lastInsertRowid, name, email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/expenses', requireAuth, (req, res) => {
  const expenses = db.prepare('SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC').all(req.userId);
  res.json(expenses);
});

app.post('/api/expenses', requireAuth, (req, res) => {
  const { amount, category, description, date } = req.body;
  if (!amount || !category || !date) {
    return res.status(400).json({ message: 'amount, category, and date are required' });
  }

  const { lastInsertRowid } = db
    .prepare('INSERT INTO expenses (user_id, amount, category, description, date) VALUES (?, ?, ?, ?, ?)')
    .run(req.userId, amount, category, description || '', date);

  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(lastInsertRowid));
});

app.delete('/api/expenses/:id', requireAuth, (req, res) => {
  const result = db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  if (result.changes === 0) return res.status(404).json({ message: 'Expense not found' });
  res.status(204).end();
});

app.get('/api/expenses/summary', requireAuth, (req, res) => {
  const byCategory = db
    .prepare('SELECT category, SUM(amount) as total FROM expenses WHERE user_id = ? GROUP BY category')
    .all(req.userId);

  const byMonth = db
    .prepare(
      "SELECT substr(date, 1, 7) as month, SUM(amount) as total FROM expenses WHERE user_id = ? GROUP BY month ORDER BY month"
    )
    .all(req.userId);

  res.json({ byCategory, byMonth });
});

const PORT = process.env.PORT || 5003;
app.listen(PORT, () => console.log(`BudgetBuddy server running on port ${PORT}`));
