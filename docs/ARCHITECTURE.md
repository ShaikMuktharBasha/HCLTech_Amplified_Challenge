# AetherPath — Target System Architecture

## 1. Architectural Evolution

AetherPath is transitioning from a **client-only Vite SPA** backed by `localStorage` into a **full-stack web application** compatible with its existing **Vercel** deployment target:

- **Frontend**: Vite + Modular Vanilla ES6+ Web Components / UI Modules with a unified SaaS Design System (`src/styles/tokens.css`, `src/styles/components.css`, `src/styles/layouts.css`).
- **Backend API**: Node.js serverless / API layer (`api/` for Vercel Serverless Functions + local Vite/Node dev server middleware so `npm run dev` and Vercel production share identical API routes).
- **Database**: Normalized relational schema (SQLite/LibSQL or PostgreSQL via Prisma/Drizzle or lightweight SQL adapter with migrations) — designed so it works seamlessly both locally and in production, with environment-driven configuration (`DATABASE_URL`).
- **AI Layer**: Server-side Groq Cloud API proxy (`/api/ai/*`) keeping `GROQ_API_KEY` strictly on the server, enforcing rate limits, validating structured JSON outputs, and grounding resource recommendations in the verified resource catalog.

---

## 2. High-Level System Diagram

```text
+-------------------------------------------------------------------+
|                        CLIENT (Browser SPA)                       |
|  - Landing Page (Marketing + SEO)                                 |
|  - Auth Views (Login, Register, Forgot/Reset, Google OAuth)       |
|  - 5-Step Onboarding & Diagnostic Assessment                      |
|  - Workspace Shell (Dashboard, Roadmap, Lesson Workspace,         |
|    Resource Catalog, Aetheria AI, Analytics, Profile, Admin)      |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (HttpOnly Session Cookie)
                                  v
+-------------------------------------------------------------------+
|                     BACKEND API LAYER (/api/*)                    |
|  - Auth & Session Middleware (JWT / HttpOnly Cookie, RBAC)        |
|  - Rate Limiter & Input Validator                                 |
|  - /api/auth/*      (Register, Login, Google OAuth, Reset)        |
|  - /api/onboarding/* (Save/Resume Steps, Diagnostic Quiz)         |
|  - /api/resources/* (Verified Catalog Search, Filters, Admin)     |
|  - /api/roadmap/*   (Generate, Adapt, Prerequisites, Progress)    |
|  - /api/workspace/* (Notes, Bookmarks, Quizzes, Project Submit)   |
|  - /api/ai/*        (Groq Proxy for Aetheria, Skill-Gap, Quizzes) |
|  - /api/analytics/* (Streaks, Activity Log, Weekly Goals)         |
+----------------+---------------------------------+----------------+
                 |                                 |
                 v                                 v
+--------------------------------+   +------------------------------+
|       RELATIONAL DATABASE      |   |       EXTERNAL SERVICES      |
|  - users, sessions, tokens     |   |  - Groq Cloud API (Server)   |
|  - learner_profiles, skills    |   |  - Google OAuth Verification |
|  - skill_assessments, answers  |   +------------------------------+
|  - learning_paths, stages      |
|  - learning_modules, resources |
|  - user_progress, notes        |
|  - projects, submissions       |
|  - quizzes, quiz_attempts      |
|  - ai_conversations, messages  |
|  - learning_activity, badges   |
+--------------------------------+
```

---

## 3. Core Data Model (Normalized Entities)

1. **Identity & Access**
   - `users` (`id`, `email`, `password_hash`, `name`, `avatar_url`, `role` ['learner' | 'admin'], `created_at`)
   - `sessions` (`id`, `user_id`, `token_hash`, `expires_at`)
   - `password_reset_tokens` (`id`, `user_id`, `token_hash`, `expires_at`, `used_at`)
2. **Learner Profile & Diagnostics**
   - `learner_profiles` (`user_id`, `experience_level`, `weekly_hours`, `learning_style`, `pace`, `preferred_language`, `course_vs_project`, `target_timeframe`, `short_term_goals`, `long_term_goals`, `specialization`, `onboarding_step`, `onboarding_completed`, `onboarding_draft_json`)
   - `skills` (`id`, `name`, `category`)
   - `user_skills` (`user_id`, `skill_id`, `self_assessed_level`, `verified_level`, `source`)
   - `skill_assessments` (`id`, `user_id`, `career_track`, `score`, `determined_level`, `created_at`)
   - `assessment_answers` (`id`, `assessment_id`, `question_id`, `selected_option`, `is_correct`)
3. **Verified Resource Catalog**
   - `learning_resources` (`id`, `title`, `provider`, `description`, `category`, `topic`, `difficulty`, `resource_type`, `estimated_duration`, `language`, `cost_type`, `price_info`, `url`, `prerequisites_json`, `skills_json`, `last_verified_at`, `status`)
   - `resource_reports` (`id`, `resource_id`, `user_id`, `reason`, `status`, `created_at`)
4. **Sequential Roadmaps & Workspace**
   - `learning_paths` (`id`, `user_id`, `title`, `career_goal`, `description`, `estimated_hours`, `pace`, `is_active`, `created_at`)
   - `roadmap_stages` (`id`, `path_id`, `order_index`, `title`, `objectives_json`, `estimated_hours`)
   - `learning_modules` (`id`, `stage_id`, `order_index`, `title`, `module_type`, `description`, `estimated_duration`, `difficulty`, `prerequisites_json`, `skills_json`, `resource_ids_json`, `practical_tasks_json`)
   - `user_progress` (`user_id`, `module_id`, `status`, `notes`, `bookmarked`, `completed_at`, `updated_at`)
   - `projects` (`id`, `module_id`, `title`, `requirements_json`)
   - `project_submissions` (`id`, `user_id`, `project_id`, `github_url`, `live_url`, `description`, `evidence_notes`, `submitted_at`)
   - `quizzes` & `quiz_attempts`
5. **Aetheria AI & Analytics**
   - `ai_conversations` & `ai_conversation_messages`
   - `learning_activity` (`id`, `user_id`, `activity_type`, `entity_id`, `study_minutes`, `created_at`)
   - `achievements` & `user_achievements`
   - `notifications`

---

## 4. Security & Privacy Boundaries

- **Zero Client Secrets**: `GROQ_API_KEY` and `SESSION_SECRET` reside exclusively in server environment variables.
- **HttpOnly Cookies**: Session tokens are stored in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies.
- **Strict Output Sanitization**: All dynamic text rendered in the UI passes through an HTML escaping helper (`escapeHtml`) and URL protocol validator (`https://` / `http://` only).
- **Rate Limiting**: API endpoints enforce per-IP and per-user rate limits on auth and AI routes.
- **RBAC**: Admin endpoints (`/api/admin/*`) verify `user.role === 'admin'` server-side.
