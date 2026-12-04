import { handleApiRequest } from '../server/app.js';

export default async function handler(req, res) {
  // Ensure req.url preserves the /api/... path even under Vercel rewrites
  if (req.url && !req.url.startsWith('/api/')) {
    const rawPath = req.query?.path;
    const suffix = Array.isArray(rawPath) ? rawPath.join('/') : (rawPath || '');
    req.url = `/api/${suffix}`;
  }

  const handled = await handleApiRequest(req, res);
  if (!handled && !res.writableEnded) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'API route not found' }));
  }
}
