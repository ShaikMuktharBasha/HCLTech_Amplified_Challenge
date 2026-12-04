# AetherPath — Phased Implementation Roadmap

This roadmap follows the strict 11-phase transformation sequence. Each phase is implemented, tested, verified against prior functionality, and documented before moving to the next.

---

## Phase 0: Complete Codebase Audit (Current Phase — Complete)
- Inspect all source files, `package.json`, `vite.config.js`, `vercel.json`, and `src/style.css`.
- Document existing features, mocked flows, broken DOM bindings, and security risks.
- Produce `docs/PROJECT_AUDIT.md`, `docs/ARCHITECTURE.md`, and `docs/IMPLEMENTATION_ROADMAP.md`.

## Phase 1: Design System & Marketing Landing Page (Complete)
- Created `src/styles/design-system.css` with Apple/Linear/Vercel-inspired color tokens, typography scale, spacing scale, buttons, inputs, cards, badges, progress bars, loading skeletons, and toast notifications (`src/utils/toast.js`).
- Fixed `body` overflow/viewport constraints in `src/style.css` so the marketing site scrolls naturally.
- Built the 12-section AetherPath landing page (`index.html`, `src/styles/landing.css`, `src/components/landing.js`) with hero headline *"Build Skills. Follow Your Path. Achieve More."*, genuine workspace UI preview, interactive track switcher, FAQ accordion, theme toggle, and auth modal.

## Phase 2: Authenticated Application Shell & Navigation (Complete)
- Built `src/styles/workspace.css` with a responsive SaaS sidebar, mobile drawer (`#workspace-mobile-menu-btn`, `#sidebar-backdrop`), header notifications popover, and clean empty-state shells.
- Expanded workspace navigation and SPA router (`src/main.js`) to support `dashboard`, `roadmap`, `workspace`, `resources`, `chat`, `analytics`, `profile`, `settings`, and RBAC-gated `admin`.
- Fixed `#sidebar-avatar`, `#profile-avatar-large`, and removed the forced `store.logout()` on page reload; removed dead `src/settings.js`.

## Phase 3: Backend Foundation, Authentication & 5-Step Onboarding (Complete)
- Built Node 22 `node:sqlite` database (`server/db/database.js`) with normalized relational schema and idempotent migrations.
- Mounted `/api/*` router (`server/app.js`) in both Vite dev/preview middleware (`vite.config.js`) and Vercel Serverless (`api/index.js`, `vercel.json`).
- Implemented real authentication (`server/routes/auth.js`, `server/middleware/auth.js`, `server/utils/crypto.js`) with `scrypt` password hashing, `HttpOnly` session cookies, server-side Google ID token verification, forgot/reset password flow, and rate limiting.
- Implemented the 5-step intelligent onboarding wizard (`server/routes/onboarding.js`, `index.html`, `src/main.js`) with save/resume persistence and a career-specific diagnostic skill assessment.

## Phase 4: Verified Open-Source Resource Catalog (Complete)
- Seeded `learning_resources` (`server/db/seedResources.js`) with 19 verified official resources across freeCodeCamp, The Odin Project, MDN Web Docs, Harvard CS50, Kaggle Learn, Google ML Crash Course, OSSU, MIT OpenCourseWare, Python, Java, React, Node.js, and PostgreSQL docs.
- Built `/api/resources`, `/api/resources/meta`, and `/api/resources/report` (`server/routes/resources.js`) with multi-facet filtering and broken-link reporting.
- Built `src/components/resources.js` and `#resources-panel` in `index.html` with XSS-safe rendering and URL protocol checks.

## Phase 5: Skill Assessment & Skill-Gap Intelligence (Complete)
- Built `/api/skills/matrix` (`server/routes/skills.js`) comparing career skill requirements against `user_skills` and `skill_assessments`, clearly distinguishing self-assessed proficiency from assessment-verified proficiency, and linking recommended verified resources.
- Updated `src/components/dashboard.js` to render the Skill Matrix table with gap scores, priorities, verification status badges, and XSS-safe rendering.

## Phase 6: Sequential Personalized Learning Roadmaps (Complete)
- Built `/api/roadmap`, `/api/roadmap/generate`, `/api/roadmap/module/:id/status`, and `/api/roadmap/pace` (`server/routes/roadmap.js`) grounded strictly in verified `learning_resources` IDs.
- Enforced server-side prerequisite locking (`recalculateLocks`) and documented override reasons for skipping modules.
- Hardened `src/components/roadmap.js` with HTML escaping, URL protocol validation, backend sync, and "Open in Workspace" navigation.

## Phase 7: Dedicated Learning Workspace & Project-Based Learning (Complete)
- Built `/api/workspace/module/:id`, `/notes`, `/quiz`, and `/project` (`server/routes/workspace.js`) persisting personal study notes, bookmarks, graded quiz attempts, and project repository/deployment submissions.
- Built `src/components/workspace.js` with lesson overview, practice tasks, official resource links, study notes, quiz runner, project submission form, and Previous/Next lesson navigation.

## Phase 8: Contextual Aetheria AI Learning Mentor (Complete)
- Built server-side `/api/ai/chat`, `/api/ai/history`, and `/api/ai/status` (`server/routes/ai.js`) keeping `GROQ_API_KEY` exclusively on the server and stripping any legacy `groqKey` from browser `localStorage`.
- Injected full learner context (profile, active roadmap stages, assessment history, and verified resource catalog) into Aetheria's system prompt, persisting conversations in `ai_conversations` and `ai_conversation_messages`.
- Added the 5 contextual quick-action chips (*Explain this topic*, *Give me an example*, *Test my knowledge*, *Recommend another resource*, *Help me with this project*).

## Phase 9: Learner Dashboard, Analytics & Motivation (Complete)
- Built `/api/analytics/summary` (`server/routes/analytics.js`) computing real study minutes, consecutive day streaks, 14-day activity calendar, quiz/project counts, and achievement badges strictly from database records.
- Built `src/components/analytics.js` and wired it into `src/main.js`.

## Phase 10: Administrator Tools, Profile & Settings (Complete)
- Built `PUT /api/profile` (`server/routes/profile.js`) and synced `src/components/profile.js` to persist learner profile updates to SQLite.
- Built RBAC-protected `/api/admin/overview`, `/api/admin/resources`, `/api/admin/resources/:id/verify`, and `/api/admin/reports/:id/resolve` (`server/routes/admin.js`, `src/components/admin.js`) guarded by `requireAdmin`.

## Phase 11: Complete QA, Security Hardening, SEO & Deployment (Complete)
- Added Open Graph, Twitter Card, and canonical SEO metadata (`index.html`), plus `public/robots.txt` and `public/sitemap.xml`.
- Built automated unit, auth, API, critical user journey, and RBAC security tests (`tests/suite.mjs`, `npm test` — 10/10 passing).
- Updated `.env.example` for server-side `GROQ_API_KEY` and `DATABASE_PATH` and verified `npm run build`.
