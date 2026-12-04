import { handleAuthRoutes } from './routes/auth.js';
import { handleOnboardingRoutes } from './routes/onboarding.js';
import { handleResourceRoutes } from './routes/resources.js';
import { handleSkillsRoutes } from './routes/skills.js';
import { handleRoadmapRoutes } from './routes/roadmap.js';
import { handleWorkspaceRoutes } from './routes/workspace.js';
import { handleAiRoutes } from './routes/ai.js';
import { handleAnalyticsRoutes } from './routes/analytics.js';
import { handleProfileRoutes } from './routes/profile.js';
import { handleAdminRoutes } from './routes/admin.js';
import { checkRateLimit, sendJson, sendError } from './utils/http.js';

export async function handleApiRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (!pathname.startsWith('/api/')) {
    return false;
  }

  // Per-IP rate limiting
  const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
  const isAuthOrAi = pathname.startsWith('/api/auth/') || pathname.startsWith('/api/ai/');
  const rate = checkRateLimit(`${clientIp}:${isAuthOrAi ? 'strict' : 'general'}`, isAuthOrAi ? 40 : 120, 60_000);
  if (!rate.allowed) {
    sendError(res, 429, 'Too many requests. Please try again shortly.');
    return true;
  }

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { status: 'ok', service: 'aetherpath-api', timestamp: new Date().toISOString() });
      return true;
    }

    if (pathname.startsWith('/api/auth/')) {
      const handled = await handleAuthRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/onboarding')) {
      const handled = await handleOnboardingRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/resources')) {
      const handled = await handleResourceRoutes(req, res, pathname, url);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/skills/')) {
      const handled = await handleSkillsRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/roadmap')) {
      const handled = await handleRoadmapRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/workspace/')) {
      const handled = await handleWorkspaceRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/ai/')) {
      const handled = await handleAiRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/analytics/')) {
      const handled = await handleAnalyticsRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/profile')) {
      const handled = await handleProfileRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    if (pathname.startsWith('/api/admin/')) {
      const handled = await handleAdminRoutes(req, res, pathname);
      if (handled !== false) return true;
    }

    sendError(res, 404, 'API endpoint not found.');
    return true;
  } catch (err) {
    console.error('[API Error]', pathname, err.message);
    sendError(res, 500, 'An unexpected server error occurred.');
    return true;
  }
}
