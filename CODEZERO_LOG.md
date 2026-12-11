# CodeZero Task Log - Trial & Subscription Regret Radar

## Task 1: Environment & Git Setup
- **CodeZero Help:** Guided folder layout and `.gitignore` exclusions for `node_modules/` and `.env`.
- **My Verification & Fix:** Checked `git status` and worked around the `&` character in the path by running `node server.js` instead of `npm run dev`.
- **Result:** Passed - Express server runs cleanly on port 5000 with sensitive files excluded.

## Task 2: Database & Regret Risk Logic
- **CodeZero Help:** Helped structure the `Subscription` Mongoose schema and `riskCalculator.js` risk scoring.
- **My Verification & Fix:** Created `subscription_regret_radar.subscriptions` in MongoDB Compass and verified `/api/health` and `/api/subscriptions`.
- **Result:** Passed - database connection and risk calculations work as expected.

## Task 3: CRUD Endpoints & Error Handling
- **CodeZero Help:** Assisted with controller, routes, and error middleware implementation.
- **My Verification & Fix:** Tested `POST`, `GET`, `PATCH`, invalid ObjectId (`400` response), and `DELETE` via PowerShell `Invoke-RestMethod`.
- **Result:** Passed - full CRUD lifecycle and validation errors verified.

## Task 4: React Dashboard, Quick Actions & End-to-End Flow
- **CodeZero Help:** Helped build the React dashboard summary cards, add/edit form, filter/sort controls, and one-click "Used Today" and "Cancel" actions.
- **My Verification & Fix:** Tested end-to-end workflows in the browser, verified immediate UI updates and recalculated Regret Risk badges without page reloads, and checked MongoDB documents after each action.
- **Result:** Passed - full-stack flow, validation errors, and live summary metrics verified.