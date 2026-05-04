# CGPA Insight — Student CGPA Tracker with Analytics

A full-stack web application for students to track semester-wise subjects, grades, and visualize academic performance with beautiful analytics.

## 🧩 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 (Vite) + Tailwind CSS v4 + Framer Motion + Chart.js |
| Backend | Node.js + Express |
| Database | MySQL |
| Auth | JWT (JSON Web Tokens) + bcrypt |

## 📁 Project Structure

```
LABPROJECT/
├── client/                  # React frontend
│   ├── src/
│   │   ├── api/             # Axios API layer
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # Auth & Theme context providers
│   │   ├── pages/           # Page components
│   │   ├── App.jsx          # Root app with routing
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Design system & global styles
│   └── vite.config.js
│
├── server/                  # Express backend
│   ├── config/db.js         # MySQL connection & initialization
│   ├── middleware/auth.js   # JWT auth middleware
│   ├── routes/
│   │   ├── auth.js          # Login / Register
│   │   ├── semesters.js     # CRUD + Analytics
│   │   └── export.js        # PDF & CSV export
│   ├── server.js            # Entry point
│   └── .env                 # Environment variables
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8.0+ running locally
- npm or yarn

### 1. Configure the Database

Edit `server/.env` with your MySQL credentials:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=cgpa_insight
JWT_SECRET=your_secret_key
```

The database and tables are **automatically created** on first run.

### 2. Start the Backend

```bash
cd server
npm install
npm run dev
```

The API will run at `http://localhost:5000`.

### 3. Start the Frontend

```bash
cd client
npm install
npm run dev
```

The app will open at `http://localhost:5173`.

## ✨ Features

### Pages
- **Dashboard** — CGPA highlight card, quick stats, SGPA trend bars, export buttons
- **Add Semester** — Dynamic subject rows with live SGPA preview
- **Analytics** — SGPA line chart, CGPA trend, subject performance bar chart, grade distribution doughnut
- **History** — Expandable semester rows with edit/delete modals

### Extra Features
- 🔐 JWT authentication (login/register)
- 📄 PDF report export (via PDFKit)
- 📊 CSV grade summary download
- 🌙 Dark/Light mode toggle
- 🎨 Animated loading states (skeleton screens)
- 🔔 Toast notifications
- 📱 Fully responsive (mobile-first)
- ✨ Smooth Framer Motion animations

## 📊 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new student |
| POST | `/api/auth/login` | Login with email/password |
| GET | `/api/auth/me` | Get current user profile |
| POST | `/api/semester` | Add a new semester |
| GET | `/api/semesters` | Get all semesters with subjects |
| GET | `/api/semester/:id` | Get a single semester |
| PUT | `/api/semester/:id` | Update a semester |
| DELETE | `/api/semester/:id` | Delete a semester |
| GET | `/api/semesters/analytics/summary` | Get analytics data |
| GET | `/api/export/pdf` | Download PDF report |
| GET | `/api/export/csv` | Download CSV summary |

## 🗄️ Database Schema

- **students** — id, name, email, password, timestamps
- **semesters** — id, student_id (FK), semester_number, sgpa, timestamps
- **subjects** — id, semester_id (FK), subject_name, credits, grade

## 📐 Grade Scale (10-point)

| Grade | Points |
|-------|--------|
| O | 10 |
| A+ | 9 |
| A | 8 |
| B+ | 7 |
| B | 6 |
| C | 5 |
| D | 4 |
| F | 0 |

**SGPA** = Σ(grade_points × credits) / Σ(credits)
**CGPA** = Average of all semester SGPAs
