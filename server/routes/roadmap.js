import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError } from '../utils/http.js';

function buildStructuredStages(domain, level, pace, db) {
  const resources = db.prepare("SELECT * FROM learning_resources WHERE status = 'active'").all();
  const findRes = (ids) => ids.filter(id => resources.some(r => r.id === id));

  const scaleHrs = (hrs) => pace === 'accelerated' ? Math.max(1, Math.ceil(hrs * 0.7)) : hrs;

  const blueprints = {
    frontend: [
      {
        title: 'Stage 1: Programming & Web Foundations',
        objectives: ['Structure semantic HTML5 documents', 'Build responsive layouts with Flexbox and CSS Grid'],
        modules: [
          { key: 'fe-1', title: 'HTML5 & CSS3 Responsive Design', type: 'course', hrs: 20, diff: 'Beginner', prereqs: [], skills: ['HTML5', 'CSS3', 'Flexbox', 'CSS Grid'], resIds: findRes(['res-fcc-rwd', 'res-mdn-web']), tasks: ['Build a semantic multi-section landing page', 'Implement responsive Grid & Flexbox cards'] },
          { key: 'fe-2', title: 'Portfolio Layout Project', type: 'project', hrs: 10, diff: 'Beginner', prereqs: ['fe-1'], skills: ['Responsive Design', 'CSS3'], resIds: findRes(['res-mdn-web']), tasks: ['Create a mobile-first portfolio repository', 'Deploy to Vercel or GitHub Pages'] },
          { key: 'fe-3', title: 'Web Foundations Assessment', type: 'assessment', hrs: 2, diff: 'Beginner', prereqs: ['fe-2'], skills: ['HTML5', 'CSS3'], resIds: [], tasks: ['Pass the stage quiz with 70%+ score'] }
        ]
      },
      {
        title: 'Stage 2: JavaScript & DOM Engineering',
        objectives: ['Master ES6+ syntax, closures, and async/await', 'Manipulate DOM state and fetch external APIs'],
        modules: [
          { key: 'fe-4', title: 'JavaScript Algorithms & ES6+', type: 'course', hrs: 30, diff: 'Beginner', prereqs: ['fe-3'], skills: ['JavaScript', 'ES6', 'Algorithms'], resIds: findRes(['res-fcc-js', 'res-mdn-web']), tasks: ['Solve 10 algorithmic array/object challenges', 'Write async fetch wrappers with error handling'] },
          { key: 'fe-5', title: 'Interactive API Dashboard Project', type: 'project', hrs: 14, diff: 'Intermediate', prereqs: ['fe-4'], skills: ['DOM Manipulation', 'JavaScript'], resIds: findRes(['res-odin-fs']), tasks: ['Build an interactive dashboard consuming a public REST API'] }
        ]
      },
      {
        title: 'Stage 3: Modern React Framework',
        objectives: ['Design reusable component hierarchies', 'Manage local and shared state with Hooks'],
        modules: [
          { key: 'fe-6', title: 'React Components, State & Hooks', type: 'course', hrs: 24, diff: 'Intermediate', prereqs: ['fe-5'], skills: ['React', 'Hooks', 'State Management'], resIds: findRes(['res-react-docs', 'res-odin-fs']), tasks: ['Build custom hooks for data fetching', 'Implement client-side routing'] },
          { key: 'fe-7', title: 'Full Frontend SPA Capstone', type: 'project', hrs: 18, diff: 'Intermediate', prereqs: ['fe-6'], skills: ['React', 'Git'], resIds: findRes(['res-react-docs']), tasks: ['Ship a tested React application with persistent state'] }
        ]
      }
    ],
    backend: [
      {
        title: 'Stage 1: Programming & CS Foundations',
        objectives: ['Understand HTTP, runtime execution, and developer tooling', 'Use Git and shell workflows'],
        modules: [
          { key: 'be-1', title: 'Shell, Git & CS Fundamentals', type: 'course', hrs: 18, diff: 'Beginner', prereqs: [], skills: ['Git', 'Linux', 'Computer Science'], resIds: findRes(['res-mit-missing-semester', 'res-cs50x']), tasks: ['Configure Git branching workflow', 'Write a CLI automation script'] },
          { key: 'be-2', title: 'Node.js Runtime & Async I/O', type: 'course', hrs: 22, diff: 'Intermediate', prereqs: ['be-1'], skills: ['Node.js', 'HTTP'], resIds: findRes(['res-node-docs']), tasks: ['Build a streaming HTTP server in Node.js'] }
        ]
      },
      {
        title: 'Stage 2: REST APIs & Authentication',
        objectives: ['Design RESTful endpoints with validation', 'Implement secure session/password authentication'],
        modules: [
          { key: 'be-3', title: 'Backend APIs & Microservices', type: 'course', hrs: 26, diff: 'Intermediate', prereqs: ['be-2'], skills: ['Node.js', 'Express', 'REST APIs', 'Authentication'], resIds: findRes(['res-fcc-backend', 'res-fcc-infosec']), tasks: ['Implement scrypt/bcrypt password hashing and rate limiting'] },
          { key: 'be-4', title: 'Auth & Task API Project', type: 'project', hrs: 16, diff: 'Intermediate', prereqs: ['be-3'], skills: ['REST APIs', 'Authentication'], resIds: findRes(['res-node-docs']), tasks: ['Build and document a full CRUD + Auth API'] }
        ]
      },
      {
        title: 'Stage 3: Database Engineering & Security',
        objectives: ['Model normalized relational schemas', 'Optimize SQL queries and secure deployment'],
        modules: [
          { key: 'be-5', title: 'SQL & PostgreSQL Design', type: 'course', hrs: 24, diff: 'Intermediate', prereqs: ['be-4'], skills: ['SQL', 'PostgreSQL', 'Database Design'], resIds: findRes(['res-postgres-docs']), tasks: ['Write JOIN, GROUP BY, and indexed queries'] },
          { key: 'be-6', title: 'Production API & Security Capstone', type: 'project', hrs: 16, diff: 'Advanced', prereqs: ['be-5'], skills: ['PostgreSQL', 'Security'], resIds: findRes(['res-mdn-security']), tasks: ['Deploy API with health checks and automated tests'] }
        ]
      }
    ],
    datascience: [
      {
        title: 'Stage 1: Python & Data Manipulation',
        objectives: ['Write clean Python scripts', 'Clean and transform tabular data with Pandas'],
        modules: [
          { key: 'ds-1', title: 'Python 3 Core & Kaggle Pandas', type: 'course', hrs: 22, diff: 'Beginner', prereqs: [], skills: ['Python', 'Pandas', 'Data Cleaning'], resIds: findRes(['res-python-docs', 'res-kaggle-python']), tasks: ['Clean a real-world CSV dataset with missing values'] },
          { key: 'ds-2', title: 'Exploratory Data Analysis Project', type: 'project', hrs: 12, diff: 'Beginner', prereqs: ['ds-1'], skills: ['EDA', 'Pandas'], resIds: findRes(['res-kaggle-python']), tasks: ['Publish an annotated EDA notebook'] }
        ]
      },
      {
        title: 'Stage 2: SQL Analytics & Applied ML',
        objectives: ['Query relational databases for analytics', 'Build and evaluate baseline ML models'],
        modules: [
          { key: 'ds-3', title: 'SQL & Relational Analytics', type: 'course', hrs: 20, diff: 'Intermediate', prereqs: ['ds-2'], skills: ['SQL', 'PostgreSQL'], resIds: findRes(['res-postgres-docs']), tasks: ['Write window functions and cohort queries'] },
          { key: 'ds-4', title: 'Applied Machine Learning Crash Course', type: 'course', hrs: 18, diff: 'Intermediate', prereqs: ['ds-3'], skills: ['Machine Learning', 'Classification'], resIds: findRes(['res-google-mlcc']), tasks: ['Train and evaluate a regression/classification pipeline'] }
        ]
      }
    ],
    aiml: [
      {
        title: 'Stage 1: Python & CS Foundations',
        objectives: ['Master Python data structures and algorithmic thinking'],
        modules: [
          { key: 'ai-1', title: 'Python 3 & Algorithms Foundation', type: 'course', hrs: 24, diff: 'Beginner', prereqs: [], skills: ['Python', 'Algorithms'], resIds: findRes(['res-python-docs', 'res-mit-algo']), tasks: ['Implement search and graph traversal in Python'] }
        ]
      },
      {
        title: 'Stage 2: Machine Learning & AI Systems',
        objectives: ['Train supervised models and understand neural networks & NLP'],
        modules: [
          { key: 'ai-2', title: 'Google ML Crash Course', type: 'course', hrs: 18, diff: 'Intermediate', prereqs: ['ai-1'], skills: ['Machine Learning', 'Gradient Descent'], resIds: findRes(['res-google-mlcc']), tasks: ['Evaluate precision/recall and regularization'] },
          { key: 'ai-3', title: 'CS50AI: Neural Networks & NLP', type: 'course', hrs: 40, diff: 'Intermediate', prereqs: ['ai-2'], skills: ['Artificial Intelligence', 'Neural Networks', 'NLP'], resIds: findRes(['res-cs50-ai']), tasks: ['Build an AI search or classification project'] },
          { key: 'ai-4', title: 'Applied AI Capstone Project', type: 'project', hrs: 20, diff: 'Advanced', prereqs: ['ai-3'], skills: ['Artificial Intelligence', 'Python'], resIds: findRes(['res-cs50-ai']), tasks: ['Ship an end-to-end AI application with evaluation metrics'] }
        ]
      }
    ]
  };

  const selected = blueprints[domain] || blueprints.frontend;
  return selected.map((stage, sIdx) => ({
    ...stage,
    orderIndex: sIdx,
    modules: stage.modules.map((m, mIdx) => ({
      ...m,
      orderIndex: mIdx,
      estimatedDuration: `${scaleHrs(m.hrs)} hrs`,
      initialStatus: (level === 'Advanced' && sIdx === 0 && m.type !== 'assessment') ? 'skipped' : (m.prereqs.length === 0 ? 'unlocked' : 'locked')
    }))
  }));
}

function hydrateRoadmapForUser(db, userId) {
  const pathRow = db.prepare('SELECT * FROM learning_paths WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 1').get(userId);
  if (!pathRow) return null;

  const stages = db.prepare('SELECT * FROM roadmap_stages WHERE path_id = ? ORDER BY order_index ASC').all(pathRow.id);
  const allResources = db.prepare("SELECT id, title, provider, url FROM learning_resources WHERE status = 'active'").all();
  const progressRows = db.prepare('SELECT * FROM user_progress WHERE user_id = ?').all(userId);
  const progressMap = new Map(progressRows.map(p => [p.module_id, p]));

  let totalModules = 0;
  let completedOrSkipped = 0;

  const phases = stages.map(stage => {
    const modules = db.prepare('SELECT * FROM learning_modules WHERE stage_id = ? ORDER BY order_index ASC').all(stage.id);
    let stageDone = 0;

    const nodes = modules.map(m => {
      totalModules += 1;
      const prog = progressMap.get(m.id);
      const status = prog?.status || 'locked';
      if (status === 'completed' || status === 'skipped') {
        completedOrSkipped += 1;
        stageDone += 1;
      }

      const resIds = JSON.parse(m.resource_ids_json || '[]');
      const resources = resIds
        .map(id => allResources.find(r => r.id === id))
        .filter(Boolean)
        .map(r => ({ id: r.id, title: `${r.provider}: ${r.title}`, url: r.url }));

      return {
        id: m.id,
        name: m.title,
        type: m.module_type,
        duration: m.estimated_duration,
        difficulty: m.difficulty,
        cost: 'Free',
        description: m.description,
        skills: JSON.parse(m.skills_json || '[]'),
        prerequisites: JSON.parse(m.prerequisites_json || '[]'),
        resources,
        practicalTasks: JSON.parse(m.practical_tasks_json || '[]'),
        status,
        notes: prog?.notes || '',
        bookmarked: Boolean(prog?.bookmarked),
        overrideReason: prog?.override_reason || null
      };
    });

    return {
      id: stage.id,
      name: stage.title,
      objectives: JSON.parse(stage.objectives_json || '[]'),
      progressPercent: modules.length > 0 ? Math.round((stageDone / modules.length) * 100) : 0,
      nodes
    };
  });

  const allSkills = [...new Set(phases.flatMap(p => p.nodes.flatMap(n => n.skills || [])))];

  return {
    id: pathRow.id,
    name: pathRow.title,
    careerGoal: pathRow.career_goal,
    description: pathRow.description,
    estimatedHours: pathRow.estimated_hours,
    pace: pathRow.pace,
    overallProgressPercent: totalModules > 0 ? Math.round((completedOrSkipped / totalModules) * 100) : 0,
    skills: allSkills,
    phases
  };
}

function recalculateLocks(db, userId, pathId) {
  const stages = db.prepare('SELECT id FROM roadmap_stages WHERE path_id = ?').all(pathId);
  const stageIds = stages.map(s => s.id);
  if (stageIds.length === 0) return;

  const modules = stageIds.flatMap(sid =>
    db.prepare('SELECT id, prerequisites_json FROM learning_modules WHERE stage_id = ?').all(sid)
  );
  const progRows = db.prepare('SELECT module_id, status FROM user_progress WHERE user_id = ?').all(userId);
  const statusMap = new Map(progRows.map(p => [p.module_id, p.status]));

  let changed = true;
  while (changed) {
    changed = false;
    for (const m of modules) {
      const prereqs = JSON.parse(m.prerequisites_json || '[]');
      const current = statusMap.get(m.id) || 'locked';
      const met = prereqs.length === 0 || prereqs.every(pid => {
        const ps = statusMap.get(pid);
        return ps === 'completed' || ps === 'skipped';
      });

      if (met && current === 'locked') {
        statusMap.set(m.id, 'unlocked');
        db.prepare("UPDATE user_progress SET status = 'unlocked', updated_at = datetime('now') WHERE user_id = ? AND module_id = ?").run(userId, m.id);
        changed = true;
      } else if (!met && current !== 'locked') {
        statusMap.set(m.id, 'locked');
        db.prepare("UPDATE user_progress SET status = 'locked', updated_at = datetime('now') WHERE user_id = ? AND module_id = ?").run(userId, m.id);
        changed = true;
      }
    }
  }
}

export async function handleRoadmapRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/roadmap') {
    const user = requireAuth(req, res);
    if (!user) return true;
    const roadmap = hydrateRoadmapForUser(db, user.id);
    return sendJson(res, 200, { roadmap });
  }

  if (req.method === 'POST' && pathname === '/api/roadmap/generate') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const profile = db.prepare('SELECT * FROM learner_profiles WHERE user_id = ?').get(user.id);
    const domain = (body.domain || profile?.learning_domain || 'frontend').toLowerCase();
    const level = body.level || profile?.experience_level || 'Beginner';
    const pace = body.pace || profile?.pace || 'standard';
    const careerGoal = body.careerGoal || profile?.target_career || `${domain.toUpperCase()} Specialist`;

    // Deactivate prior paths
    db.prepare('UPDATE learning_paths SET is_active = 0 WHERE user_id = ?').run(user.id);

    const pathId = generateId();
    const stages = buildStructuredStages(domain, level, pace, db);
    const totalHours = stages.reduce((sum, s) => sum + s.modules.reduce((mSum, m) => mSum + parseInt(m.estimatedDuration, 10), 0), 0);

    db.prepare(`
      INSERT INTO learning_paths (id, user_id, title, career_goal, description, estimated_hours, pace, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      pathId,
      user.id,
      `${careerGoal} Path`,
      careerGoal,
      `Sequential, prerequisite-enforced curriculum tailored for ${level} level (${pace} pace) with verified open-source resources.`,
      totalHours,
      pace
    );

    const keyToModuleId = new Map();
    const insertStage = db.prepare('INSERT INTO roadmap_stages (id, path_id, order_index, title, objectives_json, estimated_hours) VALUES (?, ?, ?, ?, ?, ?)');
    const insertMod = db.prepare('INSERT INTO learning_modules (id, stage_id, order_index, title, module_type, description, estimated_duration, difficulty, prerequisites_json, skills_json, resource_ids_json, practical_tasks_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const insertProg = db.prepare('INSERT INTO user_progress (id, user_id, module_id, status) VALUES (?, ?, ?, ?)');

    // First pass: assign module IDs
    for (const s of stages) {
      for (const m of s.modules) {
        keyToModuleId.set(m.key, generateId());
      }
    }

    for (const s of stages) {
      const stageId = generateId();
      const stageHours = s.modules.reduce((acc, m) => acc + parseInt(m.estimatedDuration, 10), 0);
      insertStage.run(stageId, pathId, s.orderIndex, s.title, JSON.stringify(s.objectives), stageHours);

      for (const m of s.modules) {
        const modId = keyToModuleId.get(m.key);
        const mappedPrereqs = m.prereqs.map(k => keyToModuleId.get(k)).filter(Boolean);
        insertMod.run(
          modId,
          stageId,
          m.orderIndex,
          m.title,
          m.type,
          `Master ${m.skills.join(', ')} through verified materials and hands-on practice.`,
          m.estimatedDuration,
          m.diff,
          JSON.stringify(mappedPrereqs),
          JSON.stringify(m.skills),
          JSON.stringify(m.resIds),
          JSON.stringify(m.tasks)
        );
        insertProg.run(generateId(), user.id, modId, m.initialStatus);
      }
    }

    recalculateLocks(db, user.id, pathId);
    const roadmap = hydrateRoadmapForUser(db, user.id);
    return sendJson(res, 201, { roadmap });
  }

  const statusMatch = pathname.match(/^\/api\/roadmap\/module\/([^/]+)\/status$/);
  if (req.method === 'PATCH' && statusMatch) {
    const user = requireAuth(req, res);
    if (!user) return true;

    const moduleId = statusMatch[1];
    const body = await readJsonBody(req);
    const nextStatus = body.status;
    const overrideReason = (body.overrideReason || '').trim();

    if (!['completed', 'unlocked', 'skipped'].includes(nextStatus)) {
      return sendError(res, 400, 'Invalid module status.');
    }

    const row = db.prepare(`
      SELECT up.status, rs.path_id
      FROM user_progress up
      JOIN learning_modules lm ON lm.id = up.module_id
      JOIN roadmap_stages rs ON rs.id = lm.stage_id
      WHERE up.user_id = ? AND up.module_id = ?
    `).get(user.id, moduleId);

    if (!row) {
      return sendError(res, 404, 'Module not found for user.');
    }
    if (row.status === 'locked') {
      return sendError(res, 409, 'Module prerequisites are not yet completed.');
    }
    if (nextStatus === 'skipped' && !overrideReason) {
      return sendError(res, 400, 'A documented prerequisite override reason is required to skip a module.');
    }

    const completedAt = nextStatus === 'completed' ? new Date().toISOString() : null;
    db.prepare(`
      UPDATE user_progress
      SET status = ?, override_reason = COALESCE(?, override_reason), completed_at = ?, updated_at = datetime('now')
      WHERE user_id = ? AND module_id = ?
    `).run(nextStatus, overrideReason || null, completedAt, user.id, moduleId);

    if (nextStatus === 'completed') {
      db.prepare(`
        INSERT INTO learning_activity (id, user_id, activity_type, entity_id, study_minutes)
        VALUES (?, ?, 'module_completed', ?, 45)
      `).run(generateId(), user.id, moduleId);
    }

    recalculateLocks(db, user.id, row.path_id);
    const roadmap = hydrateRoadmapForUser(db, user.id);
    return sendJson(res, 200, { roadmap });
  }

  if (req.method === 'PATCH' && pathname === '/api/roadmap/pace') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const pace = body.pace === 'accelerated' ? 'accelerated' : 'standard';

    db.prepare("UPDATE learner_profiles SET pace = ?, updated_at = datetime('now') WHERE user_id = ?").run(pace, user.id);
    db.prepare('UPDATE learning_paths SET pace = ? WHERE user_id = ? AND is_active = 1').run(pace, user.id);

    const roadmap = hydrateRoadmapForUser(db, user.id);
    return sendJson(res, 200, { roadmap });
  }

  return false;
}
