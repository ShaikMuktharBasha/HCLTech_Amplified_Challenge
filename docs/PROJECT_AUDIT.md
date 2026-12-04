# AetherPath — Complete Codebase Audit (Phase 0)

**Audit Date:** December 4, 2026  
**Audited Repository:** `hcl_amplified` (`HCLTech_Amplified_Challenge`)  
**Live Deployment Target:** Vercel (`https://hcltechamplifiedchallenge.vercel.app/`)

---

## 1. Executive Summary

AetherPath is currently a **client-side Single Page Application (SPA)** built with Vanilla JavaScript (ES Modules), HTML5, and Vanilla CSS, bundled via **Vite 5.4.2**. It has **no backend server, no database, and no server-side API routes**. All state—including user session, profile, active roadmap, chat history, and API keys—is stored in browser `localStorage` under the key `aetherpath_app_state`.

While the visual prototype demonstrates a clear concept (split-screen auth, 3-step onboarding, dashboard with SVG radar chart, interactive roadmap nodes, and Groq-powered chat), several critical gaps prevent it from functioning as a production SaaS platform: simulated authentication, forced logout on page reload, client-side exposure of API keys, absence of a verified resource catalog, lack of a dedicated learning workspace/quizzes/project submissions, and several broken DOM bindings.

---

## 2. Technology Stack & Dependencies

| Layer | Current Implementation | Version / Source | Notes |
| :--- | :--- | :--- | :--- |
| **Bundler / Dev Server** | Vite | `^5.4.2` (`package.json`) | Configured on port `3000` (`vite.config.js`) |
| **Frontend Framework** | None (Vanilla JS ES Modules) | Native ES6+ | Class-based components (`DashboardComponent`, `ChatComponent`, `RoadmapComponent`, `ProfileComponent`, `SettingsComponent`) |
| **Markup & Styling** | `index.html` + `src/style.css` | 787 lines HTML / 2,931 lines CSS | Custom CSS variables, dark/light themes, glassmorphism |
| **Icons & Fonts** | Lucide Icons + Google Fonts | CDN (`unpkg.com/lucide@latest`) | `Inter` & `Outfit` fonts via Google Fonts |
| **Auth SDK** | Google Identity Services (GIS) | CDN (`accounts.google.com/gsi/client`) | Client-side JWT decode only; no server verification |
| **AI Provider** | Groq Cloud API | `https://api.groq.com/openai/v1/chat/completions` | Called directly from browser (`src/ai.js`) using `llama-3.3-70b-versatile` |
| **Backend / API** | **None** | — | No Node/Express or serverless functions |
| **Database** | **None** | — | Browser `localStorage` only (`aetherpath_app_state`) |
| **Testing** | **None** | — | No unit, integration, or E2E tests |
| **Hosting** | Vercel | `vercel.json` | Static build (`dist/`) with SPA rewrite `/(.*) -> /index.html` |

---

## 3. What Already Works

1. **Reactive State Store (`src/state.js`)**:
   - Pub/Sub pattern (`subscribe`, `notify`, `loadFromStorage`, `saveToStorage`) driving UI updates across all 5 workspace tabs.
   - Recursive prerequisite unlocking (`recalculateRoadmapNodeStatuses`) that locks/unlocks nodes based on `completed` or `skipped` prerequisites.
   - Basic skill-gap calculation (`calculateSkillGap`) comparing roadmap node skills against completed/skipped nodes and text-matched `profile.history`.
2. **Groq Cloud Integration (`src/ai.js`, `src/components/chat.js`)**:
   - Live `fetch` calls to Groq Chat Completions (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768`) with JSON response format and conversation history (last 8 messages).
   - Inline API key setup banner in the Chat tab, model status pill, and connection validator (`AIEngine.validateKey`).
   - Markdown rendering with fenced code blocks, copy-to-clipboard button, lists, blockquotes, and links.
   - Offline fallback simulator (`simulateAI`) for 4 static tracks (`frontend`, `backend`, `datascience`, `aiml`) in `src/data.js`.
3. **Interactive Roadmap & Dashboard (`src/components/roadmap.js`, `src/components/dashboard.js`)**:
   - Phase-by-phase node rendering with status badges (`locked`, `unlocked`, `completed`, `skipped`).
   - Node detail modal (`#node-modal`) showing duration, difficulty, cost, skills, and resource links.
   - Dynamic SVG radar chart (`renderSkillsChart`) and progress metrics on the Dashboard.
4. **Theme Switching**:
   - Dark and Light mode toggle (`[data-theme="light"]`) persisted in state.

---

## 4. Simulated / Mocked Functionality

1. **Email/Password Authentication (`src/main.js:295-314`)**:
   - Submitting the login or signup form logs in *any* email/password without checking credentials, storing passwords, or creating an account.
2. **Google OAuth (`src/main.js:32-80, 317-322`)**:
   - Includes a "mock Google Explorer" button (`#auth-google-btn`) and, when GIS is configured, only base64-decodes the JWT client-side without verifying signature or issuing a backend session.
3. **AI Simulator (`src/ai.js:264-370`)**:
   - Keyword-matching fallback returning 4 hardcoded tracks from `src/data.js`.
4. **Skill Assessment & Proficiency**:
   - No real skill assessment exists; "proficiency" in `dashboard.js:263-273` is simply `0.15 + (completedNodes / totalNodes) * 0.85` rather than assessment-verified evidence.
5. **Roadmap Customization (`src/state.js:349-381`)**:
   - `reconfigureRoadmap(pace, focus, level)` only scales durations by `0.7` for `accelerated` pace; `focus` is unused and `level === 'core'` has an empty stub comment.

---

## 5. Broken Interactions, Dead Code & UI/UX Bugs

| Location | Issue | Impact |
| :--- | :--- | :--- |
| `src/main.js:104` | `store.logout()` is called unconditionally on `DOMContentLoaded`. | **Critical:** Every page refresh logs the user out and wipes their roadmap, onboarding, and chat history. |
| `src/main.js:195` vs `index.html:263` | `main.js` queries `#sidebar-avatar`, but `index.html` has `<div class="user-avatar">AP</div>` with no `id="sidebar-avatar"`. | Sidebar avatar never updates with user initials or Google photo. |
| `src/main.js:271-283` | Event listeners attach to `#landing-btn-get-started`, `#landing-btn-login`, `#landing-btn-login-nav`, and `#auth-close-btn`, which were removed from `index.html`. | Dead code / broken modal triggers. |
| `src/main.js:394` & `index.html:168` | `#onboarding-timeframe` select exists in UI but is never read in `handleOnboardingSubmit()`. | User's timeframe selection is silently discarded. |
| `src/components/profile.js` & `index.html:539` | `.avatar-large` in Profile view is static (`AP`) and never updated. | Inconsistent user identity across views. |
| `src/settings.js` | Redundant legacy file re-exporting `./components/settings.js`. | Technical debt / confusion. |
| `index.html` | `body { overflow: hidden; height: 100vh; }` in `src/style.css:73` constrains landing page scrolling on smaller viewports and prevents a multi-section marketing page. | Landing page cannot be a full multi-section SaaS site without layout refactoring. |

---

## 6. Security Vulnerabilities

1. **Client-Side API Key Exposure (HIGH)**:
   - Groq API keys are stored in `localStorage` (`aetherpath_app_state`) and optionally bundled via `VITE_GROQ_API_KEY`. Any XSS or browser inspection exposes the secret. Groq calls must be proxied through a backend API.
2. **Missing Authentication & Authorization (HIGH)**:
   - No password hashing, no server-side session/JWT validation, no forgot/reset password flow, no protected routes, and no role-based access control (RBAC) for admin tools.
3. **DOM XSS Risks via `innerHTML` (MEDIUM)**:
   - `src/components/roadmap.js` and `src/components/dashboard.js` interpolate AI-generated strings (`node.name`, `node.description`, `phase.name`, `res.url`) directly into `innerHTML` without sanitization or URL scheme validation (e.g., `javascript:` URLs).
4. **No Rate Limiting or Input Validation (MEDIUM)**:
   - Direct client-to-Groq calls have no per-user rate limits, payload size limits, or schema validation before persisting AI-generated roadmaps.

---

## 7. Missing Product Features (vs. Target Vision)

1. **Design System & Marketing Landing Page**: Reusable SaaS design tokens/components and a 12-section landing page ("Build Skills. Follow Your Path. Achieve More.").
2. **Backend & Normalized Database**: Persistent server-side storage for users, profiles, skills, assessments, roadmaps, progress, projects, quizzes, AI conversations, activity logs, and notifications.
3. **5-Step Intelligent Onboarding + Diagnostic Assessment**: Save/resume onboarding progress, career-specific diagnostic quiz, and level calibration.
4. **Verified Open-Source Resource Catalog**: Centralized, searchable, filterable database of verified resources (freeCodeCamp, The Odin Project, MDN, CS50, Kaggle, Google ML, OSSU, MIT OCW, Python, Java, React, Node.js, PostgreSQL) so AI never fabricates URLs.
5. **Dedicated Learning Workspace**: Lesson viewer, learning objectives, personal notes, bookmarks, practice tasks, quizzes, next/previous navigation, and project submission (GitHub repo, live URL, description).
6. **Analytics, Motivation & Admin Panel**: Daily/weekly targets, study streaks, learning calendar, achievement badges, and RBAC-protected admin resource/track management.
7. **Automated Testing & SEO**: Unit, API, auth, and integration tests; Open Graph tags, `sitemap.xml`, `robots.txt`.
