# Trial & Subscription Regret Radar

A full-stack MERN application that helps users track active free trials and recurring subscriptions, automatically calculates **Regret Risk** (`High`, `Medium`, `Low`) based on usage recency and trial deadlines, and prevents unwanted auto-renewals before money is wasted.

---

## 1. Problem & Solution
Many users sign up for free trials or monthly subscriptions and forget about them until they are billed repeatedly for unused services. **Trial & Subscription Regret Radar** solves this by combining cost, last-used date, and trial expiration dates into an actionable risk score with one-click tracking actions.

---

## 2. Features & Functionality
- **Live Spend & Risk Metrics:** Displays Active Plans, High Regret Risk count, Active Monthly Spend, and Projected Yearly Spend.
- **Automated Regret Risk Engine:** Dynamically scores each plan as `High`, `Medium`, or `Low` risk with a human-readable explanation (e.g., trial expiring within 3 days, or paid plan unused for 14+ days).
- **Full CRUD Management:** Add new trials/subscriptions, edit existing details inline, mark a service as **Used Today**, **Cancel/Reactivate** plans, or delete entries.
- **Search, Filter & Sort:** Filter by risk level (`All`, `High`, `Medium`, `Low`) or status (`Active`, `Cancelled`), search by service/category/notes, and sort by Highest Risk, Highest Cost, or Newest.
- **1-Click Sample Data:** Load realistic sample trials and subscriptions immediately for testing and demonstration.
- **Validation & Error Handling:** Server-side Mongoose schema validation, ObjectId verification, and structured JSON error responses.

---

## 3. Technologies Used
- **Frontend:** React.js (Vite), JavaScript (ES6+), CSS
- **Backend:** Node.js, Express.js, REST API
- **Database:** MongoDB, Mongoose ODM
- **AI Development Tool:** Code0 VS Code Extension (`frigga.code0`)

---

## 4. Application Architecture
```text
Subscription-Regret-Radar/
├── client/                  # React + Vite frontend
│   └── src/
│       └── App.jsx          # Dashboard UI, CRUD forms, filters, sorting, risk badges
├── server/                  # Node.js + Express REST API
│   ├── config/db.js         # MongoDB connection setup
│   ├── controllers/         # Business logic & regret risk scoring engine
│   ├── middleware/          # Centralized error handling & validation
│   ├── models/              # Mongoose schema for subscriptions & trials
│   ├── routes/              # /api/subscriptions & /api/health endpoints
│   └── server.js            # Express app entry point
├── docs/                    # Dashboard screenshots
├── CODEZERO_LOG.md          # Detailed Code0 AI workflow log
└── README.md                # Project documentation