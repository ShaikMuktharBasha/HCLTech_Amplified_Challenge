import { getDb } from '../db/database.js';
import { parseCookies, SESSION_COOKIE_NAME, sha256 } from '../utils/crypto.js';
import { sendError } from '../utils/http.js';

export function getAuthenticatedUser(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const db = getDb();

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
