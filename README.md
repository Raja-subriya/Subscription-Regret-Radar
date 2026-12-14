<div align="center">

# 🎯 Trial & Subscription Regret Radar
**Spot unused free trials, calculate real cost-per-use, simulate cancellation savings, and stop unwanted auto-charges before regret sets in.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://subscription-regret-radar.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://subscription-regret-radar.onrender.com/api/subscriptions)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Node Tests](https://img.shields.io/badge/Unit%20Tests-4%2F4%20Passing-success?style=for-the-badge&logo=node.js)](#testing)

</div>

---

## ✨ Key Features

### 🚨 Proactive Regret & Trial Protection
- ✅ **Next 7 Days Auto-Charge Radar** — Highlights expiring free trials (`Expires today!`, `Ends in 2d`) with total weekly at-risk spend
- ✅ **Automated Regret Risk Engine** — Classifies every plan as **High**, **Medium**, or **Low Risk** using trial expiry windows, days since last use, and cost-per-use ratios
- ✅ **What-If Regret Simulator** — One-click simulation showing instant monthly and annual savings from cutting High-Risk plans
- ✅ **Category Overlap Detection** — Automatically flags duplicate subscriptions in the same category (e.g., `3 in Streaming`, `2 in Design`)

### 📊 Financial Analytics & Actionable Tools
- ✅ **Real-Time KPI Dashboard** — Tracks Active Plans, High Regret Risk count, Active Monthly Spend, Projected Yearly Spend, and Annual Money Saved
- ✅ **Visual Spend Breakdown** — Proportional category spend bars across Streaming, Design, Music, Productivity, Cloud, and Fitness
- ✅ **Cost-Per-Use Calculator** — Divides monthly price by logged usage (`+1 Use Today`) to expose expensive, rarely used tools
- ✅ **1-Click `.ics` Calendar Reminders** — Downloads an Apple/Google/Outlook calendar alert set 24 hours before trial auto-charge
- ✅ **Multi-Currency Switcher & CSV Export** — Instant conversion across USD (`$`), INR (`₹`), EUR (`€`), and GBP (`£`) plus downloadable CSV reports

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, CSS3 (Responsive Grid & Flexbox), Fetch API |
| **Backend** | Node.js, Express.js, RESTful API Architecture, CORS |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **Testing** | Node.js Native Test Runner (`node --test`) |
| **Deployment** | Vercel (Frontend CI/CD), Render (Backend Web Service), GitHub |

---

## 📸 Screenshots

| Dashboard & 7-Day Trial Radar | Category Spend & Quick Add | Regret Risk Cards & Overlap Badges |
| :---: | :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard-overview.png) | ![Analytics](docs/screenshots/analytics-simulator.png) | ![Risk Cards](docs/screenshots/risk-cards.png) |

---

## 🏗️ Project Structure

```text
Subscription-Regret-Radar/
├── 📁 client/                      # React + Vite Frontend
│   ├── 📁 src/
│   │   ├── 📄 App.jsx              # Main dashboard, simulator, filters & currency logic
│   │   ├── 📄 App.css              # Responsive layout & risk-coded card styles
│   │   └── 📄 main.jsx             # React entry point
│   └── 📄 package.json
│
├── 📁 server/                      # Node.js + Express Backend
│   ├── 📁 config/                  # MongoDB Atlas connection config
│   ├── 📁 controllers/             # CRUD & sample seed handlers
│   ├── 📁 models/                  # Mongoose Subscription schema
│   ├── 📁 routes/                  # REST API routes (/api/subscriptions)
│   ├── 📁 tests/                   # Unit tests for risk calculation engine
│   ├── 📁 utils/                   # Regret risk & cost-per-use scoring logic
│   └── 📄 server.js                # Express app entry point
│
└── 📁 docs/screenshots/            # Application UI previews