import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { readJsonBody, sendJson } from '../utils/http.js';

export async function handleProfileRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'PUT' && pathname === '/api/profile') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : user.name;
    const level = body.level || 'Beginner';
    const commitment = body.commitment || '5-10';
    const style = body.style || 'practical';
    const interests = Array.isArray(body.interests) ? body.interests : [];
    const existingSkills = typeof body.history === 'string'
      ? body.history.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name, user.id);
    db.prepare(`
      UPDATE learner_profiles
      SET
        experience_level = ?,
        weekly_hours = ?,
        learning_style = ?,
        interests_json = ?,
        existing_skills_json = ?,
        updated_at = datetime('now')
      WHERE user_id = ?
    `).run(level, commitment, style, JSON.stringify(interests), JSON.stringify(existingSkills), user.id);

    return sendJson(res, 200, { ok: true, name, level, commitment, style, interests, existingSkills });
  }

  return false;
}
