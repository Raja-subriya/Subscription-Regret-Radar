# Trial & Subscription Regret Radar

A full-stack MERN web application that prevents **subscription fatigue and forgotten free-trial auto-renewals** by scoring every active plan by **Cost-Per-Use**, **Inactivity**, and **Trial Expiration Urgency**.

- **GitHub Repository:** https://github.com/Raja-subriya/Subscription-Regret-Radar
- **Live Frontend (Vercel):** *(Paste your Vercel link here after deploying)*
- **Live Backend API (Render):** *(Paste your Render link here after deploying)*

---

## Dashboard Preview

![Dashboard Overview](./docs/dashboard-overview.png)
![Subscription Risk Cards](./docs/dashboard-cards.png)

---

## Real-World Problem & Solution

Modern digital platforms rely on frictionless free trials and silent monthly auto-renewals. Standard expense trackers only show charges *after* money leaves your bank account.

**Trial & Subscription Regret Radar** solves this proactively:
- **Regret Risk Scoring Engine (`High` / `Medium` / `Low`):** Evaluates days since last use, cost-per-use (`monthlyCost / monthlyUses`), and countdown to trial expiration (`server/utils/riskCalculator.js`).
- **Next 7 Days Auto-Charge Radar:** Highlights trials expiring within 7 days and calculates weekly money at risk.
- **What-If Regret Simulator:** Simulates cancelling all High-Risk plans in one click to preview immediate monthly and annual savings.
- **Category Overlap Detector:** Flags duplicate active subscriptions in the same category so users can rotate plans.
- **Actionable Off-Ramps:** Generates `.ics` calendar cancellation reminders, CSV audit reports, multi-currency conversions (`USD`, `INR`, `EUR`), and category-specific cancellation/retention tips.

---

## Tech Stack & Architecture

```text
┌─────────────────────────┐      REST API (JSON)      ┌────────────────────────────┐
│   React + Vite Client   │ ◄───────────────────────► │   Node.js + Express API    │
│  (KPIs, Simulator, CSV) │   VITE_API_URL / CORS     │ (Validation & Risk Engine) │
└─────────────────────────┘                           └─────────────┬──────────────┘
                                                                    │ Mongoose ODM
                                                                    ▼
                                                      ┌────────────────────────────┐
                                                      │    MongoDB Atlas Cloud     │
                                                      │   (regret-radar cluster)   │
                                                      └────────────────────────────┘