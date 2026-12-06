import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError, isSafeHttpUrl } from '../utils/http.js';

function ensureModuleInDb(db, userId, moduleId, meta = {}) {
  let mod = db.prepare('SELECT * FROM learning_modules WHERE id = ?').get(moduleId);
  if (!mod) {
    let pathRow = db.prepare('SELECT id FROM learning_paths WHERE user_id = ? AND is_active = 1 LIMIT 1').get(userId);
    if (!pathRow) {
      const pathId = generateId();
      db.prepare(`
        INSERT INTO learning_paths (id, user_id, title, career_goal, description, estimated_hours, pace, is_active)
        VALUES (?, ?, ?, ?, ?, 40, 'standard', 1)
      `).run(pathId, userId, meta.pathTitle || 'Personalized Learning Path', meta.careerGoal || 'Software Engineering', 'Active learning roadmap');
      pathRow = { id: pathId };
    }

    let stageRow = db.prepare('SELECT id FROM roadmap_stages WHERE path_id = ? ORDER BY order_index ASC LIMIT 1').get(pathRow.id);
    if (!stageRow) {
      const stageId = generateId();
      db.prepare(`
        INSERT INTO roadmap_stages (id, path_id, order_index, title, objectives_json, estimated_hours)
        VALUES (?, ?, 0, ?, '[]', 20)
      `).run(stageId, pathRow.id, meta.phaseName || 'Active Stage');
      stageRow = { id: stageId };
    }

    db.prepare(`
      INSERT OR IGNORE INTO learning_modules (id, stage_id, order_index, title, module_type, description, estimated_duration, difficulty, skills_json)
      VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?)
    `).run(
      moduleId,
      stageRow.id,
      meta.title || 'Learning Module',
      meta.type || 'course',
      meta.description || 'Active roadmap module.',
      meta.duration || '10 hrs',
      meta.difficulty || 'Beginner',
      JSON.stringify(Array.isArray(meta.skills) ? meta.skills : [])
    );
    mod = db.prepare('SELECT * FROM learning_modules WHERE id = ?').get(moduleId);
  }

  db.prepare(`
    INSERT OR IGNORE INTO user_progress (id, user_id, module_id, status)
    VALUES (?, ?, ?, 'unlocked')
  `).run(generateId(), userId, moduleId);

  return mod;
}

function getModuleQuiz(moduleTitle = '', skills = []) {
  const topic = skills[0] || moduleTitle || 'Core Concept';
  return [
    {
      id: 'wq-1',
      question: `What is the primary goal of mastering ${topic} before moving to downstream modules?`,
      options: [
        'To memorize syntax without building anything',
        `To establish foundational mental models that ${topic} prerequisites depend on`,
        'To skip all practical projects',
        'To avoid reading official documentation'
      ],
      correctIndex: 1
    },
    {
      id: 'wq-2',
      question: `Which practice best reinforces ${topic} in a production workflow?`,
      options: [
        'Applying concepts in a small project and testing edge cases',
        'Watching tutorials passively at 2x speed without coding',
        'Copying code without understanding inputs and outputs',
        'Ignoring error handling'
      ],
      correctIndex: 0
    }
  ];
}

export async function handleWorkspaceRoutes(req, res, pathname) {
  const db = getDb();

  // Save personal notes & bookmark
  const notesMatch = pathname.match(/^\/api\/workspace\/module\/([^/]+)\/notes$/);
  if (req.method === 'PUT' && notesMatch) {
    const user = requireAuth(req, res);
    if (!user) return true;

    const moduleId = notesMatch[1];
    const body = await readJsonBody(req);
    const notes = typeof body.notes === 'string' ? body.notes.slice(0, 10000) : '';
    const bookmarked = body.bookmarked ? 1 : 0;

    ensureModuleInDb(db, user.id, moduleId, body.meta || {});

    db.prepare(`
      UPDATE user_progress
      SET notes = ?, bookmarked = ?, updated_at = datetime('now')
      WHERE user_id = ? AND module_id = ?
    `).run(notes, bookmarked, user.id, moduleId);

    return sendJson(res, 200, { ok: true, notes, bookmarked: Boolean(bookmarked) });
  }

  // Get module quiz & submissions
  const detailMatch = pathname.match(/^\/api\/workspace\/module\/([^/]+)$/);
  if (req.method === 'GET' && detailMatch) {
    const user = requireAuth(req, res);
    if (!user) return true;

    const moduleId = detailMatch[1];
    const mod = ensureModuleInDb(db, user.id, moduleId);

    const skills = JSON.parse(mod.skills_json || '[]');
    const quiz = getModuleQuiz(mod.title, skills).map(q => ({
      id: q.id,
      question: q.question,
      options: q.options
    }));

    const submissions = db.prepare(`
      SELECT id, github_url, live_url, description, evidence_notes, submitted_at
      FROM project_submissions
      WHERE user_id = ? AND module_id = ?
      ORDER BY submitted_at DESC
    `).all(user.id, moduleId);

    const attempts = db.prepare(`
      SELECT id, score, total, passed, created_at
      FROM quiz_attempts
      WHERE user_id = ? AND module_id = ?
      ORDER BY created_at DESC LIMIT 5
    `).all(user.id, moduleId);

    return sendJson(res, 200, { quiz, submissions, attempts });
  }

  // Submit module quiz
  const quizMatch = pathname.match(/^\/api\/workspace\/module\/([^/]+)\/quiz$/);
  if (req.method === 'POST' && quizMatch) {
    const user = requireAuth(req, res);
    if (!user) return true;

    const moduleId = quizMatch[1];
    const body = await readJsonBody(req);
    const mod = ensureModuleInDb(db, user.id, moduleId, body.meta || {});
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const bank = getModuleQuiz(mod.title, JSON.parse(mod.skills_json || '[]'));

    let score = 0;
    for (const q of bank) {
      const a = answers.find(item => item.questionId === q.id);
      if (a && Number(a.selectedOption) === q.correctIndex) {
        score += 1;
      }
    }

    const passed = score === bank.length ? 1 : 0;
    db.prepare(`
      INSERT INTO quiz_attempts (id, user_id, module_id, score, total, passed, answers_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(generateId(), user.id, moduleId, score, bank.length, passed, JSON.stringify(answers));

    if (passed) {
      db.prepare(`
        INSERT INTO learning_activity (id, user_id, activity_type, entity_id, study_minutes)
        VALUES (?, ?, 'quiz_passed', ?, 15)
      `).run(generateId(), user.id, moduleId);
    }

    return sendJson(res, 200, { score, total: bank.length, passed: Boolean(passed) });
  }

  // Submit project evidence
  const projMatch = pathname.match(/^\/api\/workspace\/module\/([^/]+)\/project$/);
  if (req.method === 'POST' && projMatch) {
    const user = requireAuth(req, res);
    if (!user) return true;

    const moduleId = projMatch[1];
    const body = await readJsonBody(req);
    const githubUrl = (body.githubUrl || '').trim();
    const liveUrl = (body.liveUrl || '').trim();
    const description = (body.description || '').trim();
    const evidenceNotes = (body.evidenceNotes || '').trim();

    if (!isSafeHttpUrl(githubUrl)) {
      return sendError(res, 400, 'Please provide a valid GitHub repository URL (https://...).');
    }
    if (liveUrl && !isSafeHttpUrl(liveUrl)) {
      return sendError(res, 400, 'Live deployment URL must start with http:// or https://.');
    }
    if (!description) {
      return sendError(res, 400, 'Please provide a short project description.');
    }

    const subId = generateId();
    db.prepare(`
      INSERT INTO project_submissions (id, user_id, module_id, github_url, live_url, description, evidence_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(subId, user.id, moduleId, githubUrl, liveUrl, description, evidenceNotes);

    db.prepare(`
      INSERT INTO learning_activity (id, user_id, activity_type, entity_id, study_minutes)
      VALUES (?, ?, 'project_submitted', ?, 60)
    `).run(generateId(), user.id, moduleId);

    return sendJson(res, 201, {
      ok: true,
      submission: { id: subId, githubUrl, liveUrl, description, evidenceNotes, submittedAt: new Date().toISOString() }
    });
  }

  return false;
}
