# TaskFlow AI — MERN Stack Task & Productivity Management with Gemini LLM

A full-stack, enterprise-grade AI task management application built from scratch with **Node.js, Express, MongoDB, JWT authentication, React, Material-UI (MUI), and Google Gemini LLM (`@google/genai`)**.

---

## Architecture Overview

- **Backend:** Node.js (ES Modules), Express.js, MongoDB Atlas (Mongoose), JWT, bcryptjs, Helmet, Rate Limiter, Morgan, @google/genai.
- **Frontend:** React 18, Vite, Material-UI (MUI v5), React Router DOM v6, Axios with JWT Interceptors, Custom Theme.
- **LLM Integration:** Google Gemini 2.5 Flash for task breakdown, Eisenhower matrix prioritization, time-blocked daily scheduling, productivity reviews, and factual grounded chatbot.

---

## Project Structure

```
taskflow-ai/
├── backend/
│   ├── config/ (db.js, gemini.js)
│   ├── controllers/ (auth, user, task, dashboard, ai, notification)
│   ├── middleware/ (auth, validate, error, notFound)
│   ├── models/ (User, Task, AIHistory, Notification)
│   ├── routes/ (auth, user, task, dashboard, ai, notification)
│   ├── services/ (geminiService, taskService, notificationService)
│   ├── utils/ (ApiError, asyncHandler, generateToken)
│   ├── validators/ (auth, user, task, ai)
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/ (axiosClient with JWT interceptor, modular API services)
    │   ├── components/ (layout, tasks, ai, common)
    │   ├── context/ (AuthContext, NotificationContext)
    │   ├── pages/ (Login, Register, Dashboard, Tasks, AI Studio, Profile)
    │   ├── theme/ (theme.js)
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Quick Start Guide

### 1. Backend Setup
```bash
cd backend
npm install
```
Configure your `.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/taskflow?retryWrites=true&w=majority
JWT_SECRET=super_secret_jwt_key_taskflow_ai_2026
JWT_EXPIRES_IN=1d
GEMINI_API_KEY=your_gemini_api_key_from_google_ai_studio
GEMINI_MODEL=gemini-2.5-flash
```
Start server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Key Features

1. **JWT Authentication & Security:**
   - Registration with bcrypt password hashing (12 rounds).
   - Stateless JWT tokens stored in localStorage and passed via `Authorization: Bearer <token>` through Axios interceptors.
   - Automatic session invalidation and redirection to `/login` upon 401 Unauthorized responses.
   - User-isolated database queries ensuring zero cross-tenant data leakage.

2. **Task Management (Full CRUD):**
   - Create, Read, Update, Delete tasks with due dates, priorities, categories, tags, and hours.
   - Filter by status (`Todo`, `In Progress`, `Completed`), priority (`Low`, `Medium`, `High`), category (`Work`, `Personal`, `Study`, `Other`).
   - Dynamic search with ReDoS protection.
   - One-click status cycling directly from task cards.

3. **Gemini 2.5 Flash AI Studio:**
   - **AI Breakdown:** Converts short goals into comprehensive descriptions with 5 actionable checklist items and effort estimations.
   - **Smart Prioritizer:** Ranks incomplete tasks using urgency and effort heuristics with detailed reasoning.
   - **Daily Time-Blocker:** Builds hourly schedules fitting custom working hours.
   - **Productivity Reviewer:** Formulates executive summaries and tips based on authentic task statistics.
   - **Task-Grounded Assistant:** Chatbot answers questions using live database tasks as ground truth.

4. **Notifications & Reminders:**
   - Hourly background cron checking for approaching 24-hour deadlines.
   - Real-time unread badge counter in top navigation bar with popover list and mark-as-read controls.
