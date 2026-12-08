# MockInterview

MockInterview is an interview-preparation platform for students. It combines resume analysis, adaptive AI mock interviews, company-style practice, readiness insights, and daily interview challenges in one workspace.

## Product capabilities

- Adaptive interviews adjust question difficulty from the candidate’s answers, preserve session context, accept skipped questions, and report progress.
- Company simulations tailor practice to Google, Amazon, Microsoft, TCS, Infosys, and startup hiring styles.
- Resume analysis extracts skills and recommendations from PDF or text resumes.
- Placement readiness combines resume, interview, and profile signals into a score, category, strengths, gaps, roadmap, and history.
- Daily challenges cover technical, HR, aptitude, and domain topics, with AI feedback, points, streaks, achievements, and a weekly leaderboard.
- Account security includes email verification, password reset and strength rules, login lockout, active-session management, and activity history.
- Role-based access separates student, mentor, and administrator pages and API permissions.

AI feedback and readiness categories are practice aids. They are not hiring decisions or guarantees of placement.

## Technology

- Web: Next.js, React, TypeScript, Tailwind CSS
- API: Node.js, Express
- Data: MongoDB with Mongoose
- AI: Groq API
- Email: Resend (requires configuration for production email delivery)
- Hosting: Vercel for the web app; a Node.js host such as Render for the API

## Run locally

Requirements: Node.js 20 or newer, MongoDB, and (for AI features) a Groq API key.

1. Install web dependencies and configure the web API URL:

   ```sh
   cd client
   npm ci
   cp .env.local.example .env.local
   npm run dev
   ```

2. In another terminal, configure and start the API:

   ```sh
   cd server
   npm ci
   cp .env.example .env
   # Edit .env and add your own MongoDB URI and long, random JWT secret.
   npm run dev
   ```

The web app runs at `http://localhost:3000`; the API runs at `http://localhost:5000`.

### Environment variables

`server/.env.example` documents the API variables. Set `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY` for the core database and AI flows. For real verification and reset emails, configure `RESEND_API_KEY`, a verified `EMAIL_FROM` sender, and `APP_URL`. Set `CORS_ORIGINS` to the exact public web origin(s), comma separated. Never commit `.env` files or put credentials in frontend variables.

The web app uses `NEXT_PUBLIC_API_URL`, configured in `client/.env.local.example`. Set it to the deployed API origin for production.

### Provision the first administrator

Registration always creates a student account. After registering the administrator account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to that account’s credentials in the API environment and run:

```sh
cd server
npm run create-admin
```

Run this only from a trusted environment. Remove the temporary admin credential variables after provisioning. Administrators can then assign mentor access in the Administration page.

## Deployment

Deploy `client/` as the Vercel project root. Configure `NEXT_PUBLIC_API_URL` with the API’s public URL. Deploy `server/` as a Node web service; `server/render.yaml` provides a Render blueprint. Configure the API environment variables, including `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`, `APP_URL`, and `CORS_ORIGINS`, in the hosting dashboard. Configure email delivery for production verification and reset links. Verify the public web URL and API health route before submitting them.

Keep the service active through the internship evaluation period. Do not publish a final submission until all assigned features, public links, and documentation have been reviewed, since the internship instructions describe submission as one-time and final.

## Repository structure

```text
client/   Next.js web application
server/   Express API, MongoDB models, and AI services
```

## Ownership and use

This repository is publicly visible for project evaluation, but it is proprietary internship work and is not an open-source project. No license to copy, modify, redistribute, or use this software is granted by this README. Access and use are limited to the project owner and people explicitly authorized by them.
