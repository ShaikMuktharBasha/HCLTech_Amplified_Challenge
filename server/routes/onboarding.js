import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId, signSessionToken, buildSessionCookie } from '../utils/crypto.js';
import { readJsonBody, sendJson, sendError } from '../utils/http.js';

const DIAGNOSTIC_BANK = {
  frontend: [
    {
      id: 'fe-q1',
      topic: 'HTML5 & Semantics',
      question: 'Which HTML element is most appropriate for the primary navigation links of a page?',
      options: ['<div class="nav">', '<nav>', '<section>', '<aside>'],
      correctIndex: 1
    },
    {
      id: 'fe-q2',
      topic: 'CSS Layouts',
      question: 'In CSS Flexbox, which property aligns flex items along the cross axis?',
      options: ['justify-content', 'align-items', 'flex-direction', 'order'],
      correctIndex: 1
    },
    {
      id: 'fe-q3',
      topic: 'JavaScript Async',
      question: 'What does an async function always return in JavaScript?',
      options: ['A synchronous value', 'A Promise', 'An Observable', 'Undefined'],
      correctIndex: 1
    },
    {
      id: 'fe-q4',
      topic: 'React',
      question: 'Which React Hook is used to perform side effects such as data fetching after render?',
      options: ['useState', 'useMemo', 'useEffect', 'useRef'],
      correctIndex: 2
    },
    {
      id: 'fe-q5',
      topic: 'DOM & Web APIs',
      question: 'Which method prevents the default browser action (like form submission) inside an event handler?',
      options: ['event.stopPropagation()', 'event.preventDefault()', 'event.cancelBubble()', 'event.halt()'],
      correctIndex: 1
    }
  ],
  backend: [
    {
      id: 'be-q1',
      topic: 'HTTP & REST',
      question: 'Which HTTP status code indicates that a new resource was successfully created?',
      options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
      correctIndex: 1
    },
    {
      id: 'be-q2',
      topic: 'Databases & SQL',
      question: 'Which SQL clause is used to filter grouped rows after an aggregate function?',
      options: ['WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'],
      correctIndex: 2
    },
    {
      id: 'be-q3',
      topic: 'Security',
      question: 'Why should passwords be hashed with a slow KDF (like scrypt, bcrypt, or Argon2) instead of plain SHA-256?',
      options: [
        'SHA-256 cannot hash strings',
        'Slow KDFs with salts resist brute-force and rainbow table attacks',
        'KDFs allow passwords to be decrypted later',
        'SHA-256 only works on the client'
      ],
      correctIndex: 1
    },
    {
      id: 'be-q4',
      topic: 'Node.js',
      question: 'How does Node.js handle concurrent I/O operations on a single main thread?',
      options: [
        'Spawning a new OS thread per HTTP request',
        'Non-blocking event loop with asynchronous callbacks/Promises',
        'Blocking until each database query finishes',
        'Running PHP workers'
      ],
      correctIndex: 1
    },
    {
      id: 'be-q5',
      topic: 'Containers',
      question: 'What is the purpose of a Dockerfile?',
      options: [
        'To monitor production CPU usage',
        'To define reproducible instructions for building a container image',
        'To store database migrations',
        'To replace Git'
      ],
      correctIndex: 1
    }
  ],
  datascience: [
    {
      id: 'ds-q1',
      topic: 'Python & Pandas',
      question: 'Which Pandas method is commonly used to inspect summary statistics (mean, std, quartiles) of numeric columns?',
      options: ['df.summary()', 'df.describe()', 'df.stats()', 'df.inspect()'],
      correctIndex: 1
    },
    {
      id: 'ds-q2',
      topic: 'SQL Analytics',
      question: 'Which SQL JOIN returns all rows from the left table and matched rows from the right table?',
      options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'],
      correctIndex: 1
    },
    {
      id: 'ds-q3',
      topic: 'Statistics',
      question: 'Which metric is less sensitive to extreme outliers in a skewed dataset?',
      options: ['Mean', 'Median', 'Range', 'Variance'],
      correctIndex: 1
    },
    {
      id: 'ds-q4',
      topic: 'Data Cleaning',
      question: 'Why is handling missing values important before fitting a linear model?',
      options: [
        'Missing values speed up training',
        'Many estimators fail or produce biased estimates on NaN inputs',
        'SQL requires NaN values',
        'It increases dataset size'
      ],
      correctIndex: 1
    },
    {
      id: 'ds-q5',
      topic: 'Visualization',
      question: 'Which chart type is best suited for showing the distribution of a single continuous variable?',
      options: ['Pie chart', 'Histogram', 'Stacked bar chart', 'Radar chart'],
      correctIndex: 1
    }
  ],
  aiml: [
    {
      id: 'ai-q1',
      topic: 'Machine Learning',
      question: 'What is overfitting in supervised machine learning?',
      options: [
        'The model performs poorly on both training and test data',
        'The model memorizes training noise and generalizes poorly to unseen data',
        'The training dataset is too large',
        'The learning rate is zero'
      ],
      correctIndex: 1
    },
    {
      id: 'ai-q2',
      topic: 'Evaluation',
      question: 'Why do we split data into training, validation, and test sets?',
      options: [
        'To double the dataset size',
        'To tune hyperparameters without leaking test set performance',
        'To avoid using Python',
        'To remove all features'
      ],
      correctIndex: 1
    },
    {
      id: 'ai-q3',
      topic: 'Deep Learning',
      question: 'What role does an activation function (such as ReLU) play in a neural network?',
      options: [
        'It normalizes filenames',
        'It introduces non-linearity so the network can learn complex patterns',
        'It replaces backpropagation',
        'It stores weights on disk'
      ],
      correctIndex: 1
    },
    {
      id: 'ai-q4',
      topic: 'PyTorch & Optimization',
      question: 'What algorithm updates neural network weights using the gradient of the loss function?',
      options: ['K-Means Clustering', 'Gradient Descent / Adam', 'Breadth-First Search', 'Principal Component Analysis'],
      correctIndex: 1
    },
    {
      id: 'ai-q5',
      topic: 'NLP & LLMs',
      question: 'What is Retrieval-Augmented Generation (RAG)?',
      options: [
        'Training a model from scratch on random text',
        'Grounding LLM responses with relevant external documents retrieved at query time',
        'Compressing images into JPEGs',
        'Removing attention heads'
      ],
      correctIndex: 1
    }
  ]
};

function resolveBankKey(career = '') {
  const c = career.toLowerCase();
  if (c.includes('data')) return 'datascience';
  if (c.includes('ai') || c.includes('ml') || c.includes('machine')) return 'aiml';
  if (c.includes('back') || c.includes('cloud') || c.includes('devops')) return 'backend';
  return 'frontend';
}

export async function handleOnboardingRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/onboarding') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const profile = db.prepare('SELECT * FROM learner_profiles WHERE user_id = ?').get(user.id);
    return sendJson(res, 200, {
      onboardingStep: profile?.onboarding_step || 1,
      onboardingCompleted: Boolean(profile?.onboarding_completed),
      draft: JSON.parse(profile?.onboarding_draft_json || '{}')
    });
  }

  if (req.method === 'PUT' && pathname === '/api/onboarding/step') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const step = Math.min(5, Math.max(1, parseInt(body.step, 10) || 1));
    const draft = body.draft && typeof body.draft === 'object' ? body.draft : {};

    const existingRow = db.prepare('SELECT onboarding_draft_json FROM learner_profiles WHERE user_id = ?').get(user.id);
    const mergedDraft = {
      ...JSON.parse(existingRow?.onboarding_draft_json || '{}'),
      ...draft
    };

    db.prepare(`
      UPDATE learner_profiles
      SET
        onboarding_step = ?,
        onboarding_draft_json = ?,
        target_career = COALESCE(?, target_career),
        learning_domain = COALESCE(?, learning_domain),
        experience_level = COALESCE(?, experience_level),
        weekly_hours = COALESCE(?, weekly_hours),
        learning_style = COALESCE(?, learning_style),
        pace = COALESCE(?, pace),
        preferred_language = COALESCE(?, preferred_language),
        course_vs_project = COALESCE(?, course_vs_project),
        target_timeframe = COALESCE(?, target_timeframe),
        updated_at = datetime('now')
      WHERE user_id = ?
    `).run(
      step,
      JSON.stringify(mergedDraft),
      mergedDraft.targetCareer || null,
      mergedDraft.learningDomain || null,
      mergedDraft.experienceLevel || null,
      mergedDraft.weeklyHours || null,
      mergedDraft.learningStyle || null,
      mergedDraft.pace || null,
      mergedDraft.preferredLanguage || null,
      mergedDraft.courseVsProject || null,
      mergedDraft.targetTimeframe || null,
      user.id
    );

    return sendJson(res, 200, { ok: true, onboardingStep: step, draft: mergedDraft });
  }

  if (req.method === 'POST' && pathname === '/api/onboarding/assessment/questions') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const bankKey = resolveBankKey(body.targetCareer || body.learningDomain || '');
    const questions = (DIAGNOSTIC_BANK[bankKey] || DIAGNOSTIC_BANK.frontend).map(q => ({
      id: q.id,
      topic: q.topic,
      question: q.question,
      options: q.options
    }));

    return sendJson(res, 200, { bankKey, questions });
  }

  if (req.method === 'POST' && pathname === '/api/onboarding/complete') {
    const user = requireAuth(req, res);
    if (!user) return true;

    const body = await readJsonBody(req);
    const draft = body.draft || {};
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const bankKey = resolveBankKey(draft.targetCareer || draft.learningDomain || '');
    const bank = DIAGNOSTIC_BANK[bankKey] || DIAGNOSTIC_BANK.frontend;

    let correctCount = 0;
    const strengths = [];
    const weaknesses = [];
    const scoredAnswers = [];

    for (const q of bank) {
      const submitted = answers.find(a => a.questionId === q.id);
      const selectedOption = submitted ? Number(submitted.selectedOption) : -1;
      const isCorrect = selectedOption === q.correctIndex;
      if (isCorrect) {
        correctCount += 1;
        strengths.push(q.topic);
      } else {
        weaknesses.push(q.topic);
      }
      scoredAnswers.push({
        questionId: q.id,
        selectedOption,
        isCorrect: isCorrect ? 1 : 0,
        topic: q.topic
      });
    }

    const ratio = bank.length > 0 ? correctCount / bank.length : 0;
    let determinedLevel = 'Beginner';
    if (ratio >= 0.8) determinedLevel = 'Advanced';
    else if (ratio >= 0.4) determinedLevel = 'Intermediate';

    const assessmentId = generateId();
    db.prepare(`
      INSERT INTO skill_assessments (id, user_id, career_track, score, total_questions, determined_level, strengths_json, weaknesses_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      assessmentId,
      user.id,
      bankKey,
      correctCount,
      bank.length,
      determinedLevel,
      JSON.stringify(strengths),
      JSON.stringify(weaknesses)
    );

    const insertAns = db.prepare(`
      INSERT INTO assessment_answers (id, assessment_id, question_id, selected_option, is_correct, topic)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const ans of scoredAnswers) {
      insertAns.run(generateId(), assessmentId, ans.questionId, ans.selectedOption, ans.isCorrect, ans.topic);
    }

    // Record self-assessed skills vs assessment-verified topics
    const upsertSkill = db.prepare(`
      INSERT INTO user_skills (id, user_id, skill_name, self_assessed_level, verified_level, source, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id, skill_name) DO UPDATE SET
        self_assessed_level = excluded.self_assessed_level,
        verified_level = excluded.verified_level,
        source = excluded.source,
        updated_at = datetime('now')
    `);

    const selfSkills = Array.isArray(draft.existingSkills) ? draft.existingSkills : [];
    for (const skill of selfSkills) {
      upsertSkill.run(generateId(), user.id, skill, draft.selfProficiency || 'Familiar', 'Unverified', 'self_assessment');
    }
    for (const topic of strengths) {
      upsertSkill.run(generateId(), user.id, topic, 'Familiar', 'Verified', 'diagnostic_assessment');
    }
    for (const topic of weaknesses) {
      upsertSkill.run(generateId(), user.id, topic, 'None', 'Needs Study', 'diagnostic_assessment');
    }

    // Persist complete profile
    db.prepare(`
      UPDATE learner_profiles
      SET
        target_career = ?,
        learning_domain = ?,
        interests_json = ?,
        desired_outcome = ?,
        experience_level = ?,
        existing_skills_json = ?,
        programming_languages_json = ?,
        tools_json = ?,
        previous_projects = ?,
        weekly_hours = ?,
        learning_style = ?,
        pace = ?,
        preferred_language = ?,
        course_vs_project = ?,
        target_timeframe = ?,
        short_term_goals = ?,
        long_term_goals = ?,
        specialization = ?,
        onboarding_step = 5,
        onboarding_completed = 1,
        onboarding_draft_json = ?,
        updated_at = datetime('now')
      WHERE user_id = ?
    `).run(
      draft.targetCareer || 'Full Stack Developer',
      draft.learningDomain || bankKey,
      JSON.stringify(draft.interests || []),
      draft.desiredOutcome || '',
      determinedLevel,
      JSON.stringify(selfSkills),
      JSON.stringify(draft.programmingLanguages || []),
      JSON.stringify(draft.tools || []),
      draft.previousProjects || '',
      draft.weeklyHours || '5-10',
      draft.learningStyle || 'practical',
      draft.pace || 'standard',
      draft.preferredLanguage || 'English',
      draft.courseVsProject || 'balanced',
      draft.targetTimeframe || '6 months',
      draft.shortTermGoals || '',
      draft.longTermGoals || '',
      draft.specialization || '',
      JSON.stringify(draft),
      user.id
    );

    const signedToken = signSessionToken({
      uid: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl || null,
      role: user.role || 'learner',
      onboardingCompleted: true,
      learningDomain: draft.learningDomain || bankKey,
      targetCareer: draft.targetCareer || 'Full Stack Developer',
      experienceLevel: determinedLevel,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    });

    return sendJson(res, 200, {
      ok: true,
      assessment: {
        id: assessmentId,
        score: correctCount,
        totalQuestions: bank.length,
        determinedLevel,
        strengths,
        weaknesses
      }
    }, {
      'Set-Cookie': buildSessionCookie(signedToken)
    });
  }

  return false;
}
