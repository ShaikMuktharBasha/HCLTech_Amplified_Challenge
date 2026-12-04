import { handleApiRequest } from '../server/app.js';

export default async function handler(req, res) {
  // Reconstruct original /api/... path from Vercel rewrite ?__path=...
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const rewrittenPath = urlObj.searchParams.get('__path');
  if (rewrittenPath !== null) {
    urlObj.searchParams.delete('__path');
    const qs = urlObj.searchParams.toString();
    req.url = `/api/${rewrittenPath}${qs ? `?${qs}` : ''}`;
  }

  const handled = await handleApiRequest(req, res);
  if (!handled && !res.writableEnded) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found' }));
  }
}
