import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError } from '../utils/http.js';

function mapResourceRow(r) {
  return {
    id: r.id,
    title: r.title,
    provider: r.provider,
    description: r.description,
    category: r.category,
    topic: r.topic,
    difficulty: r.difficulty,
    resourceType: r.resource_type,
    estimatedDuration: r.estimated_duration,
    language: r.language,
    costType: r.cost_type,
    priceInfo: r.price_info,
    url: r.url,
    prerequisites: JSON.parse(r.prerequisites_json || '[]'),
    skills: JSON.parse(r.skills_json || '[]'),
    lastVerifiedAt: r.last_verified_at,
    status: r.status
  };
}

export async function handleResourceRoutes(req, res, pathname, url) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/resources/meta') {
    const rows = db.prepare("SELECT category, provider, difficulty, resource_type, cost_type FROM learning_resources WHERE status = 'active'").all();
    const unique = (key) => [...new Set(rows.map(r => r[key]).filter(Boolean))].sort();
    return sendJson(res, 200, {
      categories: unique('category'),
      providers: unique('provider'),
      difficulties: ['Beginner', 'Intermediate', 'Advanced'],
      resourceTypes: unique('resource_type'),
      costTypes: unique('cost_type')
    });
  }

  if (req.method === 'GET' && pathname === '/api/resources') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = url.searchParams.get('category') || '';
    const difficulty = url.searchParams.get('difficulty') || '';
    const provider = url.searchParams.get('provider') || '';
    const resourceType = url.searchParams.get('type') || '';
    const costType = url.searchParams.get('costType') || '';
    const skill = (url.searchParams.get('skill') || '').trim().toLowerCase();
    const maxHours = parseInt(url.searchParams.get('maxHours') || '', 10);

    let rows = db.prepare("SELECT * FROM learning_resources WHERE status = 'active' ORDER BY title ASC").all().map(mapResourceRow);

    if (q) {
      rows = rows.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.topic.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.skills.some(s => s.toLowerCase().includes(q))
      );
    }
    if (category) rows = rows.filter(r => r.category === category);
    if (difficulty) rows = rows.filter(r => r.difficulty === difficulty);
    if (provider) rows = rows.filter(r => r.provider === provider);
    if (resourceType) rows = rows.filter(r => r.resourceType === resourceType);
    if (costType) rows = rows.filter(r => r.costType === costType);
    if (skill) rows = rows.filter(r => r.skills.some(s => s.toLowerCase().includes(skill)));
    if (!isNaN(maxHours) && maxHours > 0) {
      rows = rows.filter(r => {
        const hrs = parseInt(r.estimatedDuration, 10);
        return isNaN(hrs) || hrs <= maxHours;
      });
    }

    return sendJson(res, 200, { resources: rows, total: rows.length });
  }

  if (req.method === 'POST' && pathname === '/api/resources/report') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const resourceId = (body.resourceId || '').trim();
    const reason = (body.reason || '').trim();

    if (!resourceId || !reason) {
      return sendError(res, 400, 'Resource ID and report reason are required.');
    }

    const exists = db.prepare('SELECT id FROM learning_resources WHERE id = ?').get(resourceId);
    if (!exists) {
      return sendError(res, 404, 'Resource not found.');
    }

    db.prepare(`
      INSERT INTO resource_reports (id, resource_id, user_id, reason)
      VALUES (?, ?, ?, ?)
    `).run(generateId(), resourceId, user.id, reason);

    return sendJson(res, 201, { ok: true, message: 'Thank you. The resource link report has been logged for review.' });
  }

  return false;
}
