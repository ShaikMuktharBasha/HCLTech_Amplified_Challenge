/* ==========================================
   AETHERPATH MAIN APPLICATION ENTRY
   ========================================== */

import { store } from './state.js';
import { aiEngine } from './ai.js';
import { TRACKS } from './data.js';
import { DashboardComponent } from './components/dashboard.js';
import { ChatComponent } from './components/chat.js';
import { RoadmapComponent } from './components/roadmap.js';
import { ProfileComponent } from './components/profile.js';
import { SettingsComponent } from './components/settings.js';
import { LandingComponent } from './components/landing.js';
import { ResourcesComponent } from './components/resources.js';
import { WorkspaceComponent } from './components/workspace.js';
import { AnalyticsComponent } from './components/analytics.js';
import { AdminComponent } from './components/admin.js';
import { showToast } from './utils/toast.js';
import { apiRequest } from './services/api.js';

const TAB_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Your learning overview and quick launchpad' },
  roadmap: { title: 'Roadmap Explorer', subtitle: 'Inspect sequencing, prerequisites, and resource details' },
  workspace: { title: 'Courses & Labs', subtitle: 'Step-by-step lessons, live code sandboxes, quizzes, and projects' },
  skills: { title: 'Skills & Milestones', subtitle: 'Analyze skill gaps, proficiency breakdown, and core milestones' },
  resources: { title: 'Resource Catalog', subtitle: 'Discover verified open-source courses and official documentation' },
  chat: { title: 'Aetheria AI Coach', subtitle: 'Converse with Aetheria to outline, explain, and adapt goals' },
  analytics: { title: 'Learning Analytics', subtitle: 'Monitor study streaks, weekly targets, and skill progression' },
  profile: { title: 'Learner Profile', subtitle: 'Personalize your skill targets and commitment settings' },
  settings: { title: 'System Settings', subtitle: 'Configure AI models and core application parameters' },
  admin: { title: 'Admin Console', subtitle: 'Manage verified resources, tracks, and platform health' }
};

document.addEventListener('DOMContentLoaded', () => {
  // Google Sign-In helper functions
  const decodeJwt = (token) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error('Failed to decode JWT', e);
      return null;
    }
  };

  let lastGoogleClientId = '';
  let lastGoogleRenderKey = '';

  const initGoogleSignIn = (clientId, theme) => {
    const container = document.getElementById('google-btn-container');
    const mockGoogleBtn = document.getElementById('auth-google-btn');
    if (!container || !mockGoogleBtn) return;

    if (clientId && window.google) {
      mockGoogleBtn.classList.add('hidden');
      container.classList.remove('hidden');

      if (clientId !== lastGoogleClientId) {
        lastGoogleClientId = clientId;
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            use_fedcm_for_prompt: false,
            callback: async (response) => {
              try {
                const payload = await apiRequest('/api/auth/google', {
                  method: 'POST',
                  body: { credential: response.credential }
                });
                store.hydrateFromServer(payload);
                if (store.state.hasCompletedOnboarding && !store.state.roadmap) {
                  try {
                    const rm = await apiRequest('/api/roadmap');
                    if (rm.roadmap) store.setRoadmap(payload.profile?.learningDomain || 'custom', rm.roadmap);
                  } catch {}
                }
                const authOverlay = document.getElementById('auth-overlay');
                if (authOverlay) authOverlay.classList.remove('active');
                showToast(`Signed in as ${payload.user.name}`, 'success');
              } catch (err) {
                showToast(err.message || 'Google Sign-In failed.', 'error');
              }
            }
          });
        } catch (e) {
          console.error('Failed to initialize Google accounts client ID', e);
        }
      }

      const renderKey = `${clientId}:${theme}`;
      if (renderKey !== lastGoogleRenderKey) {
        lastGoogleRenderKey = renderKey;
        container.innerHTML = '';
        try {
          window.google.accounts.id.renderButton(
            container,
            {
              theme: theme === 'dark' ? 'filled_black' : 'outline',
              size: 'large',
              width: mockGoogleBtn.offsetWidth || 300,
              text: 'signup_with'
            }
          );
        } catch (err) {
          console.error('Failed to render Google button', err);
        }
      }
    } else {
      mockGoogleBtn.classList.remove('hidden');
      container.classList.add('hidden');
    }
  };

  const checkGoogleLoaded = () => {
    const state = store.loadFromStorage();
    if (state.settings.googleClientId) {
      if (window.google) {
        initGoogleSignIn(state.settings.googleClientId, state.theme);
      } else {
        setTimeout(checkGoogleLoaded, 500);
      }
    }
  };

  // 1. Initialize Icons
  lucide.createIcons();

  // 2. Initialize Components
  const dashboard = new DashboardComponent();
  const chat = new ChatComponent();
  const roadmap = new RoadmapComponent();
  const profile = new ProfileComponent();
  const settings = new SettingsComponent();
  const resources = new ResourcesComponent();
  const workspace = new WorkspaceComponent();
  const analytics = new AnalyticsComponent();
  const admin = new AdminComponent();

  // 3. Sync AI Engine with stored configurations (preserve existing session on reload)
  const initialState = store.loadFromStorage();
  aiEngine.updateSettings(initialState.settings.engine, initialState.settings.groqKey, initialState.settings.groqModel);

  // Set initial tab from URL path if logged in
  const getTabFromPath = () => {
    const path = window.location.pathname.replace(/^\/+/g, '');
    const validTabs = Object.keys(TAB_META);
    return validTabs.includes(path) ? path : 'dashboard';
  };

  const initialTab = getTabFromPath();
  if (initialTab && initialState.isLoggedIn && initialState.hasCompletedOnboarding) {
    store.state.currentTab = initialTab;
  }

  // 4. Onboarding wizard step counter
  let onboardingStep = 1;

  // 5. Subscribe to state updates (UI Reactive bindings)
  store.subscribe((state) => {
    // A. View Router (Landing vs Onboarding vs Workspace)
    const landingView = document.getElementById('landing-view');
    const onboardingOverlay = document.getElementById('onboarding-overlay');
    const workspaceView = document.getElementById('workspace-view');

    if (!state.isLoggedIn) {
      landingView.classList.remove('hidden');
      onboardingOverlay.classList.add('hidden');
      workspaceView.classList.add('hidden');
    } else if (state.isLoggedIn && !state.hasCompletedOnboarding) {
      landingView.classList.add('hidden');
      onboardingOverlay.classList.remove('hidden');
      workspaceView.classList.add('hidden');
      syncOnboardingStepView();
    } else {
      landingView.classList.add('hidden');
      onboardingOverlay.classList.add('hidden');
      workspaceView.classList.remove('hidden');
    }

    // B. Handle tab panel activation (Workspace sidebar)
    if (state.isLoggedIn && state.hasCompletedOnboarding) {
      const tabs = Object.keys(TAB_META);
      tabs.forEach(tab => {
        const panel = document.getElementById(`${tab}-panel`);
        const btn = document.getElementById(`btn-tab-${tab}`);
        if (panel && btn) {
          if (state.currentTab === tab) {
            panel.classList.add('active');
            btn.classList.add('active');
          } else {
            panel.classList.remove('active');
            btn.classList.remove('active');
          }
        }
      });

      // Toggle Admin nav visibility based on role
      const adminNavBtn = document.getElementById('btn-tab-admin');
      if (adminNavBtn) {
        if (state.userSession?.role === 'admin') {
          adminNavBtn.classList.remove('hidden');
        } else {
          adminNavBtn.classList.add('hidden');
        }
      }

      // Update Page Header Titles & Subtitles dynamically
      const titleEl = document.getElementById('page-title');
      const subtitleEl = document.getElementById('page-subtitle');
      const meta = TAB_META[state.currentTab] || TAB_META.dashboard;
      if (titleEl && subtitleEl) {
        titleEl.textContent = meta.title;
        subtitleEl.textContent = meta.subtitle;
      }

      // Update Header Active Path Title Tag
      const headerPathVal = document.getElementById('header-active-path');
      if (headerPathVal) {
        headerPathVal.textContent = state.roadmap ? state.roadmap.name : 'Not Started';
      }

      // Update Sidebar & Profile Avatars safely
      const badgeName = document.getElementById('badge-user-name');
      const badgeLevel = document.getElementById('badge-user-level');
      const avatarBadge = document.getElementById('sidebar-avatar');
      const profileAvatarLarge = document.getElementById('profile-avatar-large');
      
      if (badgeName) badgeName.textContent = state.profile.name;
      if (badgeLevel) badgeLevel.textContent = state.profile.level;

      const renderAvatar = (el) => {
        if (!el || !state.profile.name) return;
        if (state.userSession && state.userSession.avatarUrl) {
          el.innerHTML = '';
          const img = document.createElement('img');
          img.src = state.userSession.avatarUrl;
          img.alt = state.profile.name;
          img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover;';
          el.appendChild(img);
        } else {
          const initials = state.profile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
          el.textContent = initials || 'AP';
        }
      };

      renderAvatar(avatarBadge);
      renderAvatar(profileAvatarLarge);
    }

    // C. Apply active theme (dark / light)
    document.documentElement.setAttribute('data-theme', state.theme);
    const themeToggleBtn = document.getElementById('header-theme-toggle');
    if (themeToggleBtn) {
      themeToggleBtn.innerHTML = `<i data-lucide="${state.theme === 'dark' ? 'sun' : 'moon'}"></i>`;
      lucide.createIcons();
    }

    // Sync AI Engine settings
    aiEngine.updateSettings(state.settings.engine, state.settings.groqKey, state.settings.groqModel);

    // Trigger individual component renders
    if (landing) landing.render(state);
    dashboard.render(state);
    chat.render(state);
    roadmap.render(state);
    profile.render(state);
    settings.render(state);
    resources.render(state);
    workspace.render(state);
    analytics.render(state);
    admin.render(state);

    // Dynamic Google Sign-In setup
    initGoogleSignIn(state.settings.googleClientId, state.theme);

    // E. Update browser URL path based on current state
    let targetPath = '/';
    if (state.isLoggedIn) {
      if (!state.hasCompletedOnboarding) {
        targetPath = '/onboarding';
      } else {
        targetPath = '/' + state.currentTab;
      }
    }
    if (window.location.pathname !== targetPath) {
      history.pushState(null, '', targetPath);
    }
  });

  // 6. Landing & Authentication Click Handlers
  const landingGetStarted = document.getElementById('landing-btn-get-started');
  const landingLogin = document.getElementById('landing-btn-login');
  const authOverlay = document.getElementById('auth-overlay');
  const authClose = document.getElementById('auth-close-btn');
  const authTabLogin = document.getElementById('auth-tab-btn-login');
  const authTabSignup = document.getElementById('auth-tab-btn-signup');
  const authTabsBar = document.getElementById('auth-tabs-bar');
  const authForm = document.getElementById('auth-form');
  const authForgotForm = document.getElementById('auth-forgot-form');
  const authResetForm = document.getElementById('auth-reset-form');
  const signupNameGroup = document.getElementById('signup-name-group');
  const signupConfirmGroup = document.getElementById('signup-confirm-group');
  const authSubmitBtn = document.getElementById('auth-submit-btn');
  const authGoogleBtn = document.getElementById('auth-google-btn');
  const authErrorMsg = document.getElementById('auth-error-msg');
  const authSuccessMsg = document.getElementById('auth-success-msg');

  let authMode = 'login'; // 'login' | 'signup'

  const clearAuthMessages = () => {
    if (authErrorMsg) { authErrorMsg.textContent = ''; authErrorMsg.classList.add('hidden'); }
    if (authSuccessMsg) { authSuccessMsg.textContent = ''; authSuccessMsg.classList.add('hidden'); }
  };

  const showAuthError = (msg) => {
    if (authSuccessMsg) authSuccessMsg.classList.add('hidden');
    if (authErrorMsg) { authErrorMsg.textContent = msg; authErrorMsg.classList.remove('hidden'); }
  };

  const showAuthSuccess = (msg) => {
    if (authErrorMsg) authErrorMsg.classList.add('hidden');
    if (authSuccessMsg) { authSuccessMsg.textContent = msg; authSuccessMsg.classList.remove('hidden'); }
  };

  const showAuthSubform = (which) => {
    clearAuthMessages();
    if (authForm) authForm.classList.toggle('hidden', which !== 'main');
    if (authTabsBar) authTabsBar.classList.toggle('hidden', which !== 'main');
    if (authForgotForm) authForgotForm.classList.toggle('hidden', which !== 'forgot');
    if (authResetForm) authResetForm.classList.toggle('hidden', which !== 'reset');
  };

  const openAuth = (mode) => {
    authMode = mode;
    showAuthSubform('main');
    if (authOverlay) authOverlay.classList.add('active');
    const pwInput = document.getElementById('auth-password');
    if (pwInput) pwInput.type = 'password';
    if (mode === 'signup') {
      if (authTabSignup) authTabSignup.classList.add('active');
      if (authTabLogin) authTabLogin.classList.remove('active');
      if (signupNameGroup) signupNameGroup.classList.remove('hidden');
      if (signupConfirmGroup) signupConfirmGroup.classList.remove('hidden');
      if (authSubmitBtn) authSubmitBtn.textContent = 'Create account';
    } else {
      if (authTabLogin) authTabLogin.classList.add('active');
      if (authTabSignup) authTabSignup.classList.remove('active');
      if (signupNameGroup) signupNameGroup.classList.add('hidden');
      if (signupConfirmGroup) signupConfirmGroup.classList.add('hidden');
      if (authSubmitBtn) authSubmitBtn.textContent = 'Sign in';
    }
  };

  // Password visibility toggle in auth modal
  const authTogglePw = document.getElementById('auth-toggle-pw');
  if (authTogglePw) {
    authTogglePw.addEventListener('click', () => {
      const pwInput = document.getElementById('auth-password');
      if (!pwInput) return;
      const isPass = pwInput.type === 'password';
      pwInput.type = isPass ? 'text' : 'password';
      const icon = authTogglePw.querySelector('i');
      if (icon) {
        icon.setAttribute('data-lucide', isPass ? 'eye-off' : 'eye');
        lucide.createIcons();
      }
    });
  }

  // Sign out button inside onboarding topbar
  const onboardingLogoutBtn = document.getElementById('onboarding-logout-btn');
  if (onboardingLogoutBtn) {
    onboardingLogoutBtn.addEventListener('click', async () => {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch {}
      store.logout();
      showToast('Signed out.', 'info');
    });
  }

  const landing = new LandingComponent(openAuth);

  if (landingGetStarted) landingGetStarted.addEventListener('click', () => openAuth('signup'));
  if (landingLogin) landingLogin.addEventListener('click', () => openAuth('login'));
  
  const landingLoginNav = document.getElementById('landing-btn-login-nav');
  if (landingLoginNav) {
    landingLoginNav.addEventListener('click', () => openAuth('login'));
  }
  
  if (authClose) {
    authClose.addEventListener('click', () => {
      if (authOverlay) authOverlay.classList.remove('active');
    });
  }
  
  if (authTabLogin) authTabLogin.addEventListener('click', () => openAuth('login'));
  if (authTabSignup) authTabSignup.addEventListener('click', () => openAuth('signup'));

  const forgotLink = document.getElementById('auth-forgot-link');
  const backToLoginBtn = document.getElementById('auth-back-to-login');
  const resetBackBtn = document.getElementById('auth-reset-back-login');

  if (forgotLink) forgotLink.addEventListener('click', () => showAuthSubform('forgot'));
  if (backToLoginBtn) backToLoginBtn.addEventListener('click', () => openAuth('login'));
  if (resetBackBtn) resetBackBtn.addEventListener('click', () => openAuth('login'));

  // Real Backend Auth Submit logic
  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthMessages();
      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const name = document.getElementById('auth-name')?.value?.trim() || email.split('@')[0];

      if (authMode === 'signup') {
        const confirmPass = document.getElementById('auth-confirm-password').value;
        if (password !== confirmPass) {
          showAuthError('Passwords do not match.');
          return;
        }
      }

      if (authSubmitBtn) authSubmitBtn.disabled = true;
      try {
        const endpoint = authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
        const payload = await apiRequest(endpoint, {
          method: 'POST',
          body: authMode === 'signup' ? { email, password, name } : { email, password }
        });

        store.hydrateFromServer(payload);
        if (store.state.hasCompletedOnboarding && !store.state.roadmap) {
          try {
            const rm = await apiRequest('/api/roadmap');
            if (rm.roadmap) store.setRoadmap(payload.profile?.learningDomain || 'custom', rm.roadmap);
          } catch {}
        } else if (payload.profile?.onboardingStep && !store.state.hasCompletedOnboarding) {
          onboardingStep = payload.profile.onboardingStep;
          hydrateOnboardingInputs(payload.profile.onboardingDraft || {});
        }
        if (authOverlay) authOverlay.classList.remove('active');
        authForm.reset();
        showToast(authMode === 'signup' ? 'Account created!' : `Welcome back, ${payload.user.name}`, 'success');
      } catch (err) {
        showAuthError(err.message || 'Authentication failed.');
      } finally {
        if (authSubmitBtn) authSubmitBtn.disabled = false;
      }
    });
  }

  // Forgot Password Submit
  if (authForgotForm) {
    authForgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthMessages();
      const email = document.getElementById('forgot-email').value.trim();
      try {
        const res = await apiRequest('/api/auth/forgot-password', {
          method: 'POST',
          body: { email }
        });
        showAuthSubform('reset');
        if (res.devResetToken) {
          const tokenInput = document.getElementById('reset-token-input');
          if (tokenInput) tokenInput.value = res.devResetToken;
        }
        showAuthSuccess(res.message);
      } catch (err) {
        showAuthError(err.message);
      }
    });
  }

  // Reset Password Submit
  if (authResetForm) {
    authResetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthMessages();
      const token = document.getElementById('reset-token-input').value.trim();
      const newPassword = document.getElementById('reset-new-password').value;
      try {
        const res = await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: { token, newPassword }
        });
        openAuth('login');
        showAuthSuccess(res.message);
      } catch (err) {
        showAuthError(err.message);
      }
    });
  }

  // Google OAuth button fallback when GIS client ID is not loaded
  if (authGoogleBtn) {
    authGoogleBtn.addEventListener('click', () => {
      showAuthError('Google Sign-In requires a configured Google OAuth Client ID in Settings.');
    });
  }

  // 7. 5-Step Intelligent Onboarding Wizard Logic
  const onboardingNextBtn = document.getElementById('onboarding-next-btn');
  const onboardingPrevBtn = document.getElementById('onboarding-prev-btn');
  const onboardingSaveStatus = document.getElementById('onboarding-save-status');
  const assessmentContainer = document.getElementById('onboarding-assessment-container');
  let diagnosticQuestions = [];

  const collectOnboardingDraft = () => ({
    learningDomain: document.getElementById('onboarding-track')?.value || 'frontend',
    targetCareer: document.getElementById('onboarding-target-career')?.value.trim() || 'Full Stack Software Engineer',
    interests: (document.getElementById('onboarding-interests')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    desiredOutcome: document.getElementById('onboarding-outcome')?.value.trim() || '',
    experienceLevel: document.getElementById('onboarding-level')?.value || 'Beginner',
    existingSkills: (document.getElementById('onboarding-history')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    programmingLanguages: (document.getElementById('onboarding-languages')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    tools: (document.getElementById('onboarding-tools')?.value || '').split(',').map(s => s.trim()).filter(Boolean),
    previousProjects: document.getElementById('onboarding-projects')?.value.trim() || '',
    weeklyHours: document.getElementById('onboarding-commitment')?.value || '5-10',
    learningStyle: document.getElementById('onboarding-style')?.value || 'practical',
    pace: document.getElementById('onboarding-pace')?.value || 'standard',
    courseVsProject: document.getElementById('onboarding-course-vs-project')?.value || 'balanced',
    preferredLanguage: document.getElementById('onboarding-pref-lang')?.value.trim() || 'English',
    targetTimeframe: document.getElementById('onboarding-timeframe')?.value || '6 months',
    shortTermGoals: document.getElementById('onboarding-short-goals')?.value.trim() || '',
    longTermGoals: document.getElementById('onboarding-long-goals')?.value.trim() || '',
    specialization: document.getElementById('onboarding-specialization')?.value.trim() || ''
  });

  const hydrateOnboardingInputs = (draft = {}) => {
    if (!draft || typeof draft !== 'object') return;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null && val !== '') el.value = val;
    };
    setVal('onboarding-track', draft.learningDomain);
    setVal('onboarding-target-career', draft.targetCareer);
    if (Array.isArray(draft.interests) && draft.interests.length) setVal('onboarding-interests', draft.interests.join(', '));
    setVal('onboarding-outcome', draft.desiredOutcome);
    setVal('onboarding-level', draft.experienceLevel);
    if (Array.isArray(draft.existingSkills) && draft.existingSkills.length) setVal('onboarding-history', draft.existingSkills.join(', '));
    if (Array.isArray(draft.programmingLanguages) && draft.programmingLanguages.length) setVal('onboarding-languages', draft.programmingLanguages.join(', '));
    if (Array.isArray(draft.tools) && draft.tools.length) setVal('onboarding-tools', draft.tools.join(', '));
    setVal('onboarding-projects', draft.previousProjects);
    setVal('onboarding-commitment', draft.weeklyHours);
    setVal('onboarding-style', draft.learningStyle);
    setVal('onboarding-pace', draft.pace);
    setVal('onboarding-course-vs-project', draft.courseVsProject);
    setVal('onboarding-pref-lang', draft.preferredLanguage);
    setVal('onboarding-timeframe', draft.targetTimeframe);
    setVal('onboarding-short-goals', draft.shortTermGoals);
    setVal('onboarding-long-goals', draft.longTermGoals);
    setVal('onboarding-specialization', draft.specialization);
  };

  const loadStep5DiagnosticQuestions = async () => {
    if (!assessmentContainer) return;
    assessmentContainer.innerHTML = '<p style="font-size:0.85rem;color:var(--ds-text-muted);">Generating diagnostic assessment...</p>';
    try {
      const draft = collectOnboardingDraft();
      const res = await apiRequest('/api/onboarding/assessment/questions', {
        method: 'POST',
        body: { targetCareer: draft.targetCareer, learningDomain: draft.learningDomain }
      });
      diagnosticQuestions = res.questions || [];
      assessmentContainer.innerHTML = diagnosticQuestions.map((q, idx) => `
        <div class="ds-card" style="padding: 14px; background: var(--ds-bg-subtle);">
          <div style="font-size: 0.72rem; text-transform: uppercase; color: var(--ds-accent); font-weight: 600; margin-bottom: 4px;">Q${idx + 1} • ${q.topic}</div>
          <div style="font-size: 0.88rem; font-weight: 500; margin-bottom: 10px;">${q.question}</div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            ${q.options.map((opt, optIdx) => `
              <label style="display: flex; align-items: center; gap: 8px; font-size: 0.82rem; cursor: pointer; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--ds-border);">
                <input type="radio" name="diag-q-${q.id}" value="${optIdx}" style="width: auto;">
                <span>${opt}</span>
              </label>
            `).join('')}
          </div>
        </div>
      `).join('');
    } catch (err) {
      assessmentContainer.innerHTML = `<p style="color:var(--ds-danger);font-size:0.85rem;">Failed to load diagnostic questions: ${err.message}</p>`;
    }
  };

  const saveOnboardingProgress = async (step) => {
    try {
      if (onboardingSaveStatus) onboardingSaveStatus.textContent = 'Saving...';
      await apiRequest('/api/onboarding/step', {
        method: 'PUT',
        body: { step, draft: collectOnboardingDraft() }
      });
      if (onboardingSaveStatus) onboardingSaveStatus.textContent = 'Progress saved';
    } catch {
      if (onboardingSaveStatus) onboardingSaveStatus.textContent = 'Save pending';
    }
  };

  const syncOnboardingStepView = () => {
    document.querySelectorAll('.onboarding-step-pane').forEach(pane => pane.classList.remove('active'));
    const activePane = document.querySelector(`.onboarding-step-pane[data-step="${onboardingStep}"]`);
    if (activePane) activePane.classList.add('active');

    document.querySelectorAll('.step-indicator').forEach(indicator => {
      const step = parseInt(indicator.getAttribute('data-step'), 10);
      indicator.className = 'step-indicator';
      if (step === onboardingStep) indicator.classList.add('active');
      else if (step < onboardingStep) indicator.classList.add('completed');
    });

    document.querySelectorAll('.step-line').forEach((line, idx) => {
      if (idx < onboardingStep - 1) line.classList.add('completed');
      else line.classList.remove('completed');
    });

    if (onboardingPrevBtn) onboardingPrevBtn.classList.toggle('hidden', onboardingStep === 1);

    if (onboardingNextBtn) {
      if (onboardingStep === 5) {
        onboardingNextBtn.innerHTML = `Complete Assessment &amp; Build Path <i data-lucide="sparkles"></i>`;
      } else {
        onboardingNextBtn.innerHTML = `Next <i data-lucide="arrow-right"></i>`;
      }
    }
    lucide.createIcons();
  };

  if (onboardingNextBtn) {
    onboardingNextBtn.addEventListener('click', async () => {
      if (onboardingStep < 5) {
        onboardingStep++;
        syncOnboardingStepView();
        saveOnboardingProgress(onboardingStep);
        if (onboardingStep === 5) {
          await loadStep5DiagnosticQuestions();
        }
      } else {
        await handleOnboardingSubmit();
      }
    });
  }

  if (onboardingPrevBtn) {
    onboardingPrevBtn.addEventListener('click', () => {
      if (onboardingStep > 1) {
        onboardingStep--;
        syncOnboardingStepView();
        saveOnboardingProgress(onboardingStep);
      }
    });
  }

  const handleOnboardingSubmit = async () => {
    const draft = collectOnboardingDraft();
    const answers = diagnosticQuestions.map(q => {
      const checked = document.querySelector(`input[name="diag-q-${q.id}"]:checked`);
      return {
        questionId: q.id,
        selectedOption: checked ? parseInt(checked.value, 10) : -1
      };
    });

    if (onboardingNextBtn) onboardingNextBtn.disabled = true;
    try {
      const result = await apiRequest('/api/onboarding/complete', {
        method: 'POST',
        body: { draft, answers }
      });

      const determinedLevel = result.assessment?.determinedLevel || draft.experienceLevel;
      const trackId = draft.learningDomain || 'frontend';
      const genRes = await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: {
          domain: trackId,
          level: determinedLevel,
          pace: draft.pace || 'standard',
          careerGoal: draft.targetCareer
        }
      });
      const trackCopy = genRes.roadmap || JSON.parse(JSON.stringify(TRACKS[trackId] || TRACKS.frontend));

      const profileData = {
        name: store.loadFromStorage().profile.name || 'Learner',
        level: determinedLevel,
        commitment: draft.weeklyHours,
        style: draft.learningStyle,
        interests: draft.interests,
        history: draft.existingSkills.join(', '),
        targetCareer: draft.targetCareer,
        targetTimeframe: draft.targetTimeframe
      };

      store.completeOnboarding(profileData, trackId, trackCopy);

      const strengths = result.assessment?.strengths || [];
      const weaknesses = result.assessment?.weaknesses || [];
      store.addChatMessage('bot', `### Onboarding & Diagnostic Assessment Complete!

Hi **${profileData.name}**, you scored **${result.assessment?.score}/${result.assessment?.totalQuestions}** on the diagnostic check. Your starting level is calibrated to **${determinedLevel}**.
* **Verified Strengths**: ${strengths.length ? strengths.join(', ') : 'Foundational starting point'}
* **Targeted Gaps**: ${weaknesses.length ? weaknesses.join(', ') : 'Ready for advanced mastery'}
* **Weekly Commitment**: ${profileData.commitment} hours/week (${draft.targetTimeframe})

Your personalized **${trackCopy.name}** roadmap is ready in the **Roadmap** tab.`);

      onboardingStep = 1;
      store.setTab('dashboard');
      showToast('Onboarding complete! Roadmap generated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to complete onboarding.', 'error');
    } finally {
      if (onboardingNextBtn) onboardingNextBtn.disabled = false;
    }
  };

  // 8. Navigation Menu click bindings & Mobile Drawer
  const sidebarEl = document.getElementById('workspace-sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const mobileMenuBtn = document.getElementById('workspace-mobile-menu-btn');
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  const appLayoutEl = document.getElementById('app-container');

  if (appLayoutEl && localStorage.getItem('aetherpath_sidebar_collapsed') === '1') {
    appLayoutEl.classList.add('sidebar-collapsed');
  }
  if (collapseBtn && appLayoutEl) {
    collapseBtn.addEventListener('click', () => {
      const collapsed = appLayoutEl.classList.toggle('sidebar-collapsed');
      try { localStorage.setItem('aetherpath_sidebar_collapsed', collapsed ? '1' : '0'); } catch {}
    });
  }

  const closeMobileSidebar = () => {
    if (sidebarEl) sidebarEl.classList.remove('mobile-open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
  };

  if (mobileMenuBtn && sidebarEl) {
    mobileMenuBtn.addEventListener('click', () => {
      sidebarEl.classList.toggle('mobile-open');
      if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active');
    });
  }
  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener('click', closeMobileSidebar);
  }

  document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      store.setTab(tab);
      closeMobileSidebar();
    });
  });

  // Workspace empty-state shortcut
  const wsGoRoadmapBtn = document.getElementById('workspace-go-roadmap-btn');
  if (wsGoRoadmapBtn) {
    wsGoRoadmapBtn.addEventListener('click', () => store.setTab('roadmap'));
  }

  // Notifications popover toggle
  const notifBtn = document.getElementById('header-notifications-btn');
  const notifPopover = document.getElementById('notifications-popover');
  const notifClearBtn = document.getElementById('notifications-clear-btn');
  const notifList = document.getElementById('notifications-list');

  if (notifBtn && notifPopover) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifPopover.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!notifPopover.classList.contains('hidden') && !notifPopover.contains(e.target) && e.target !== notifBtn) {
        notifPopover.classList.add('hidden');
      }
    });
  }
  if (notifClearBtn && notifList) {
    notifClearBtn.addEventListener('click', () => {
      notifList.innerHTML = '<div class="notification-item" style="text-align:center;">No new notifications.</div>';
    });
  }

  // Logout click binding
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch {}
      store.logout();
      closeMobileSidebar();
      showToast('Signed out of AetherPath.', 'info');
    });
  }

  // 9. Header Theme Toggle click binding
  const themeToggleBtn = document.getElementById('header-theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      store.toggleTheme();
    });
  }

  // 10. Initial render trigger & server session hydration
  store.notify();
  apiRequest('/api/auth/me')
    .then(async payload => {
      store.hydrateFromServer(payload);
      const effectiveCompleted = store.state.hasCompletedOnboarding;
      if (!effectiveCompleted) {
        if (payload.profile?.onboardingStep) {
          onboardingStep = payload.profile.onboardingStep;
          hydrateOnboardingInputs(payload.profile.onboardingDraft || {});
          syncOnboardingStepView();
          if (onboardingStep === 5) loadStep5DiagnosticQuestions();
        }
      } else if (!store.state.roadmap) {
        try {
          const rm = await apiRequest('/api/roadmap');
          if (rm.roadmap) {
            store.setRoadmap(payload.profile?.learningDomain || store.state.activeTrackId || 'custom', rm.roadmap);
          }
        } catch {}
      }
    })
    .catch(err => {
      if (err?.status === 401 && store.state.isLoggedIn) {
        store.logout();
      }
    });

  // Listen for browser back/forward navigation
  window.addEventListener('popstate', () => {
    const tab = getTabFromPath();
    const state = store.loadFromStorage();
    if (state.isLoggedIn && state.hasCompletedOnboarding && state.currentTab !== tab) {
      store.setTab(tab);
    }
  });

  // Check and run Google Sign-In if library loads late
  checkGoogleLoaded();
});
