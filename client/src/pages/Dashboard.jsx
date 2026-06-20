import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../api';
import { useAuth } from '../AuthContext';

const CATEGORIES = ['Food', 'Transport', 'Housing', 'Entertainment', 'Health', 'Other'];
const COLORS = ['#16a34a', '#2563eb', '#f59e0b', '#db2777', '#7c3aed', '#64748b'];

export default function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ byCategory: [], byMonth: [] });
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const loadData = async () => {
    const [expensesRes, summaryRes] = await Promise.all([api.get('/expenses'), api.get('/expenses/summary')]);
    setExpenses(expensesRes.data);
    setSummary(summaryRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!amount) return;
    await api.post('/expenses', { amount: parseFloat(amount), category, description, date });
    setAmount('');
    setDescription('');
    loadData();
  };

  const handleDelete = async (id) => {
    await api.delete(`/expenses/${id}`);
    loadData();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-page">
      <header>
        <h1>BudgetBuddy</h1>
        <div>
          <span>{user?.name}</span>
          <button onClick={handleLogout}>Log Out</button>
        </div>
      </header>

      <form className="add-expense" onSubmit={handleAdd}>
        <input type="number" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button type="submit">Add Expense</button>
      </form>

      <div className="charts">
        <div className="chart-box">
          <h2>By Category</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={summary.byCategory} dataKey="total" nameKey="category" outerRadius={80} label>
                {summary.byCategory.map((entry, i) => (
                  <Cell key={entry.category} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-box">
          <h2>By Month</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={summary.byMonth}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="total" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <table className="expenses-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Amount</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((exp) => (
            <tr key={exp.id}>
              <td>{exp.date}</td>
              <td>{exp.category}</td>
              <td>{exp.description}</td>
              <td>${exp.amount.toFixed(2)}</td>
              <td>
                <button onClick={() => handleDelete(exp.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
