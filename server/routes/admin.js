import { getDb } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError, isSafeHttpUrl } from '../utils/http.js';

export async function handleAdminRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/admin/overview') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const usersCount = db.prepare('SELECT COUNT(*) AS count FROM users').get()?.count || 0;
    const pathsCount = db.prepare('SELECT COUNT(*) AS count FROM learning_paths WHERE is_active = 1').get()?.count || 0;
    const resourcesCount = db.prepare("SELECT COUNT(*) AS count FROM learning_resources WHERE status = 'active'").get()?.count || 0;
    const reports = db.prepare(`
      SELECT rr.id, rr.resource_id, rr.reason, rr.status, rr.created_at, lr.title AS resource_title, lr.url AS resource_url
      FROM resource_reports rr
      JOIN learning_resources lr ON lr.id = rr.resource_id
      ORDER BY rr.created_at DESC
      LIMIT 20
    `).all();

    return sendJson(res, 200, {
      health: { status: 'healthy', usersCount, pathsCount, resourcesCount },
      reports
    });
  }

  if (req.method === 'POST' && pathname === '/api/admin/resources') {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const body = await readJsonBody(req);
    const title = (body.title || '').trim();
    const provider = (body.provider || '').trim();
    const description = (body.description || '').trim();
    const category = (body.category || 'Programming').trim();
    const topic = (body.topic || category).trim();
    const difficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(body.difficulty) ? body.difficulty : 'Beginner';
    const resourceType = (body.resourceType || 'Course').trim();
    const estimatedDuration = (body.estimatedDuration || '10 hrs').trim();
    const costType = ['Free', 'Freemium', 'Paid'].includes(body.costType) ? body.costType : 'Free';
    const url = (body.url || '').trim();
    const skills = Array.isArray(body.skills) ? body.skills : [];

    if (!title || !provider || !description || !isSafeHttpUrl(url)) {
      return sendError(res, 400, 'Title, provider, description, and a valid http/https URL are required.');
    }

    const id = 'res-' + generateId().slice(0, 8);
    const today = new Date().toISOString().slice(0, 10);

    db.prepare(`
      INSERT INTO learning_resources (
        id, title, provider, description, category, topic, difficulty,
        resource_type, estimated_duration, language, cost_type, price_info,
        url, prerequisites_json, skills_json, last_verified_at, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'English', ?, ?, ?, '[]', ?, ?, 'active')
    `).run(id, title, provider, description, category, topic, difficulty, resourceType, estimatedDuration, costType, costType, url, JSON.stringify(skills), today);

    return sendJson(res, 201, { ok: true, id });
  }

  const verifyMatch = pathname.match(/^\/api\/admin\/resources\/([^/]+)\/verify$/);
  if (req.method === 'PATCH' && verifyMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    const today = new Date().toISOString().slice(0, 10);
    db.prepare("UPDATE learning_resources SET last_verified_at = ?, status = 'active' WHERE id = ?").run(today, verifyMatch[1]);
    return sendJson(res, 200, { ok: true, lastVerifiedAt: today });
  }

  const reportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)\/resolve$/);
  if (req.method === 'PATCH' && reportMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return true;

    db.prepare("UPDATE resource_reports SET status = 'resolved' WHERE id = ?").run(reportMatch[1]);
    return sendJson(res, 200, { ok: true });
  }

  return false;
}
