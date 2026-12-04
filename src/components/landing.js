/* ==========================================
   AETHERPATH LANDING PAGE COMPONENT
   ========================================== */

import { store } from '../state.js';

const TRACK_PREVIEWS = {
  fullstack: [
    {
      stage: 'Stage 1',
      badgeClass: 'ds-badge-accent',
      title: 'Programming & Web Foundations',
      items: [
        { icon: 'book-open', text: 'HTML5, CSS3 & Flexbox' },
        { icon: 'code-2', text: 'JavaScript & DOM' },
        { icon: 'folder-git-2', text: 'Project: Responsive App' }
      ]
    },
    {
      stage: 'Stage 2',
      badgeClass: '',
      title: 'Frontend Frameworks',
      items: [
        { icon: 'book-open', text: 'React Components & Hooks' },
        { icon: 'code-2', text: 'State & Routing' },
        { icon: 'folder-git-2', text: 'Project: Interactive SPA' }
      ]
    },
    {
      stage: 'Stage 3',
      badgeClass: '',
      title: 'Backend & Databases',
      items: [
        { icon: 'book-open', text: 'Node.js & REST APIs' },
        { icon: 'database', text: 'SQL & PostgreSQL Design' },
        { icon: 'folder-git-2', text: 'Project: Auth API Service' }
      ]
    },
    {
      stage: 'Stage 4',
      badgeClass: '',
      title: 'Deployment & Portfolio',
      items: [
        { icon: 'shield', text: 'Testing, Security & Docker' },
        { icon: 'cloud', text: 'CI/CD & Cloud Hosting' },
        { icon: 'award', text: 'Capstone & Interview Prep' }
      ]
    }
  ],
  datascience: [
    {
      stage: 'Stage 1',
      badgeClass: 'ds-badge-accent',
      title: 'Python & Data Foundations',
      items: [
        { icon: 'book-open', text: 'Python Syntax & Functions' },
        { icon: 'code-2', text: 'NumPy & Pandas DataFrames' },
        { icon: 'folder-git-2', text: 'Project: CSV Data Cleaner' }
      ]
    },
    {
      stage: 'Stage 2',
      badgeClass: '',
      title: 'SQL & Exploratory Analysis',
      items: [
        { icon: 'database', text: 'SQL Joins & Aggregations' },
        { icon: 'bar-chart-2', text: 'Matplotlib & Seaborn' },
        { icon: 'folder-git-2', text: 'Project: EDA Notebook' }
      ]
    },
    {
      stage: 'Stage 3',
      badgeClass: '',
      title: 'Statistics & Modeling',
      items: [
        { icon: 'sigma', text: 'Probability & Hypothesis Tests' },
        { icon: 'trending-up', text: 'Regression & Classification' },
        { icon: 'folder-git-2', text: 'Project: Churn Predictor' }
      ]
    },
    {
      stage: 'Stage 4',
      badgeClass: '',
      title: 'Applied Analytics Capstone',
      items: [
        { icon: 'layers', text: 'Feature Engineering' },
        { icon: 'globe', text: 'Interactive Data App' },
        { icon: 'award', text: 'Portfolio & Case Study' }
      ]
    }
  ],
  aiml: [
    {
      stage: 'Stage 1',
      badgeClass: 'ds-badge-accent',
      title: 'Math & Python Essentials',
      items: [
        { icon: 'book-open', text: 'Linear Algebra & Calculus' },
        { icon: 'code-2', text: 'Scientific Python Stack' },
        { icon: 'folder-git-2', text: 'Project: Vectorized Engine' }
      ]
    },
    {
      stage: 'Stage 2',
      badgeClass: '',
      title: 'Classical Machine Learning',
      items: [
        { icon: 'cpu', text: 'Scikit-Learn Pipelines' },
        { icon: 'sliders', text: 'Cross-Validation & Tuning' },
        { icon: 'folder-git-2', text: 'Project: Tabular ML Model' }
      ]
    },
    {
      stage: 'Stage 3',
      badgeClass: '',
      title: 'Deep Learning & NLP',
      items: [
        { icon: 'brain-circuit', text: 'Neural Nets with PyTorch' },
        { icon: 'sparkles', text: 'Transformers & Embeddings' },
        { icon: 'folder-git-2', text: 'Project: Semantic Search' }
      ]
    },
    {
      stage: 'Stage 4',
      badgeClass: '',
      title: 'MLOps & Production',
      items: [
        { icon: 'server', text: 'Model Serving APIs' },
        { icon: 'activity', text: 'Evaluation & Monitoring' },
        { icon: 'award', text: 'End-to-End AI Capstone' }
      ]
    }
  ]
};

export class LandingComponent {
  constructor(openAuthCallback) {
    this.openAuth = openAuthCallback;
    this.themeBtn = document.getElementById('lp-theme-toggle');
    this.mobileMenuBtn = document.getElementById('lp-mobile-menu-btn');
    this.mobileDrawer = document.getElementById('lp-mobile-drawer');
    this.roadmapGrid = document.getElementById('lp-roadmap-preview-grid');
    this.authOverlay = document.getElementById('auth-overlay');

    this.initEvents();
  }

  initEvents() {
    // Theme toggle in landing navbar
    if (this.themeBtn) {
      this.themeBtn.addEventListener('click', () => {
        store.toggleTheme();
      });
    }

    // Mobile drawer toggle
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

    // Hero, Footer & Mobile Auth triggers
    const heroCta = document.getElementById('landing-btn-hero-cta');
    const footerSignup = document.getElementById('lp-footer-signup');
    const footerLogin = document.getElementById('lp-footer-login');
    const mobileSignin = document.getElementById('lp-mobile-signin');

    if (heroCta) heroCta.addEventListener('click', () => this.openAuth('signup'));
    if (footerSignup) footerSignup.addEventListener('click', (e) => { e.preventDefault(); this.openAuth('signup'); });
    if (footerLogin) footerLogin.addEventListener('click', (e) => { e.preventDefault(); this.openAuth('login'); });
    if (mobileSignin) {
      mobileSignin.addEventListener('click', () => {
        if (this.mobileDrawer) this.mobileDrawer.classList.remove('open');
        this.openAuth('login');
      });
    }

    // Close auth overlay on backdrop click or Escape key
    if (this.authOverlay) {
      this.authOverlay.addEventListener('click', (e) => {
        if (e.target === this.authOverlay) {
          this.authOverlay.classList.remove('active');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.authOverlay.classList.contains('active')) {
          this.authOverlay.classList.remove('active');
        }
      });
    }

    // Roadmap preview tabs
    document.querySelectorAll('.lp-tab-btn[data-lp-track]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lp-tab-btn[data-lp-track]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const trackKey = btn.getAttribute('data-lp-track');
        this.renderTrackPreview(trackKey);
      });
    });

    // FAQ accordion
    document.querySelectorAll('.lp-faq-q').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.lp-faq-item');
        if (!item) return;
        const isOpen = item.classList.contains('open');
        document.querySelectorAll('.lp-faq-item').forEach(i => i.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      });
    });
  }

  renderTrackPreview(trackKey) {
    if (!this.roadmapGrid) return;
    const stages = TRACK_PREVIEWS[trackKey] || TRACK_PREVIEWS.fullstack;

    this.roadmapGrid.innerHTML = stages.map(s => `
      <div class="ds-card lp-stage-card">
        <span class="ds-badge ${s.badgeClass}">${s.stage}</span>
        <h4>${s.title}</h4>
        <ul class="lp-stage-list">
          ${s.items.map(item => `<li><i data-lucide="${item.icon}" style="width: 13px; height: 13px;"></i> ${item.text}</li>`).join('')}
        </ul>
      </div>
    `).join('');

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  render(state) {
    if (this.themeBtn) {
      this.themeBtn.innerHTML = `<i data-lucide="${state.theme === 'dark' ? 'sun' : 'moon'}" style="width: 16px; height: 16px;"></i>`;
      if (window.lucide) window.lucide.createIcons();
    }
  }
}

export default LandingComponent;
