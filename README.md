# Trial & Subscription Regret Radar

## 1. Project Overview & Purpose
Trial & Subscription Regret Radar helps users spot forgotten free trials and underused recurring subscriptions before money leaves their account. Instead of serving as a passive expense list, it calculates a deterministic **Regret Risk** score (`Low`, `Medium`, `High`) based on monthly cost, upcoming trial/renewal deadlines, and how recently the service was actually used.

## 2. Tech Stack & Architecture
- **Frontend:** React (Vite), CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB, Mongoose
- **Structure:**
  - `client/` — React dashboard, summary metric cards, add/edit form, filters/sorting, and quick actions
  - `server/` — Express REST API, Mongoose models, risk scoring calculator, and centralized error middleware

## 3. Setup & Local Installation
### Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas)

### Backend Setup (`server/`)
```bash
cd server
npm install