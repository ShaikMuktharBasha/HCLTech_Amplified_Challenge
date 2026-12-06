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
  const haystack = `${moduleTitle} ${(skills || []).join(' ')}`.toLowerCase();

  if (haystack.includes('html') || haystack.includes('css') || haystack.includes('responsive')) {
    return [
      {
        id: 'wq-1',
        question: 'Which HTML5 landmark element represents the primary unique content of a document?',
        options: ['<div class="wrapper">', '<main>', '<aside>', '<span>'],
        correctIndex: 1,
        explanation: '<main> identifies the primary content landmark for accessibility and SEO.'
      },
      {
        id: 'wq-2',
        question: 'Which CSS Grid property value creates responsive columns without fixed media queries?',
        options: [
          'repeat(auto-fit, minmax(180px, 1fr))',
          'float: left; width: 33%',
          'position: absolute',
          'display: inline'
        ],
        correctIndex: 0,
        explanation: 'repeat(auto-fit, minmax(..., 1fr)) adapts column counts to available viewport width.'
      }
    ];
  }

  if (haystack.includes('javascript') || haystack.includes('es6') || haystack.includes('dom')) {
    return [
      {
        id: 'wq-1',
        question: 'Which JavaScript array method returns a new array with only elements passing a predicate?',
        options: ['.forEach()', '.filter()', '.push()', '.splice()'],
        correctIndex: 1,
        explanation: '.filter() returns a new array containing only items where the callback returns true.'
      },
      {
        id: 'wq-2',
        question: 'Why should user-provided text be rendered with textContent rather than innerHTML?',
        options: [
          'textContent prevents XSS by treating the string as plain text instead of executable HTML',
          'innerHTML only works on <button> elements',
          'textContent automatically translates languages',
          'innerHTML cannot render numbers'
        ],
        correctIndex: 0,
        explanation: 'textContent safely escapes HTML characters so injected scripts cannot execute.'
      }
    ];
  }

  if (haystack.includes('react') || haystack.includes('hooks') || haystack.includes('spa')) {
    return [
      {
        id: 'wq-1',
        question: 'Why should React state updates create new objects/arrays rather than mutating in place?',
        options: [
          'Arrays cannot be modified in JavaScript',
          'React compares object references to detect changes and trigger re-renders',
          'Mutation deletes CSS styles',
          'Props are stored in cookies'
        ],
        correctIndex: 1,
        explanation: 'React uses shallow reference equality to determine when a component needs to re-render.'
      },
      {
        id: 'wq-2',
        question: 'What is the purpose of returning a cleanup function from useEffect?',
        options: [
          'To cancel timers, subscriptions, or listeners before re-running or unmounting',
          'To compile JSX at runtime',
          'To permanently disable state updates',
          'To reset browser cookies'
        ],
        correctIndex: 0,
        explanation: 'Cleanup functions prevent memory leaks and stale callbacks when components unmount.'
      }
    ];
  }

  if (haystack.includes('sql') || haystack.includes('postgres') || haystack.includes('database')) {
    return [
      {
        id: 'wq-1',
        question: 'Which SQL clause filters aggregated groups after GROUP BY is evaluated?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        correctIndex: 1,
        explanation: 'WHERE filters rows before grouping; HAVING filters grouped aggregates.'
      },
      {
        id: 'wq-2',
        question: 'Why do we add database indexes on foreign-key and frequently filtered columns?',
        options: [
          'To turn full table scans into fast B-Tree lookups',
          'To remove all primary keys',
          'To disable transactions',
          'To store images inside JSON'
        ],
        correctIndex: 0,
        explanation: 'Indexes dramatically speed up WHERE filters and JOIN lookups.'
      }
    ];
  }

  if (haystack.includes('node') || haystack.includes('api') || haystack.includes('backend') || haystack.includes('auth')) {
    return [
      {
        id: 'wq-1',
        question: 'Which HTTP status code indicates an authenticated user lacks permission for an action?',
        options: ['401 Unauthorized', '403 Forbidden', '200 OK', '404 Not Found'],
        correctIndex: 1,
        explanation: '403 Forbidden means credentials are valid, but the role/user lacks permission.'
      },
      {
        id: 'wq-2',
        question: 'Why should session tokens be stored in HttpOnly cookies?',
        options: [
          'To block client-side JavaScript from reading the token during an XSS attack',
          'To make the cookie visible in the URL bar',
          'To bypass password hashing',
          'To disable CORS headers'
        ],
        correctIndex: 0,
        explanation: 'HttpOnly prevents document.cookie access from JavaScript.'
      }
    ];
  }

  if (haystack.includes('python') || haystack.includes('machine learning') || haystack.includes('ai') || haystack.includes('data')) {
    return [
      {
        id: 'wq-1',
        question: 'Why should train/test splitting happen BEFORE fitting a feature scaler?',
        options: [
          'To increase training dataset size',
          'To prevent test-set statistics from leaking into model training',
          'Because scalers only accept test data',
          'To skip cross-validation'
        ],
        correctIndex: 1,
        explanation: 'Computing scaling parameters on test data causes data leakage and optimistic scores.'
      },
      {
        id: 'wq-2',
        question: 'Which metrics are most informative when evaluating an imbalanced binary classifier?',
        options: [
          'Precision, Recall, and F1-Score',
          'Training loss only',
          'Raw dataset row count',
          'Number of CSV columns'
        ],
        correctIndex: 0,
        explanation: 'Precision, Recall, and F1 capture false positives and false negatives on imbalanced classes.'
      }
    ];
  }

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
      correctIndex: 1,
      explanation: `Strong mental models in ${topic} make advanced modules faster and easier to reason about.`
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
      correctIndex: 0,
      explanation: 'Hands-on implementation and edge-case testing cement practical mastery.'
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
    const results = [];
    for (const q of bank) {
      const a = answers.find(item => item.questionId === q.id);
      const isCorrect = Boolean(a && Number(a.selectedOption) === q.correctIndex);
      if (isCorrect) {
        score += 1;
      }
      results.push({
        questionId: q.id,
        correct: isCorrect,
        explanation: q.explanation || ''
      });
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

    return sendJson(res, 200, { score, total: bank.length, passed: Boolean(passed), results });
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
