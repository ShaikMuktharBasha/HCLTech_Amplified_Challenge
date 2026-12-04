import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB_PATH = path.resolve(process.cwd(), 'data', `test_${Date.now()}.db`);
process.env.DATABASE_PATH = TEST_DB_PATH;
process.env.NODE_ENV = 'test';

import { hashPassword, verifyPassword, parseCookies, sha256 } from '../server/utils/crypto.js';
import { isValidEmail, isSafeHttpUrl } from '../server/utils/http.js';
import { handleApiRequest } from '../server/app.js';
import { getDb } from '../server/db/database.js';

let server;
let baseUrl;

async function apiCall(pathname, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const setCookie = res.headers.get('set-cookie');
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, setCookie };
}

before(async () => {
  server = http.createServer(async (req, res) => {
    const handled = await handleApiRequest(req, res);
    if (!handled && !res.writableEnded) {
      res.statusCode = 404;
      res.end('Not found');
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  try {
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
    if (fs.existsSync(`${TEST_DB_PATH}-wal`)) fs.unlinkSync(`${TEST_DB_PATH}-wal`);
    if (fs.existsSync(`${TEST_DB_PATH}-shm`)) fs.unlinkSync(`${TEST_DB_PATH}-shm`);
  } catch {}
});

describe('Unit: Crypto & Validation Helpers', () => {
  it('hashes and verifies passwords with scrypt timingSafeEqual', () => {
    const hash = hashPassword('SecurePass123!');
    assert.equal(verifyPassword('SecurePass123!', hash), true);
    assert.equal(verifyPassword('WrongPass', hash), false);
  });

  it('parses cookies and computes sha256', () => {
    const cookies = parseCookies('aetherpath_session=abc123; theme=dark');
    assert.equal(cookies.aetherpath_session, 'abc123');
    assert.equal(sha256('test').length, 64);
  });

  it('validates emails and safe http/https URLs', () => {
    assert.equal(isValidEmail('learner@example.com'), true);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isSafeHttpUrl('https://react.dev/learn'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  });
});

describe('Integration: Full User Journey & Security RBAC', () => {
  let sessionCookie = '';
  let userId = '';
  let unlockedModuleId = '';
  let lockedModuleId = '';

  it('rejects unauthenticated access to protected endpoints', async () => {
    const me = await apiCall('/api/auth/me');
    assert.equal(me.status, 401);
    const rm = await apiCall('/api/roadmap');
    assert.equal(rm.status, 401);
  });

  it('registers a new learner and issues HttpOnly session cookie', async () => {
    const res = await apiCall('/api/auth/register', {
      method: 'POST',
      body: { email: 'journey@example.com', password: 'Password123!', name: 'Journey Learner' }
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, 'learner');
    assert.ok(res.setCookie && res.setCookie.includes('HttpOnly'));
    sessionCookie = res.setCookie.split(';')[0];
    userId = res.data.user.id;
  });

  it('saves onboarding progress and completes diagnostic assessment', async () => {
    const saveStep = await apiCall('/api/onboarding/step', {
      method: 'PUT',
      cookie: sessionCookie,
      body: { step: 3, draft: { learningDomain: 'frontend', targetCareer: 'Frontend Engineer' } }
    });
    assert.equal(saveStep.status, 200);
    assert.equal(saveStep.data.onboardingStep, 3);

    const qs = await apiCall('/api/onboarding/assessment/questions', {
      method: 'POST',
      cookie: sessionCookie,
      body: { learningDomain: 'frontend' }
    });
    assert.equal(qs.status, 200);
    assert.equal(qs.data.questions.length, 5);

    const comp = await apiCall('/api/onboarding/complete', {
      method: 'POST',
      cookie: sessionCookie,
      body: {
        draft: { learningDomain: 'frontend', targetCareer: 'Frontend Engineer', existingSkills: ['HTML5'] },
        answers: [{ questionId: 'fe-q1', selectedOption: 1 }, { questionId: 'fe-q2', selectedOption: 1 }]
      }
    });
    assert.equal(comp.status, 200);
    assert.equal(comp.data.assessment.determinedLevel, 'Intermediate');
  });

  it('retrieves verified open-source resources and skill matrix', async () => {
    const resCatalog = await apiCall('/api/resources?provider=freeCodeCamp', { cookie: sessionCookie });
    assert.equal(resCatalog.status, 200);
    assert.ok(resCatalog.data.resources.length >= 1);

    const matrix = await apiCall('/api/skills/matrix', { cookie: sessionCookie });
    assert.equal(matrix.status, 200);
    assert.ok(Array.isArray(matrix.data.matrix));
  });

  it('generates sequential roadmap and enforces prerequisite locks', async () => {
    const gen = await apiCall('/api/roadmap/generate', {
      method: 'POST',
      cookie: sessionCookie,
      body: { domain: 'frontend', level: 'Beginner', pace: 'standard', careerGoal: 'Frontend Engineer' }
    });
    assert.equal(gen.status, 201);
    const nodes = gen.data.roadmap.phases.flatMap(p => p.nodes);
    unlockedModuleId = nodes.find(n => n.status === 'unlocked').id;
    lockedModuleId = nodes.find(n => n.status === 'locked').id;
    assert.ok(unlockedModuleId && lockedModuleId);

    // Attempt to complete locked module -> 409 Conflict
    const lockedAttempt = await apiCall(`/api/roadmap/module/${lockedModuleId}/status`, {
      method: 'PATCH',
      cookie: sessionCookie,
      body: { status: 'completed' }
    });
    assert.equal(lockedAttempt.status, 409);

    // Attempt to skip without override reason -> 400 Bad Request
    const skipNoReason = await apiCall(`/api/roadmap/module/${unlockedModuleId}/status`, {
      method: 'PATCH',
      cookie: sessionCookie,
      body: { status: 'skipped', overrideReason: '' }
    });
    assert.equal(skipNoReason.status, 400);

    // Complete unlocked module -> unlocks next
    const comp = await apiCall(`/api/roadmap/module/${unlockedModuleId}/status`, {
      method: 'PATCH',
      cookie: sessionCookie,
      body: { status: 'completed' }
    });
    assert.equal(comp.status, 200);
  });

  it('persists workspace notes, quiz attempt, project submission, and analytics', async () => {
    const notes = await apiCall(`/api/workspace/module/${unlockedModuleId}/notes`, {
      method: 'PUT',
      cookie: sessionCookie,
      body: { notes: 'Flexbox notes', bookmarked: true }
    });
    assert.equal(notes.status, 200);

    const quiz = await apiCall(`/api/workspace/module/${unlockedModuleId}/quiz`, {
      method: 'POST',
      cookie: sessionCookie,
      body: { answers: [{ questionId: 'wq-1', selectedOption: 1 }, { questionId: 'wq-2', selectedOption: 0 }] }
    });
    assert.equal(quiz.status, 200);
    assert.equal(quiz.data.passed, true);

    const proj = await apiCall(`/api/workspace/module/${unlockedModuleId}/project`, {
      method: 'POST',
      cookie: sessionCookie,
      body: { githubUrl: 'https://github.com/example/portfolio', description: 'Responsive portfolio' }
    });
    assert.equal(proj.status, 201);

    const analytics = await apiCall('/api/analytics/summary', { cookie: sessionCookie });
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.completedModules >= 1);
    assert.ok(analytics.data.projectCount >= 1);
  });

  it('enforces RBAC on admin routes (403 for learner, 200 for admin)', async () => {
    const denied = await apiCall('/api/admin/overview', { cookie: sessionCookie });
    assert.equal(denied.status, 403);

    const db = getDb();
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(userId);

    const allowed = await apiCall('/api/admin/overview', { cookie: sessionCookie });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.data.health.status, 'healthy');
  });
});
