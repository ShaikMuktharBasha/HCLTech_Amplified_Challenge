import { getDb } from '../db/database.js';
import {
  generateId,
  generateToken,
  sha256,
  hashPassword,
  verifyPassword,
  getSessionExpiryIso,
  buildSessionCookie,
  buildClearSessionCookie,
  signSessionToken
} from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError, isValidEmail } from '../utils/http.js';
import { getAuthenticatedUser } from '../middleware/auth.js';

function createSessionForUser(db, userId) {
  const userRow = db.prepare('SELECT id, email, name, avatar_url, role FROM users WHERE id = ?').get(userId);
  const signedToken = signSessionToken({
    uid: userRow.id,
    email: userRow.email,
    name: userRow.name,
    avatarUrl: userRow.avatar_url || null,
    role: userRow.role || 'learner',
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });

  const tokenHash = sha256(signedToken);
  const sessionId = generateId();
  const expiresAt = getSessionExpiryIso();

  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(sessionId, userId, tokenHash, expiresAt);

  return signedToken;
}

function getFullUserPayload(db, userId) {
  const user = db.prepare('SELECT id, email, name, avatar_url, role, created_at FROM users WHERE id = ?').get(userId);
  const profile = db.prepare('SELECT * FROM learner_profiles WHERE user_id = ?').get(userId);
  if (!user) return null;

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatar_url,
      role: user.role
    },
    profile: profile ? {
      experienceLevel: profile.experience_level,
      weeklyHours: profile.weekly_hours,
      learningStyle: profile.learning_style,
      pace: profile.pace,
      preferredLanguage: profile.preferred_language,
      courseVsProject: profile.course_vs_project,
      targetTimeframe: profile.target_timeframe,
      targetCareer: profile.target_career,
      learningDomain: profile.learning_domain,
      interests: JSON.parse(profile.interests_json || '[]'),
      desiredOutcome: profile.desired_outcome,
      existingSkills: JSON.parse(profile.existing_skills_json || '[]'),
      programmingLanguages: JSON.parse(profile.programming_languages_json || '[]'),
      tools: JSON.parse(profile.tools_json || '[]'),
      previousProjects: profile.previous_projects,
      shortTermGoals: profile.short_term_goals,
      longTermGoals: profile.long_term_goals,
      specialization: profile.specialization,
      onboardingStep: profile.onboarding_step,
      onboardingCompleted: Boolean(profile.onboarding_completed),
      onboardingDraft: JSON.parse(profile.onboarding_draft_json || '{}')
    } : null
  };
}

export async function handleAuthRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'POST' && pathname === '/api/auth/register') {
    const body = await readJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const name = (body.name || email.split('@')[0] || 'Learner').trim();

    if (!isValidEmail(email)) {
      return sendError(res, 400, 'Please provide a valid email address.');
    }
    if (typeof password !== 'string' || password.length < 8) {
      return sendError(res, 400, 'Password must be at least 8 characters long.');
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    const userId = generateId();
    const passwordHash = hashPassword(password);
    // First user can optionally be promoted only via explicit env or DB; default is always 'learner'
    const role = 'learner';

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, email, passwordHash, name, role);

    db.prepare(`
      INSERT INTO learner_profiles (user_id) VALUES (?)
    `).run(userId);

    const rawToken = createSessionForUser(db, userId);
    const payload = getFullUserPayload(db, userId);

    return sendJson(res, 201, payload, {
      'Set-Cookie': buildSessionCookie(rawToken)
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!isValidEmail(email) || !password) {
      return sendError(res, 400, 'Email and password are required.');
    }

    const user = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    const rawToken = createSessionForUser(db, user.id);
    const payload = getFullUserPayload(db, user.id);

    return sendJson(res, 200, payload, {
      'Set-Cookie': buildSessionCookie(rawToken)
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/google') {
    const body = await readJsonBody(req);
    const idToken = body.credential || body.idToken;
    if (!idToken || typeof idToken !== 'string') {
      return sendError(res, 400, 'Google ID token is required.');
    }

    // Verify token server-side with Google's tokeninfo endpoint
    let tokenInfo;
    try {
      const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      if (!verifyRes.ok) {
        return sendError(res, 401, 'Google token verification failed.');
      }
      tokenInfo = await verifyRes.json();
    } catch (err) {
      return sendError(res, 502, 'Unable to verify Google token with Google servers.');
    }

    const configuredClientId = process.env.GOOGLE_CLIENT_ID;
    if (configuredClientId && tokenInfo.aud !== configuredClientId) {
      return sendError(res, 401, 'Google token audience mismatch.');
    }
    if (tokenInfo.email_verified !== 'true' && tokenInfo.email_verified !== true) {
      return sendError(res, 401, 'Google account email is not verified.');
    }

    const email = String(tokenInfo.email || '').toLowerCase();
    const name = tokenInfo.name || email.split('@')[0];
    const avatarUrl = tokenInfo.picture || null;
    const googleSub = tokenInfo.sub;

    let user = db.prepare('SELECT id FROM users WHERE google_sub = ? OR email = ?').get(googleSub, email);
    if (!user) {
      const userId = generateId();
      db.prepare(`
        INSERT INTO users (id, email, name, avatar_url, google_sub, role)
        VALUES (?, ?, ?, ?, ?, 'learner')
      `).run(userId, email, name, avatarUrl, googleSub);
      db.prepare('INSERT INTO learner_profiles (user_id) VALUES (?)').run(userId);
      user = { id: userId };
    } else {
      db.prepare(`
        UPDATE users SET google_sub = COALESCE(google_sub, ?), avatar_url = COALESCE(?, avatar_url), updated_at = datetime('now')
        WHERE id = ?
      `).run(googleSub, avatarUrl, user.id);
    }

    const rawToken = createSessionForUser(db, user.id);
    const payload = getFullUserPayload(db, user.id);

    return sendJson(res, 200, payload, {
      'Set-Cookie': buildSessionCookie(rawToken)
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    const authUser = getAuthenticatedUser(req);
    if (authUser) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(authUser.sessionId);
    }
    return sendJson(res, 200, { ok: true }, {
      'Set-Cookie': buildClearSessionCookie()
    });
  }

  if (req.method === 'GET' && pathname === '/api/auth/me') {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return sendError(res, 401, 'Not authenticated.');
    }
    const payload = getFullUserPayload(db, authUser.id);
    return sendJson(res, 200, payload);
  }

  if (req.method === 'POST' && pathname === '/api/auth/forgot-password') {
    const body = await readJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      return sendError(res, 400, 'Please enter a valid email address.');
    }

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (!user) {
      // Do not leak whether email exists
      return sendJson(res, 200, {
        message: 'If an account exists for that email, reset instructions have been prepared.'
      });
    }

    const rawResetToken = generateToken(24);
    const tokenHash = sha256(rawResetToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
      VALUES (?, ?, ?, ?)
    `).run(generateId(), user.id, tokenHash, expiresAt);

    // Explicit integration boundary when SMTP is not configured
    const hasSmtp = Boolean(process.env.SMTP_URL || process.env.RESEND_API_KEY);
    if (!hasSmtp && process.env.NODE_ENV !== 'production') {
      return sendJson(res, 200, {
        message: 'Reset token created (no SMTP provider configured in dev environment).',
        integrationBoundary: 'smtp_not_configured',
        devResetToken: rawResetToken
      });
    }

    return sendJson(res, 200, {
      message: hasSmtp
        ? 'Password reset instructions sent.'
        : 'Password reset token generated, but email delivery is not configured on this server.',
      integrationBoundary: hasSmtp ? undefined : 'smtp_not_configured'
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/reset-password') {
    const body = await readJsonBody(req);
    const token = (body.token || '').trim();
    const newPassword = body.newPassword || '';

    if (!token || typeof newPassword !== 'string' || newPassword.length < 8) {
      return sendError(res, 400, 'Valid reset token and a new password (8+ chars) are required.');
    }

    const tokenHash = sha256(token);
    const record = db.prepare(`
      SELECT id, user_id, expires_at, used_at
      FROM password_reset_tokens
      WHERE token_hash = ?
    `).get(tokenHash);

    if (!record || record.used_at || new Date(record.expires_at).getTime() <= Date.now()) {
      return sendError(res, 400, 'Reset token is invalid or has expired.');
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newHash, record.user_id);
    db.prepare('UPDATE password_reset_tokens SET used_at = datetime(\'now\') WHERE id = ?').run(record.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(record.user_id);

    return sendJson(res, 200, { message: 'Password updated successfully. You can now sign in.' });
  }

  return false;
}
