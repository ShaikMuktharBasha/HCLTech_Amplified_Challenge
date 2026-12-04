/* ==========================================
   AETHERPATH EDITORIAL LANDING COMPONENT
   ========================================== */

const ROADMAP_SHOWCASE = {
  fullstack: {
    title: 'Full Stack Engineer — Sequential Curriculum',
    progress: 'Stage 1 Complete • Stage 2 Active',
    stages: [
      {
        stage: 'Stage 1 — Foundations',
        status: 'Completed',
        statusClass: 'done',
        modules: [
          {
            name: 'HTML5 & CSS3 Responsive Layouts',
            meta: 'Course • 20 hrs • Prereq: None',
            resource: 'MDN Web Docs / freeCodeCamp',
            pill: 'Completed',
            pillClass: 'done'
          },
          {
            name: 'Project: Responsive Portfolio Site',
            meta: 'Project • 10 hrs • Prereq: HTML5 & CSS3',
            resource: 'GitHub Repository Milestone',
            pill: 'Completed',
            pillClass: 'done'
          }
        ]
      },
      {
        stage: 'Stage 2 — JavaScript & React',
        status: 'Active',
        statusClass: 'current',
        modules: [
          {
            name: 'Modern JavaScript (ES6+) & Async',
            meta: 'Course • 30 hrs • Prereq: Stage 1',
            resource: 'MDN Web Docs / freeCodeCamp',
            pill: 'In Progress',
            pillClass: 'current'
          },
          {
            name: 'React Components, Hooks & State',
            meta: 'Course • 24 hrs • Prereq: ES6+',
            resource: 'React Official Documentation',
            pill: 'Upcoming',
            pillClass: ''
          }
        ]
      },
      {
        stage: 'Stage 3 — Backend & PostgreSQL',
        status: 'Locked',
        statusClass: '',
        modules: [
          {
            name: 'Node.js REST APIs & Authentication',
            meta: 'Course • 26 hrs • Prereq: Stage 2',
            resource: 'Node.js Official Docs / freeCodeCamp',
            pill: 'Locked',
            pillClass: ''
          },
          {
            name: 'Project: Full Stack Auth & SQL App',
            meta: 'Project • 18 hrs • Prereq: PostgreSQL',
            resource: 'PostgreSQL Official Docs',
            pill: 'Locked',
            pillClass: ''
          }
        ]
      }
    ]
  },
  datascience: {
    title: 'Data Scientist — Sequential Curriculum',
    progress: 'Stage 1 Complete • Stage 2 Active',
    stages: [
      {
        stage: 'Stage 1 — Python & Dataframes',
        status: 'Completed',
        statusClass: 'done',
        modules: [
          {
            name: 'Python 3 Core & Data Structures',
            meta: 'Course • 22 hrs • Prereq: None',
            resource: 'Python Official Tutorial',
            pill: 'Completed',
            pillClass: 'done'
          },
          {
            name: 'Data Manipulation with Pandas',
            meta: 'Interactive • 12 hrs • Prereq: Python 3',
            resource: 'Kaggle Learn',
            pill: 'Completed',
            pillClass: 'done'
          }
        ]
      },
      {
        stage: 'Stage 2 — SQL & Exploratory Analysis',
        status: 'Active',
        statusClass: 'current',
        modules: [
          {
            name: 'SQL Queries, Joins & Aggregations',
            meta: 'Course • 20 hrs • Prereq: Stage 1',
            resource: 'PostgreSQL Documentation',
            pill: 'In Progress',
            pillClass: 'current'
          },
          {
            name: 'Project: Exploratory Data Notebook',
            meta: 'Project • 12 hrs • Prereq: SQL & Pandas',
            resource: 'Kaggle Learn Notebooks',
            pill: 'Upcoming',
            pillClass: ''
          }
        ]
      },
      {
        stage: 'Stage 3 — Applied Modeling',
        status: 'Locked',
        statusClass: '',
        modules: [
          {
            name: 'Supervised Learning & Evaluation',
            meta: 'Course • 18 hrs • Prereq: Stage 2',
            resource: 'Google ML Crash Course',
            pill: 'Locked',
            pillClass: ''
          },
          {
            name: 'Project: Predictive Analytics Case Study',
            meta: 'Project • 16 hrs • Prereq: Modeling',
            resource: 'GitHub Repository Milestone',
            pill: 'Locked',
            pillClass: ''
          }
        ]
      }
    ]
  },
  aiml: {
    title: 'AI Engineer — Sequential Curriculum',
    progress: 'Stage 1 Complete • Stage 2 Active',
    stages: [
      {
        stage: 'Stage 1 — Python & Algorithms',
        status: 'Completed',
        statusClass: 'done',
        modules: [
          {
            name: 'CS50 & Python Foundations',
            meta: 'Course • 28 hrs • Prereq: None',
            resource: 'Harvard CS50 / Python Docs',
            pill: 'Completed',
            pillClass: 'done'
          },
          {
            name: 'Algorithms & Complexity',
            meta: 'Course • 24 hrs • Prereq: Python',
            resource: 'MIT OpenCourseWare',
            pill: 'Completed',
            pillClass: 'done'
          }
        ]
      },
      {
        stage: 'Stage 2 — Machine Learning Core',
        status: 'Active',
        statusClass: 'current',
        modules: [
          {
            name: 'Gradient Descent & Generalization',
            meta: 'Course • 18 hrs • Prereq: Stage 1',
            resource: 'Google ML Crash Course',
            pill: 'In Progress',
            pillClass: 'current'
          },
          {
            name: 'Project: Tabular Classification Pipeline',
            meta: 'Project • 14 hrs • Prereq: ML Core',
            resource: 'Kaggle Learn',
            pill: 'Upcoming',
            pillClass: ''
          }
        ]
      },
      {
        stage: 'Stage 3 — Neural Networks & AI',
        status: 'Locked',
        statusClass: '',
        modules: [
          {
            name: 'CS50AI: Search, Neural Nets & NLP',
            meta: 'Course • 40 hrs • Prereq: Stage 2',
            resource: 'Harvard CS50AI',
            pill: 'Locked',
            pillClass: ''
          },
          {
            name: 'Project: End-to-End AI Application',
            meta: 'Project • 20 hrs • Prereq: CS50AI',
            resource: 'GitHub Repository Milestone',
            pill: 'Locked',
            pillClass: ''
          }
        ]
      }
    ]
  }
};

const AETHERIA_DEMOS = {
  explain: {
    user: 'Why does async/await in JavaScript still return a Promise even when I return a plain value?',
    bot: 'Because an <code>async</code> function always wraps its return value in a resolved Promise so callers can consistently chain <code>.then()</code> or <code>await</code> it. Since you are in Stage 2 (Async JS), here is the exact mental model:',
    code: 'async function getUser() {\n  return { name: "Alex" }; // wrapped in Promise.resolve(...)\n}\nconst user = await getUser();'
  },
  resources: {
    user: 'I finished the MDN HTML guide and want more hands-on practice with Flexbox and Grid before my portfolio project.',
    bot: 'From the verified catalog for your Beginner level, I recommend <strong>freeCodeCamp — Responsive Web Design</strong> (interactive browser labs, 40 hrs). It reinforces Flexbox and Grid directly before your Stage 1 Portfolio Project.',
    code: 'Verified Link: https://www.freecodecamp.org/learn/2022/responsive-web-design/'
  },
  quiz: {
    user: 'Test my knowledge on SQL joins before I move on to the Database Design project.',
    bot: '<strong>Stage Check (1 of 2):</strong> You have a <code>users</code> table and an <code>orders</code> table. Which join returns every user even if they have zero orders?<br><br>A) INNER JOIN &nbsp; B) LEFT JOIN &nbsp; C) CROSS JOIN',
    code: 'Reply with A, B, or C to verify readiness for Stage 3.'
  },
  guidance: {
    user: 'I am stuck on my Stage 2 API Dashboard project—my fetch call works, but the UI does not update cleanly.',
    bot: 'Let us break it down into two steps: (1) inspect the parsed JSON shape in DevTools before rendering, and (2) separate your <code>fetchData()</code> function from <code>renderDashboard(items)</code> so state updates remain predictable.',
    code: 'Next milestone step: Add loading & error states before submitting your GitHub repo.'
  }
};

const INFO_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    body: 'AetherPath stores only the account, profile, assessment, and learning progress data required to personalize your roadmap and sync your workspace. Passwords are salted and hashed with scrypt, sessions use HttpOnly cookies, and AI credentials remain strictly server-side.'
  },
  terms: {
    title: 'Terms of Use',
    body: 'AetherPath organizes links to official open-source educational providers (such as freeCodeCamp, MDN Web Docs, Harvard CS50, The Odin Project, and Kaggle Learn). All external course materials remain the property and under the licensing terms of their respective providers.'
  },
  contact: {
    title: 'Contact',
    body: 'Have feedback, curriculum suggestions, or broken-link reports? Sign in to use the in-app resource flagger, or reach the project maintainers via the AetherPath GitHub repository (ShaikMuktharBasha/HCLTech_Amplified_Challenge).'
  }
};

export class LandingComponent {
  constructor(openAuthCallback) {
    this.openAuth = openAuthCallback;
    this.mobileMenuBtn = document.getElementById('lp-mobile-menu-btn');
    this.mobileDrawer = document.getElementById('lp-mobile-drawer');
    this.roadmapGrid = document.getElementById('lp-roadmap-preview-grid');
    this.showcaseTitle = document.getElementById('lp-showcase-title');
    this.showcaseProgress = document.getElementById('lp-showcase-progress');
    this.aetheriaStream = document.getElementById('lp-aetheria-demo-stream');
    this.authOverlay = document.getElementById('auth-overlay');
    this.infoOverlay = document.getElementById('lp-info-overlay');
    this.infoTitle = document.getElementById('lp-info-title');
    this.infoBody = document.getElementById('lp-info-body');
    this.infoClose = document.getElementById('lp-info-close');

    this.initEvents();
    this.renderTrackPreview('fullstack');
    this.renderAetheriaDemo('explain');
  }

  initEvents() {
    if (this.mobileMenuBtn && this.mobileDrawer) {
      this.mobileMenuBtn.addEventListener('click', () => {
        this.mobileDrawer.classList.toggle('open');
      });
      this.mobileDrawer.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          this.mobileDrawer.classList.remove('open');
        });
      });
    }

    const heroCta = document.getElementById('landing-btn-hero-cta');
    const finalCta = document.getElementById('landing-btn-final-cta');
    const mobileSignin = document.getElementById('lp-mobile-signin');

    if (heroCta) heroCta.addEventListener('click', () => this.openAuth('signup'));
    if (finalCta) finalCta.addEventListener('click', () => this.openAuth('signup'));
    if (mobileSignin) {
      mobileSignin.addEventListener('click', () => {
        if (this.mobileDrawer) this.mobileDrawer.classList.remove('open');
        this.openAuth('login');
      });
    }

    if (this.authOverlay) {
      this.authOverlay.addEventListener('click', (e) => {
        if (e.target === this.authOverlay) {
          this.authOverlay.classList.remove('active');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (this.authOverlay.classList.contains('active')) this.authOverlay.classList.remove('active');
          if (this.infoOverlay?.classList.contains('active')) this.infoOverlay.classList.remove('active');
        }
      });
    }

    // Roadmap showcase tabs
    document.querySelectorAll('.lp-seg-btn[data-lp-track]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lp-seg-btn[data-lp-track]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderTrackPreview(btn.getAttribute('data-lp-track'));
      });
    });

    // Aetheria demo tabs
    document.querySelectorAll('.lp-aetheria-tab[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lp-aetheria-tab[data-demo]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderAetheriaDemo(btn.getAttribute('data-demo'));
      });
    });

    // Footer info modal triggers
    document.querySelectorAll('[data-info-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-info-modal');
        const info = INFO_CONTENT[key];
        if (!info || !this.infoOverlay) return;
        if (this.infoTitle) this.infoTitle.textContent = info.title;
        if (this.infoBody) this.infoBody.textContent = info.body;
        this.infoOverlay.classList.add('active');
      });
    });

    if (this.infoClose && this.infoOverlay) {
      this.infoClose.addEventListener('click', () => this.infoOverlay.classList.remove('active'));
      this.infoOverlay.addEventListener('click', (e) => {
        if (e.target === this.infoOverlay) this.infoOverlay.classList.remove('active');
      });
    }
  }

  renderTrackPreview(trackKey) {
    if (!this.roadmapGrid) return;
    const data = ROADMAP_SHOWCASE[trackKey] || ROADMAP_SHOWCASE.fullstack;
    if (this.showcaseTitle) this.showcaseTitle.textContent = data.title;
    if (this.showcaseProgress) this.showcaseProgress.textContent = data.progress;

    this.roadmapGrid.innerHTML = data.stages.map(stage => `
      <div class="lp-stage-col">
        <div class="lp-stage-col-head">
          <span class="lp-stage-col-title">${stage.stage}</span>
          <span class="lp-status-pill ${stage.statusClass}">${stage.status}</span>
        </div>
        ${stage.modules.map(mod => `
          <div class="lp-module-card">
            <div class="lp-module-card-top">
              <span class="lp-module-name">${mod.name}</span>
              <span class="lp-status-pill ${mod.pillClass}">${mod.pill}</span>
            </div>
            <div class="lp-module-meta">${mod.meta}</div>
            <div class="lp-module-meta" style="color: var(--lp-accent);">${mod.resource}</div>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  renderAetheriaDemo(demoKey) {
    if (!this.aetheriaStream) return;
    const demo = AETHERIA_DEMOS[demoKey] || AETHERIA_DEMOS.explain;
    this.aetheriaStream.innerHTML = `
      <div class="lp-demo-msg user">${demo.user}</div>
      <div class="lp-demo-msg bot">
        <div>${demo.bot}</div>
        <pre class="lp-demo-code">${demo.code}</pre>
      </div>
    `;
  }

  render() {
    // Landing view maintains its clean editorial light aesthetic independently
  }
}

export default LandingComponent;
