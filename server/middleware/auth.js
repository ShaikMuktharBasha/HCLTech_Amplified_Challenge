import { getDb } from '../db/database.js';
import { parseCookies, SESSION_COOKIE_NAME, sha256, verifySessionToken } from '../utils/crypto.js';
import { sendError } from '../utils/http.js';

export function getAuthenticatedUser(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const db = getDb();

  // 1. Verify stateless HMAC-signed session token (works across serverless instances)
  const verified = verifySessionToken(rawToken);
  if (verified) {
    let userRow = db.prepare('SELECT id, email, name, avatar_url, role FROM users WHERE id = ?').get(verified.uid);
    if (!userRow) {
      db.prepare(`
        INSERT OR IGNORE INTO users (id, email, name, avatar_url, role)
        VALUES (?, ?, ?, ?, ?)
      `).run(verified.uid, verified.email, verified.name, verified.avatarUrl || null, verified.role || 'learner');
      db.prepare(`
        INSERT OR IGNORE INTO learner_profiles (user_id, onboarding_completed, learning_domain, target_career, experience_level)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        verified.uid,
        verified.onboardingCompleted ? 1 : 0,
        verified.learningDomain || '',
        verified.targetCareer || '',
        verified.experienceLevel || 'Beginner'
      );
      userRow = db.prepare('SELECT id, email, name, avatar_url, role FROM users WHERE id = ?').get(verified.uid);
    } else if (verified.onboardingCompleted) {
      db.prepare(`
        UPDATE learner_profiles
        SET onboarding_completed = 1,
            learning_domain = COALESCE(NULLIF(learning_domain, ''), ?),
            target_career = COALESCE(NULLIF(target_career, ''), ?),
            experience_level = COALESCE(NULLIF(experience_level, ''), ?)
        WHERE user_id = ?
      `).run(verified.learningDomain || '', verified.targetCareer || '', verified.experienceLevel || 'Beginner', verified.uid);
    }
    if (!userRow) return null;

    const tokenHash = sha256(rawToken);
    const sessRow = db.prepare('SELECT id FROM sessions WHERE token_hash = ?').get(tokenHash);
    return {
      id: userRow.id,
      email: userRow.email,
      name: userRow.name,
      avatarUrl: userRow.avatar_url,
      role: userRow.role,
      sessionId: sessRow?.id || null
    };
  }

  // 2. Fallback to DB-only session lookup
  const tokenHash = sha256(rawToken);
  const row = db.prepare(`
    SELECT
      u.id, u.email, u.name, u.avatar_url, u.role, u.created_at,
      s.id AS session_id, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(tokenHash);

  if (!row) return null;

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    role: row.role,
    sessionId: row.session_id
  };
}

export function requireAuth(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    sendError(res, 401, 'Authentication required.');
    return null;
  }
  return user;
}

export function requireAdmin(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'admin') {
    sendError(res, 403, 'Administrator privileges required.');
    return null;
  }
  return user;
}
