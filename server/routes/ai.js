import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError } from '../utils/http.js';

const ALLOWED_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'];

function getOrCreateConversation(db, userId) {
  let conv = db.prepare('SELECT id FROM ai_conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
  if (!conv) {
    const id = generateId();
    db.prepare('INSERT INTO ai_conversations (id, user_id, title) VALUES (?, ?, ?)').run(id, userId, 'Aetheria Coaching');
    conv = { id };
  }
  return conv.id;
}

function buildLearnerContext(db, userId) {
  const profile = db.prepare('SELECT * FROM learner_profiles WHERE user_id = ?').get(userId);
  const pathRow = db.prepare('SELECT * FROM learning_paths WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 1').get(userId);
  const assessment = db.prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);

  let roadmapContext = 'No active roadmap yet.';
  if (pathRow) {
    const stages = db.prepare('SELECT id, title FROM roadmap_stages WHERE path_id = ? ORDER BY order_index ASC').all(pathRow.id);
    const progRows = db.prepare('SELECT module_id, status FROM user_progress WHERE user_id = ?').all(userId);
    const progMap = new Map(progRows.map(p => [p.module_id, p.status]));

    const stageSummaries = stages.map(s => {
      const mods = db.prepare('SELECT id, title, module_type FROM learning_modules WHERE stage_id = ? ORDER BY order_index ASC').all(s.id);
      const completed = mods.filter(m => progMap.get(m.id) === 'completed').map(m => m.title);
      const unlocked = mods.filter(m => progMap.get(m.id) === 'unlocked').map(m => m.title);
      return `${s.title} (Completed: ${completed.join(', ') || 'none'}; Current/Unlocked: ${unlocked.join(', ') || 'none'})`;
    });
    roadmapContext = `Path: ${pathRow.title} (${pathRow.pace} pace). Stages: ${stageSummaries.join(' | ')}`;
  }

  const verifiedResources = db.prepare("SELECT title, provider, url FROM learning_resources WHERE status = 'active' LIMIT 15").all();

  return {
    profileSummary: profile
      ? `Career Goal: ${profile.target_career}, Domain: ${profile.learning_domain}, Level: ${profile.experience_level}, Weekly Hours: ${profile.weekly_hours}, Style: ${profile.learning_style}, Existing Skills: ${profile.existing_skills_json}`
      : 'No profile details.',
    assessmentSummary: assessment
      ? `Latest Diagnostic: ${assessment.score}/${assessment.total_questions} (${assessment.determined_level}). Strengths: ${assessment.strengths_json}. Weaknesses: ${assessment.weaknesses_json}`
      : 'No diagnostic assessment recorded yet.',
    roadmapContext,
    verifiedCatalogList: verifiedResources.map(r => `- ${r.provider}: ${r.title} (${r.url})`).join('\n')
  };
}

export async function handleAiRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/ai/status') {
    const user = requireAuth(req, res);
    if (!user) return true;
    const configured = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim());
    return sendJson(res, 200, {
      configured,
      models: ALLOWED_MODELS,
      defaultModel: ALLOWED_MODELS[0]
    });
  }

  if (req.method === 'GET' && pathname === '/api/ai/history') {
    const user = requireAuth(req, res);
    if (!user) return true;
    const convId = getOrCreateConversation(db, user.id);
    const messages = db.prepare('SELECT id, sender, content AS text, created_at AS timestamp FROM ai_conversation_messages WHERE conversation_id = ? ORDER BY created_at ASC').all(convId);
    return sendJson(res, 200, { conversationId: convId, messages });
  }

  if (req.method === 'DELETE' && pathname === '/api/ai/history') {
    const user = requireAuth(req, res);
    if (!user) return true;
    const convId = getOrCreateConversation(db, user.id);
    db.prepare('DELETE FROM ai_conversation_messages WHERE conversation_id = ?').run(convId);
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname === '/api/ai/chat') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const message = (body.message || '').trim();
    const requestedModel = ALLOWED_MODELS.includes(body.model) ? body.model : ALLOWED_MODELS[0];

    if (!message || message.length > 4000) {
      return sendError(res, 400, 'Please enter a message between 1 and 4000 characters.');
    }

    const convId = getOrCreateConversation(db, user.id);
    db.prepare('INSERT INTO ai_conversation_messages (id, conversation_id, sender, content) VALUES (?, ?, ?, ?)').run(
      generateId(), convId, 'user', message
    );

    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    if (!groqKey) {
      const boundaryMsg = `### Server-Side Groq API Key Required\n\nAetheria is configured to run securely on the server, and \`GROQ_API_KEY\` is not currently set in the server environment.\n\nTo enable live Groq responses:\n1. Add \`GROQ_API_KEY=gsk_...\` to your server \`.env\` file (or Vercel Environment Variables).\n2. Restart the server and send your message again.`;
      db.prepare('INSERT INTO ai_conversation_messages (id, conversation_id, sender, content) VALUES (?, ?, ?, ?)').run(
        generateId(), convId, 'bot', boundaryMsg
      );
      return sendJson(res, 200, {
        type: 'CHAT',
        explanation: boundaryMsg,
        integrationBoundary: 'groq_key_not_configured'
      });
    }

    const ctx = buildLearnerContext(db, user.id);
    const recentRows = db.prepare('SELECT sender, content FROM ai_conversation_messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 10').all(convId).reverse();

    const systemPrompt = `You are "Aetheria", the personal AI Learning Architect for AetherPath.
Learner Profile: ${ctx.profileSummary}
Assessment History: ${ctx.assessmentSummary}
Current Roadmap: ${ctx.roadmapContext}

Verified Open-Source Resource Catalog (ONLY recommend URLs from this list):
${ctx.verifiedCatalogList}

Respond ONLY with valid JSON:
{
  "type": "CHAT",
  "explanation": "Your concise, helpful, roadmap-aware response in Markdown. Include code examples, practice exercises, or quizzes when asked."
}

Never invent course URLs outside the verified catalog.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentRows.map(r => ({ role: r.sender === 'user' ? 'user' : 'assistant', content: r.content }))
    ];

    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${groqKey}`
        },
        body: JSON.stringify({
          model: requestedModel,
          response_format: { type: 'json_object' },
          messages,
          temperature: 0.3
        })
      });

      if (!groqRes.ok) {
        const errData = await groqRes.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `Groq HTTP ${groqRes.status}`);
      }

      const data = await groqRes.json();
      const raw = data.choices?.[0]?.message?.content || '';
      let parsed;
      try {
        parsed = JSON.parse(raw.trim());
      } catch {
        parsed = { type: 'CHAT', explanation: raw };
      }

      const explanation = typeof parsed.explanation === 'string' && parsed.explanation.trim()
        ? parsed.explanation.trim()
        : 'I have reviewed your question. Let me know which stage or concept you want to focus on next.';

      db.prepare('INSERT INTO ai_conversation_messages (id, conversation_id, sender, content) VALUES (?, ?, ?, ?)').run(
        generateId(), convId, 'bot', explanation
      );

      db.prepare(`
        INSERT INTO learning_activity (id, user_id, activity_type, entity_id, study_minutes)
        VALUES (?, ?, 'ai_coaching', ?, 5)
      `).run(generateId(), user.id, convId);

      return sendJson(res, 200, { type: 'CHAT', explanation });
    } catch (err) {
      const errMsg = `Aetheria encountered an issue reaching Groq Cloud: ${err.message}`;
      return sendError(res, 502, errMsg);
    }
  }

  return false;
}
