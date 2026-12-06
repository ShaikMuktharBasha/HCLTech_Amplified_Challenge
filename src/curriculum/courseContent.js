/* ==========================================
   AETHERPATH IN-APP COURSE CURRICULUM ENGINE
   Provides structured, interactive chapters,
   code examples, and live sandboxes so students
   can learn directly inside the website.
   ========================================== */

const COURSE_LIBRARY = [
  {
    match: ['html', 'css', 'responsive', 'portfolio', 'web foundations'],
    badge: 'Interactive Web Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'Semantic HTML5 & Document Structure',
        duration: '15 min read + lab',
        summary: 'Learn how semantic tags give meaning, accessibility, and SEO structure to every web page.',
        concepts: [
          {
            heading: 'Why Semantic Elements Matter',
            body: 'Instead of wrapping everything in generic <div> tags, HTML5 provides meaningful landmarks like <header>, <nav>, <main>, <article>, <section>, and <footer>. Screen readers, search engines, and browsers rely on these landmarks to understand your page hierarchy.',
            bullets: [
              'Use <main> once per page for the primary content.',
              'Use <nav> for major navigation blocks and <header>/<footer> for page or section framing.',
              'Keep heading levels sequential (<h1> -> <h2> -> <h3>) without skipping levels.'
            ]
          }
        ],
        playground: {
          mode: 'html',
          title: 'Live HTML5 Landmark Lab',
          prompt: 'Edit the semantic HTML below and click Run Live Preview. Try adding an <article> inside <main> or changing the accent styles.',
          starterCode: `<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 16px; background: #f1ede4; color: #1c1917; }
  header { background: #0f766e; color: #f5f2eb; padding: 14px 18px; border-radius: 10px; }
  main { margin-top: 14px; display: grid; gap: 12px; }
  article { background: #e8e3d9; padding: 14px; border-radius: 8px; border: 1px solid #c5bdb0; }
</style>
<header>
  <h1>My Learning Portfolio</h1>
  <p>Built with semantic HTML5</p>
</header>
<main>
  <article>
    <h2>About Me</h2>
    <p>I am learning full-stack web engineering step by step.</p>
  </article>
</main>`
        },
        miniCheck: {
          question: 'Which HTML5 element should wrap the unique primary content of a page?',
          options: ['<div class="main">', '<main>', '<section>', '<aside>'],
          correctIndex: 1,
          explanation: '<main> is the semantic landmark for the dominant, unique content of the document.'
        }
      },
      {
        id: 'ch-2',
        title: 'Modern Layouts: Flexbox & CSS Grid',
        duration: '20 min read + lab',
        summary: 'Master 1D alignment with Flexbox and 2D responsive grids without media-query boilerplate.',
        concepts: [
          {
            heading: 'Flexbox vs. CSS Grid',
            body: 'Use Flexbox when laying out items along a single axis (a navbar, button group, or card header). Use CSS Grid when controlling both rows and columns simultaneously (dashboards, card galleries, full-page shells).',
            bullets: [
              'display: flex; justify-content: space-between; align-items: center; aligns navbars cleanly.',
              'grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); creates responsive cards automatically.',
              'Always prefer gap over manual margins between sibling items.'
            ]
          }
        ],
        playground: {
          mode: 'html',
          title: 'Live CSS Grid & Flexbox Lab',
          prompt: 'Experiment with grid-template-columns and gap below, then run the preview.',
          starterCode: `<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 16px; background: #f1ede4; color: #1c1917; }
  .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  .pill { background: #0f766e; color: #f5f2eb; padding: 4px 10px; border-radius: 999px; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
  .card { background: #e8e3d9; border: 1px solid #c5bdb0; border-radius: 10px; padding: 14px; font-weight: 600; }
</style>
<div class="toolbar">
  <strong>Course Modules</strong>
  <span class="pill">CSS Grid</span>
</div>
<div class="grid">
  <div class="card">1. HTML5</div>
  <div class="card">2. Flexbox</div>
  <div class="card">3. CSS Grid</div>
  <div class="card">4. Responsive</div>
</div>`
        },
        miniCheck: {
          question: 'Which CSS Grid rule creates responsive columns that wrap automatically when space shrinks?',
          options: [
            'grid-template-columns: 100px 100px;',
            'grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));',
            'display: inline-block;',
            'float: left;'
          ],
          correctIndex: 1,
          explanation: 'repeat(auto-fit, minmax(..., 1fr)) lets the browser fit as many columns as space allows.'
        }
      },
      {
        id: 'ch-3',
        title: 'Responsive Typography, Tokens & Accessibility',
        duration: '15 min read + lab',
        summary: 'Use CSS Custom Properties (variables), rem units, and contrast-safe design tokens.',
        concepts: [
          {
            heading: 'Design Tokens with CSS Variables',
            body: 'Storing colors, spacing, and radii in :root custom properties (--bg, --accent, --text) lets you theme an entire application consistently and support dark/light modes with zero duplication.',
            bullets: [
              'Use rem for font sizes so user browser zoom preferences are respected.',
              'Ensure interactive elements have visible :focus-visible outlines for keyboard users.',
              'Maintain at least 4.5:1 contrast between text and background.'
            ]
          }
        ],
        playground: {
          mode: 'html',
          title: 'Design Tokens & Accessible Button Lab',
          prompt: 'Try changing --accent or --radius in :root to see the whole card update.',
          starterCode: `<style>
  :root { --bg: #e8e3d9; --surface: #f1ede4; --accent: #0f766e; --text: #1c1917; --radius: 12px; }
  body { font-family: system-ui, sans-serif; padding: 16px; background: var(--bg); color: var(--text); }
  .panel { background: var(--surface); border: 1px solid #c5bdb0; border-radius: var(--radius); padding: 18px; }
  button { background: var(--accent); color: #f5f2eb; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  button:focus-visible { outline: 3px solid #14b8a6; outline-offset: 2px; }
</style>
<div class="panel">
  <h3>Token-Driven UI</h3>
  <p>Change <code>--accent</code> in <code>:root</code> to re-theme this component instantly.</p>
  <button onclick="this.textContent='Clicked!'">Test Focus & Click</button>
</div>`
        },
        miniCheck: {
          question: 'Why are CSS Custom Properties (--var) preferred over hardcoded hex values?',
          options: [
            'They make JavaScript run faster',
            'They enable consistent theming and single-point updates across components',
            'They replace the need for HTML',
            'They automatically compress images'
          ],
          correctIndex: 1,
          explanation: 'CSS variables centralize colors, spacing, and typography for effortless theming.'
        }
      }
    ]
  },
  {
    match: ['javascript', 'es6', 'dom', 'algorithm'],
    badge: 'Interactive JS Console',
    chapters: [
      {
        id: 'ch-1',
        title: 'ES6+ Variables, Arrow Functions & Destructuring',
        duration: '15 min read + lab',
        summary: 'Write clean modern JavaScript using const/let, template literals, and object destructuring.',
        concepts: [
          {
            heading: 'Modern JavaScript Fundamentals',
            body: 'Prefer const by default and let only when a binding must be reassigned. Avoid var because of function-scoping quirks. Destructuring lets you extract properties from objects and arrays concisely.',
            bullets: [
              'const { name, role } = user; extracts fields cleanly.',
              'Use map, filter, and reduce instead of mutating arrays in place.',
              'Arrow functions preserve lexical this from their surrounding scope.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Live JavaScript Sandbox',
          prompt: 'Modify the array transformations below and click Run Code to inspect the console output.',
          starterCode: `const modules = [
  { title: 'HTML5', hours: 10, done: true },
  { title: 'JavaScript', hours: 20, done: true },
  { title: 'React', hours: 24, done: false }
];

const remaining = modules
  .filter(m => !m.done)
  .map(({ title, hours }) => \`\${title} (\${hours}h left)\`);

const totalHours = modules.reduce((sum, m) => sum + m.hours, 0);

console.log('Remaining:', remaining);
console.log('Total curriculum hours:', totalHours);`
        },
        miniCheck: {
          question: 'Which array method returns a new array containing only elements that pass a condition?',
          options: ['.forEach()', '.filter()', '.push()', '.reduce()'],
          correctIndex: 1,
          explanation: '.filter() returns a new array with elements where the predicate returns true.'
        }
      },
      {
        id: 'ch-2',
        title: 'Asynchronous JavaScript: Promises & async/await',
        duration: '20 min read + lab',
        summary: 'Handle network requests and async workflows cleanly with async/await and try/catch.',
        concepts: [
          {
            heading: 'Non-Blocking Execution',
            body: 'JavaScript runs on a single main thread with an event loop. Network calls like fetch() return Promises so the UI stays responsive while waiting for data. async/await lets you write asynchronous code that reads top-to-bottom.',
            bullets: [
              'Always wrap await calls in try/catch to handle network or HTTP errors.',
              'Use Promise.all([p1, p2]) when independent requests can run in parallel.',
              'Check response.ok before calling response.json().'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Async & Promise.all Lab',
          prompt: 'Run this simulated async pipeline to see how Promise.all resolves parallel tasks.',
          starterCode: `const fetchTopic = (name, ms) => new Promise(resolve => {
  setTimeout(() => resolve(\`Loaded \${name} in \${ms}ms\`), ms);
});

async function loadCourse() {
  try {
    const results = await Promise.all([
      fetchTopic('DOM Events', 40),
      fetchTopic('Fetch API', 60)
    ]);
    console.log('All ready:', results);
  } catch (err) {
    console.error('Failed:', err.message);
  }
}

loadCourse();`
        },
        miniCheck: {
          question: 'How do you run two independent Promises concurrently and wait for both?',
          options: [
            'Await them one after another on separate lines',
            'Use Promise.all([promiseA, promiseB])',
            'Use JSON.stringify()',
            'Use a synchronous while loop'
          ],
          correctIndex: 1,
          explanation: 'Promise.all executes promises concurrently and resolves when all succeed.'
        }
      },
      {
        id: 'ch-3',
        title: 'DOM Manipulation & Event Delegation',
        duration: '15 min read + lab',
        summary: 'Build interactive UIs efficiently by listening at parent containers and escaping untrusted text.',
        concepts: [
          {
            heading: 'Safe & Fast DOM Updates',
            body: 'Instead of attaching 100 click listeners to 100 list items, attach one listener to the parent container and inspect e.target.closest(selector). Always use textContent or escape HTML before rendering user input to prevent XSS.',
            bullets: [
              'e.target.closest("button") handles clicks on icons inside buttons.',
              'textContent safely renders plain text without parsing HTML tags.',
              'Batch DOM updates or use DocumentFragment for large lists.'
            ]
          }
        ],
        playground: {
          mode: 'html',
          title: 'Interactive DOM Counter & List Lab',
          prompt: 'Try adding items and clicking them in the live preview!',
          starterCode: `<style>
  body { font-family: system-ui, sans-serif; padding: 14px; background: #f1ede4; color: #1c1917; }
  button { background: #0f766e; color: #f5f2eb; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
  li { margin: 6px 0; cursor: pointer; }
  .done { text-decoration: line-through; opacity: 0.6; }
</style>
<div>
  <input id="itemInput" placeholder="Add study task..." style="padding:6px; border-radius:6px; border:1px solid #c5bdb0;">
  <button id="addBtn">Add</button>
</div>
<ul id="taskList">
  <li>Click any task to toggle complete</li>
</ul>
<script>
  const list = document.getElementById('taskList');
  document.getElementById('addBtn').addEventListener('click', () => {
    const input = document.getElementById('itemInput');
    if (!input.value.trim()) return;
    const li = document.createElement('li');
    li.textContent = input.value.trim();
    list.appendChild(li);
    input.value = '';
  });
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) li.classList.toggle('done');
  });
</script>`
        },
        miniCheck: {
          question: 'Why should you use textContent instead of innerHTML for user-supplied strings?',
          options: [
            'textContent is deprecated',
            'textContent prevents Cross-Site Scripting (XSS) by treating input as plain text',
            'innerHTML cannot render strings',
            'textContent automatically saves to a database'
          ],
          correctIndex: 1,
          explanation: 'textContent never parses HTML or executes scripts, protecting against XSS.'
        }
      }
    ]
  },
  {
    match: ['react', 'hooks', 'component', 'spa'],
    badge: 'Interactive Component Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'Component Thinking, Props & Unidirectional Data Flow',
        duration: '15 min read + lab',
        summary: 'Break UIs into small reusable components driven by immutable props.',
        concepts: [
          {
            heading: 'UI as a Function of State: UI = f(state)',
            body: 'In React, parent components pass data down via props and pass callbacks up to handle events. Never mutate props directly; instead, derive values or lift state to the nearest common ancestor.',
            bullets: [
              'Keep components small and focused on one responsibility.',
              'Always provide stable unique key props when rendering lists.',
              'Avoid using array index as key when items can be reordered or deleted.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'State & Reducer Simulation',
          prompt: 'See how immutable state updates work cleanly in JavaScript.',
          starterCode: `function toggleTask(tasks, targetId) {
  return tasks.map(t =>
    t.id === targetId ? { ...t, completed: !t.completed } : t
  );
}

const initial = [
  { id: 't1', title: 'Learn Props', completed: true },
  { id: 't2', title: 'Master useEffect', completed: false }
];

const updated = toggleTask(initial, 't2');
console.log('Original unchanged:', initial[1].completed);
console.log('Updated state:', updated);`
        },
        miniCheck: {
          question: 'Why must React state updates create new objects/arrays instead of mutating existing ones?',
          options: [
            'React compares object references to detect changes and trigger re-renders',
            'JavaScript does not allow mutating arrays',
            'Objects cannot have boolean fields',
            'CSS requires immutable objects'
          ],
          correctIndex: 0,
          explanation: 'React uses shallow reference equality (Object.is) to know when state changed.'
        }
      },
      {
        id: 'ch-2',
        title: 'Hooks: useState, useEffect & Custom Hooks',
        duration: '20 min read + lab',
        summary: 'Synchronize with external systems cleanly and extract reusable logic into custom hooks.',
        concepts: [
          {
            heading: 'Hook Rules & Effect Cleanup',
            body: 'Hooks must always be called at the top level of your component (never inside conditions or loops). When using useEffect for timers, subscriptions, or fetch requests, return a cleanup function to prevent memory leaks.',
            bullets: [
              'Include every reactive value used inside useEffect in its dependency array.',
              'Use functional updates setCount(c => c + 1) when new state depends on previous state.',
              'Extract shared fetch/form logic into custom hooks like useFetch(url).'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Custom State Store Pattern',
          prompt: 'Run this lightweight reactive hook/store simulation to see how subscriptions trigger re-renders.',
          starterCode: `function createCounter(initial = 0) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    increment: () => { value += 1; listeners.forEach(fn => fn(value)); },
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
}

const counter = createCounter(0);
const unsubscribe = counter.subscribe(v => console.log('Rendered count:', v));
counter.increment();
counter.increment();
unsubscribe();
counter.increment(); // no log after cleanup`
        },
        miniCheck: {
          question: 'What does returning a function from useEffect do?',
          options: [
            'It runs as a cleanup before the next effect or when the component unmounts',
            'It converts the component into a class',
            'It disables re-rendering permanently',
            'It caches the HTML in localStorage'
          ],
          correctIndex: 0,
          explanation: 'Cleanup functions cancel timers, listeners, or aborted requests on unmount.'
        }
      }
    ]
  },
  {
    match: ['node', 'backend', 'api', 'express', 'microservice', 'authentication'],
    badge: 'Backend & API Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'REST API Design, Status Codes & Validation',
        duration: '15 min read + lab',
        summary: 'Design predictable HTTP endpoints with proper status codes and input validation.',
        concepts: [
          {
            heading: 'HTTP Semantics & Guardrails',
            body: 'A great API uses standard verbs (GET, POST, PUT/PATCH, DELETE) and accurate status codes: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, and 404 Not Found. Always validate and sanitize request bodies at the boundary.',
            bullets: [
              'Never trust client-supplied userId; read identity from the verified session/token.',
              'Return structured JSON errors ({ error: "message" }) without leaking stack traces.',
              'Use parameterized SQL queries to eliminate SQL injection.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Request Validator & Router Lab',
          prompt: 'Test this mini API route handler with valid and invalid payloads.',
          starterCode: `function handleCreateCourse(reqBody, user) {
  if (!user) return { status: 401, body: { error: 'Authentication required' } };
  const title = typeof reqBody?.title === 'string' ? reqBody.title.trim() : '';
  if (title.length < 3) return { status: 400, body: { error: 'Title must be at least 3 chars' } };
  return { status: 201, body: { id: 'mod-101', title, owner: user.email } };
}

console.log('Unauthenticated:', handleCreateCourse({ title: 'Node' }, null));
console.log('Invalid input:', handleCreateCourse({ title: 'Hi' }, { email: 'dev@aether.dev' }));
console.log('Success:', handleCreateCourse({ title: 'REST APIs' }, { email: 'dev@aether.dev' }));`
        },
        miniCheck: {
          question: 'Which HTTP status code means the user is authenticated, but lacks permission for the resource?',
          options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '201 Created'],
          correctIndex: 1,
          explanation: '401 means unauthenticated (missing/invalid credentials); 403 means authenticated but forbidden.'
        }
      },
      {
        id: 'ch-2',
        title: 'Authentication, Password Hashing & Sessions',
        duration: '20 min read + lab',
        summary: 'Protect user accounts using per-user salts, scrypt/bcrypt, and HttpOnly cookies.',
        concepts: [
          {
            heading: 'Defense-in-Depth Auth',
            body: 'Never store plaintext passwords or unsalted hashes. Use slow, memory-hard algorithms like scrypt or Argon2 with a unique random salt per user, compare digests with timingSafeEqual, and store session tokens in HttpOnly, SameSite cookies.',
            bullets: [
              'HttpOnly cookies cannot be read by JavaScript, protecting sessions from XSS.',
              'Use HMAC-SHA256 or database-backed opaque tokens for stateless/serverless verification.',
              'Rate-limit login and registration routes to prevent brute-force attacks.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Token Signing & Expiry Check Lab',
          prompt: 'Run this simulation to see how signed session payload expiration works.',
          starterCode: `function isSessionValid(payload, nowMs = Date.now()) {
  if (!payload || !payload.userId) return false;
  if (typeof payload.exp !== 'number' || payload.exp < nowMs) return false;
  return true;
}

const active = { userId: 'u-1', role: 'learner', exp: Date.now() + 60000 };
const expired = { userId: 'u-1', role: 'learner', exp: Date.now() - 1000 };

console.log('Active session valid:', isSessionValid(active));
console.log('Expired session valid:', isSessionValid(expired));`
        },
        miniCheck: {
          question: 'Why should session cookies use the HttpOnly flag?',
          options: [
            'To allow document.cookie to edit them',
            'To prevent client-side JavaScript from reading the cookie during an XSS attack',
            'To disable HTTPS',
            'To make cookies last forever'
          ],
          correctIndex: 1,
          explanation: 'HttpOnly hides the cookie from JavaScript (document.cookie), mitigating token theft via XSS.'
        }
      }
    ]
  },
  {
    match: ['sql', 'postgres', 'database'],
    badge: 'SQL & Data Modeling Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'Relational Schemas, Primary Keys & Foreign Keys',
        duration: '15 min read + lab',
        summary: 'Model entities cleanly with normalized tables and referential integrity.',
        concepts: [
          {
            heading: 'Designing Normalized Tables',
            body: 'Relational databases organize data into tables linked by foreign keys. Normalization avoids duplicating user or course info in multiple places so updates stay consistent.',
            bullets: [
              'Every table needs a stable Primary Key (UUID or auto-incrementing ID).',
              'Use FOREIGN KEY ... ON DELETE CASCADE when child records should be cleaned up automatically.',
              'Add UNIQUE constraints on columns like email or (user_id, module_id).'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'In-Browser Relational JOIN Simulator',
          prompt: 'Run this JS relational join over users and enrollments to see how SQL JOINs combine tables.',
          starterCode: `const users = [
  { id: 1, name: 'Aarav' },
  { id: 2, name: 'Meera' }
];
const progress = [
  { user_id: 1, module: 'SQL Basics', status: 'completed' },
  { user_id: 1, module: 'Indexes', status: 'unlocked' },
  { user_id: 2, module: 'SQL Basics', status: 'completed' }
];

// Equivalent to: SELECT u.name, p.module, p.status FROM users u INNER JOIN progress p ON u.id = p.user_id
const joined = progress.map(p => ({
  learner: users.find(u => u.id === p.user_id)?.name,
  module: p.module,
  status: p.status
}));

console.log(joined);`
        },
        miniCheck: {
          question: 'What does an INNER JOIN return?',
          options: [
            'Only rows that have matching keys in both joined tables',
            'All rows from both tables regardless of match',
            'Only deleted rows',
            'A backup of the database'
          ],
          correctIndex: 0,
          explanation: 'INNER JOIN returns only rows where the join condition matches in both tables.'
        }
      },
      {
        id: 'ch-2',
        title: 'Aggregation, Indexing & Query Performance',
        duration: '15 min read + lab',
        summary: 'Summarize metrics with GROUP BY and speed up lookups with B-Tree indexes.',
        concepts: [
          {
            heading: 'Fast Analytical & Operational Queries',
            body: 'Without an index, a database performs a full table scan. Adding an index on frequently filtered or joined columns (like user_id or created_at) turns O(N) scans into O(log N) lookups.',
            bullets: [
              'Use COUNT(*), SUM(), AVG() with GROUP BY for dashboard metrics.',
              'Filter rows early with WHERE before grouping; filter groups with HAVING.',
              'Inspect slow queries with EXPLAIN ANALYZE.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'GROUP BY Aggregation Lab',
          prompt: 'Run this simulation of SELECT status, COUNT(*) FROM progress GROUP BY status.',
          starterCode: `const rows = [
  { module: 'HTML5', status: 'completed', minutes: 45 },
  { module: 'CSS Grid', status: 'completed', minutes: 60 },
  { module: 'JS Async', status: 'unlocked', minutes: 25 },
  { module: 'React', status: 'locked', minutes: 0 }
];

const summary = rows.reduce((acc, row) => {
  acc[row.status] = (acc[row.status] || 0) + 1;
  return acc;
}, {});

console.log('GROUP BY status:', summary);`
        },
        miniCheck: {
          question: 'Which clause filters aggregated groups after GROUP BY has been computed?',
          options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
          correctIndex: 1,
          explanation: 'WHERE filters individual rows before grouping; HAVING filters groups after GROUP BY.'
        }
      }
    ]
  },
  {
    match: ['python', 'pandas', 'data', 'machine learning', 'ai', 'neural', 'nlp'],
    badge: 'Python & AI Concepts Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'Data Pipelines, Cleaning & Feature Engineering',
        duration: '15 min read + lab',
        summary: 'Prepare reliable datasets by handling missing values, types, and train/test splits.',
        concepts: [
          {
            heading: 'Garbage In, Garbage Out',
            body: 'Real-world datasets contain missing values, inconsistent units, and outliers. Always split your data into training and test sets BEFORE computing scaling statistics (mean/std) to avoid data leakage.',
            bullets: [
              'Inspect distributions and nulls before training any model.',
              'Encode categorical variables cleanly (one-hot or ordinal).',
              'Keep transformations reproducible inside a Pipeline.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Data Cleaning & Normalization Lab',
          prompt: 'Run this interactive min-max feature scaler to see how raw values map to [0, 1].',
          starterCode: `const rawScores = [45, null, 70, 95, 60];
const valid = rawScores.filter(v => typeof v === 'number');
const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
const imputed = rawScores.map(v => v ?? mean);

const min = Math.min(...imputed);
const max = Math.max(...imputed);
const normalized = imputed.map(v => Number(((v - min) / (max - min)).toFixed(3)));

console.log('Imputed (mean=' + mean + '):', imputed);
console.log('Min-Max Normalized:', normalized);`
        },
        miniCheck: {
          question: 'Why should you split data into train and test sets BEFORE fitting a scaler?',
          options: [
            'To prevent test-set statistics from leaking into training',
            'Because test sets cannot contain numbers',
            'To make the dataset larger',
            'To skip evaluation'
          ],
          correctIndex: 0,
          explanation: 'Fitting scalers on the full dataset leaks test distribution information into training.'
        }
      },
      {
        id: 'ch-2',
        title: 'Model Evaluation: Precision, Recall & Overfitting',
        duration: '20 min read + lab',
        summary: 'Choose the right metric and balance bias vs. variance for real-world generalization.',
        concepts: [
          {
            heading: 'Beyond Accuracy',
            body: 'On imbalanced datasets (e.g., 99% non-fraud, 1% fraud), predicting the majority class gives 99% accuracy while catching zero fraud. Use Precision, Recall, and F1-Score to measure real performance.',
            bullets: [
              'Precision = TP / (TP + FP) — how trustworthy positive predictions are.',
              'Recall = TP / (TP + FN) — how many actual positives were caught.',
              'If training accuracy is 99% and validation is 65%, the model is overfitting.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Confusion Matrix & F1 Calculator',
          prompt: 'Adjust TP, FP, FN below and run to compute Precision, Recall, and F1.',
          starterCode: `const TP = 42, FP = 8, FN = 10;
const precision = TP / (TP + FP);
const recall = TP / (TP + FN);
const f1 = (2 * precision * recall) / (precision + recall);

console.log('Precision:', (precision * 100).toFixed(1) + '%');
console.log('Recall:', (recall * 100).toFixed(1) + '%');
console.log('F1 Score:', f1.toFixed(3));`
        },
        miniCheck: {
          question: 'A model gets 99% training accuracy but 62% validation accuracy. What is happening?',
          options: ['Underfitting', 'Overfitting', 'Perfect generalization', 'Data augmentation'],
          correctIndex: 1,
          explanation: 'High training performance paired with poor validation performance indicates overfitting.'
        }
      }
    ]
  },
  {
    match: ['git', 'linux', 'shell', 'cs', 'security'],
    badge: 'Engineering Foundations Lab',
    chapters: [
      {
        id: 'ch-1',
        title: 'Git Workflows, Branching & Clean History',
        duration: '15 min read + lab',
        summary: 'Collaborate safely using feature branches, atomic commits, and pull requests.',
        concepts: [
          {
            heading: 'Safe Version Control',
            body: 'Keep main deployable at all times. Create a dedicated branch for each feature or fix, review your diff with git status / git diff before committing, and write clear imperative commit messages.',
            bullets: [
              'git checkout -b feat/login creates and switches to a new branch.',
              'Never commit .env secrets, API keys, or node_modules.',
              'Use .gitignore from day one.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: 'Commit Checklist & SemVer Validator',
          prompt: 'Run this helper to validate semantic version tags and commit conventions.',
          starterCode: `const commits = [
  'feat: add in-app course player',
  'fix: resolve 404 on workspace notes',
  'wip stuff'
];

const conventional = /^(feat|fix|docs|refactor|test):\\s.+/;
commits.forEach(msg => {
  console.log(conventional.test(msg) ? 'PASS:' : 'NEEDS WORK:', msg);
});`
        },
        miniCheck: {
          question: 'Why should you work on a feature branch instead of committing directly to main?',
          options: [
            'To isolate changes for review and keep main stable',
            'Git requires at least 10 branches to run',
            'Branches compress code automatically',
            'Main cannot store JavaScript files'
          ],
          correctIndex: 0,
          explanation: 'Feature branches isolate work-in-progress and enable clean review before merging to main.'
        }
      }
    ]
  }
];

export function getCourseCurriculum(mod) {
  const title = (mod?.name || mod?.title || '').toLowerCase();
  const skills = (mod?.skills || []).map(s => String(s).toLowerCase()).join(' ');
  const haystack = `${title} ${skills}`;

  const matched = COURSE_LIBRARY.find(entry =>
    entry.match.some(keyword => haystack.includes(keyword))
  );

  if (matched) {
    return {
      badge: matched.badge,
      chapters: matched.chapters
    };
  }

  const topic = (mod?.skills && mod.skills[0]) || mod?.name || 'Core Engineering';
  return {
    badge: 'Interactive Study Module',
    chapters: [
      {
        id: 'ch-1',
        title: `Core Mental Models of ${topic}`,
        duration: '15 min read + lab',
        summary: `Understand the foundational principles, inputs, and outputs of ${topic}.`,
        concepts: [
          {
            heading: `How ${topic} Fits Into Production Systems`,
            body: `${mod?.description || ''} Mastering ${topic} starts with understanding why it exists, what problems it solves, and how to verify your work with small, testable experiments.`,
            bullets: [
              `Break ${topic} down into small, verifiable building blocks.`,
              'Test edge cases early rather than assuming happy-path inputs.',
              'Document key architectural decisions in your study notes.'
            ]
          }
        ],
        playground: {
          mode: 'js',
          title: `${topic} Practice Scratchpad`,
          prompt: `Use this interactive JavaScript scratchpad to prototype logic or test ideas for ${topic}.`,
          starterCode: `// Practice Scratchpad for ${topic}
const learningGoal = ${JSON.stringify(mod?.name || topic)};
const tasks = ${JSON.stringify(mod?.practicalTasks || ['Review core concepts', 'Build a small prototype'])};

console.log('Module:', learningGoal);
tasks.forEach((t, i) => console.log(\`Step \${i + 1}: \${t}\`));`
        },
        miniCheck: {
          question: `What is the fastest way to build durable mastery in ${topic}?`,
          options: [
            'Read passively without writing any code',
            'Combine conceptual understanding with hands-on building and testing edge cases',
            'Skip prerequisites',
            'Memorize syntax without context'
          ],
          correctIndex: 1,
          explanation: 'Active recall paired with hands-on implementation builds lasting engineering intuition.'
        }
      },
      {
        id: 'ch-2',
        title: `Hands-On Implementation & Verification`,
        duration: '20 min read + lab',
        summary: `Apply ${topic} through structured practice tasks and self-verification.`,
        concepts: [
          {
            heading: 'From Concept to Working Artifact',
            body: 'Once you understand the core mechanics, translate them into a concrete artifact: a working component, API endpoint, SQL query, or clean repository with a README.',
            bullets: [
              'Start with the smallest working end-to-end slice.',
              'Verify behavior with automated checks or manual edge-case tests.',
              'Complete the Knowledge Check Quiz and submit your project evidence.'
            ]
          }
        ],
        playground: null,
        miniCheck: {
          question: 'When building a module project, what should you aim for first?',
          options: [
            'A working end-to-end minimal slice that you can test and iterate on',
            'Styling every pixel before any logic works',
            'Copying an entire repo without reading it',
            'Skipping error handling'
          ],
          correctIndex: 0,
          explanation: 'A working end-to-end vertical slice reduces risk and gives immediate feedback.'
        }
      }
    ]
  };
}
