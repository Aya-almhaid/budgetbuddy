# BudgetBuddy

A personal expense tracker with category and monthly spending charts, built with React and Express.

## Tech Stack

- **Frontend:** React 19, Vite, React Router v7, Axios, Recharts
- **Backend:** Node.js, Express 5, JWT authentication, bcryptjs
- **Database:** SQLite (via better-sqlite3)

## Features

- User registration and login with JWT-based auth
- Add, view, and delete expenses by category and date
- Pie chart of spending by category
- Bar chart of spending by month
- Per-user data isolation

## Local Setup

```bash
cd server
npm install
echo "JWT_SECRET=your_secret_here" > .env
npm start
```

```bash
cd client
npm install
npm run dev
```

Backend runs on port 5003, frontend on Vite's default dev port.
