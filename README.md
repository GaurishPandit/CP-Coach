# 🚀 CP Coach – AI Powered Competitive Programming Companion

CP Coach is a full-stack **MERN** application designed to help competitive programmers improve consistently through intelligent practice and performance analysis. It integrates the **Codeforces API** and **Google Gemini AI** to provide personalized insights, contest analysis, revision planning, mistake tracking, and AI-assisted learning without revealing full solutions.

---

## 🌐 Live Demo

**Frontend:** https://cp-coach-frontend-ebon.vercel.app

**Backend API:** https://cp-coach-api.onrender.com/api/health

---

## ✨ Features

### 📊 Personalized Dashboard
- View Codeforces profile statistics
- Rating history and progress tracking
- Topic-wise performance analysis
- Recent activity overview
- Personalized learning insights

### 🏆 Contest Analysis
- Analyze previous Codeforces contests
- View solved and unsolved problems
- Get recommended upsolve order
- Discover similar practice problems

### 📚 Smart Revision Planner
- Uses the **SM-2 spaced repetition algorithm**
- Daily revision queue
- Topic-based revision scheduling
- Revision history tracking

### 📝 Mistake Journal
- Record mistakes for solved problems
- Categorize common errors
- Maintain personal notes
- Confidence level tracking
- Learning history

### 🤖 AI Coach
Powered by **Google Gemini AI**

- Progressive hints
- Editorial simplification
- Weakness analysis
- Personalized learning roadmap
- Practice recommendations

### 📈 Analytics
- Rating trends
- Topic mastery
- Difficulty distribution
- Practice consistency
- Contest performance analysis
- Weak topic detection

---

## 🛠️ Tech Stack

### Frontend
- React
- Vite
- React Router
- React Query
- Axios
- Recharts
- Framer Motion
- CSS Modules / CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication

### APIs
- Codeforces API
- Google Gemini AI API

---

## 📂 Project Structure

```text
CP-Coach/
│
├── frontend/          # React frontend
├── backend/           # Express backend
└── README.md
```

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/GaurishPandit/CP-Coach.git
cd CP-Coach
```

### 2. Install dependencies

#### Backend

```bash
cd backend
npm install
```

#### Frontend

```bash
cd ../frontend
npm install
```

---

## ⚙️ Environment Variables

Create a `.env` file inside the **backend** directory.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
```

---

## ▶️ Run the Project

### Start Backend

```bash
cd backend
npm run dev
```

### Start Frontend

```bash
cd frontend
npm run dev
```

The application will be available at:

```
Frontend: http://localhost:5173
Backend:  http://localhost:5000
```

---

## 📌 Key Highlights

- Secure JWT-based authentication
- Codeforces API integration
- Google Gemini AI integration
- Personalized analytics dashboard
- Contest upsolving recommendations
- Spaced repetition revision planner
- Mistake tracking system
- Responsive modern UI
- Full-stack MERN architecture

---

## 🎯 Future Improvements

- Multi-platform support (CodeChef, LeetCode, AtCoder)
- Contest calendar integration
- Daily challenge generator
- Friend leaderboard
- Dark/Light theme toggle
- AI-generated revision quizzes

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome.

Feel free to fork the repository and submit a pull request.

---

## 📄 License

This project is licensed under the **MIT License**.
