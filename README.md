# SkillBridge Attendance Management Prototype

This submission is kept in the exact structure requested:

```text
/submission
  CONTACT.txt
  /backend
  /frontend
  README.md
```

## 1. Live URLs

- Frontend: `https://attendance-management-frontend-lyart.vercel.app`
- Backend: `https://attendance-management-backend-tau.vercel.app`
- API Base URL: `https://attendance-management-backend-tau.vercel.app`

## 2. Test Accounts

The seed script creates one account per role with the same password by default.

- Shared password: `SkillBridge123!`

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@skillbridge.local` | `SkillBridge123!` |
| Trainer | `trainer@skillbridge.local` | `SkillBridge123!` |
| Institution | `institution@skillbridge.local` | `SkillBridge123!` |
| Programme Manager | `manager@skillbridge.local` | `SkillBridge123!` |
| Monitoring Officer | `monitor@skillbridge.local` | `SkillBridge123!` |

## 3. Setup Instructions

### Backend

1. Copy [backend/.env.example](/mnt/c/Users/aryan/OneDrive/Documents/New%20project/submission/backend/.env.example) to `backend/.env`.
2. Set:
   - `DATABASE_URL` to a PostgreSQL connection string
   - `HOST=127.0.0.1`
   - `FRONTEND_URLS=http://localhost:3000`
   - `JWT_SECRET`
3. Install dependencies with `npm install`.
4. Push the schema and seed demo data with `npm run db:setup`.
5. Start the API with `npm run dev`.

### Frontend

1. Copy [frontend/.env.local.example](/mnt/c/Users/aryan/OneDrive/Documents/New%20project/submission/frontend/.env.local.example) to `frontend/.env.local`.
2. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`.
3. Install dependencies with `npm install`.
4. Start the frontend with `npm run dev`.

## 4. Schema Decisions

- I kept the entities requested in the assignment and added `institutions` plus `invite_links` so batch onboarding and institution reporting are both straightforward.
- `batch_trainers` and `batch_students` are modeled as join tables because trainers and students both belong to batches through relationships rather than direct columns.
- Attendance is unique per `(session_id, student_id)` so a student can update a mark without creating duplicate records.
- Roles are stored in the backend and checked on every protected route, so the UI hiding buttons is not the security model.

## 5. Stack Choices

- Frontend: `Next.js` App Router
- Backend: `Express`
- Database: `Neon PostgreSQL` via Prisma
- Auth: local JWT auth as an equivalent to Clerk

Why I diverged:

- The assignment allows Clerk or an equivalent.
- Local JWT auth kept signup, login, and backend role verification fully in-app without adding a third-party auth dependency.
- I also used Vercel for both frontend and backend instead of splitting frontend and backend hosting. That diverges from the recommended stack, but kept deployment simple and reproducible for this prototype.

## 6. What Is Fully Working / Partial / Skipped

### Fully working

- Sign up and login flows for all five roles
- Role-based routing into role-specific dashboards
- Backend role validation with `403` responses for forbidden actions
- Required entities and required API routes from the brief
- Student attendance marking
- Trainer session creation, batch creation, invite token generation, and attendance viewing
- Institution trainer and batch listing with per-batch attendance summaries
- Programme Manager institution and programme-wide summaries
- Monitoring Officer read-only programme-wide summary
- Seeded demo data and test accounts for every role
- Public live deployment on Vercel with Neon PostgreSQL

### Partially done

- Student and trainer sign-up now use a real institution selector, but invite acceptance still asks for both batch ID and invite token instead of offering a dedicated invite landing page
- Institution-to-trainer assignment is supported by the schema and API shape, but the admin UX could be extended further

### Skipped

- Automated tests
- Advanced visual polish, notifications, and audit logging

## 7. One Thing I’d Do Differently With More Time

I would add a cleaner admin workflow for assigning trainers to institutions and batches, plus a dedicated invite acceptance page so the onboarding path feels more natural for students.

## API Routes Implemented

- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/me`
- `POST /batches`
- `POST /batches/:id/invite`
- `POST /batches/:id/join`
- `POST /sessions`
- `POST /attendance/mark`
- `GET /sessions/:id/attendance`
- `GET /batches/:id/summary`
- `GET /institutions/:id/summary`
- `GET /programme/summary`

## Notes

- The seeded student account is given a session window centered around the current time when the seed runs, so attendance marking can be demonstrated immediately after setup.
- Replace the phone placeholder in [CONTACT.txt](/mnt/c/Users/aryan/OneDrive/Documents/New%20project/submission/CONTACT.txt) before sharing the folder if you want the submission package to be fully complete.
