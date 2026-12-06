/* ==========================================
   AETHERPATH INTERACTIVE COURSE WORKSPACE
   Students can read structured lessons, run
   live HTML/CSS/JS sandboxes, check mini-quizzes,
   track chapter completion, and learn inside
   the website itself.
   ========================================== */

import { store } from '../state.js';
import { apiRequest } from '../services/api.js';
import { showToast } from '../utils/toast.js';
import { getCourseCurriculum } from '../curriculum/courseContent.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PROGRESS_STORAGE_KEY = 'aetherpath_ws_progress_v1';

function loadLocalProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveLocalProgress(data) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export class WorkspaceComponent {
  constructor() {
    this.panel = document.getElementById('workspace-panel');
    this.lastLoadedModuleId = null;
    this.moduleExtras = { quiz: [], submissions: [], attempts: [] };
    this.activeChapterByModule = {};
    this.sandboxCodeByKey = {};
    this.miniCheckFeedback = {};
    this.quizFeedback = null;
  }

  getOrderedModules(roadmap) {
    if (!roadmap || !Array.isArray(roadmap.phases)) return [];
    const list = [];
    roadmap.phases.forEach(phase => {
      (phase.nodes || []).forEach(node => {
        list.push({ ...node, phaseName: phase.name, phaseObjectives: phase.objectives || [] });
      });
    });
    return list;
  }

  async loadModuleExtras(moduleId) {
    try {
      const data = await apiRequest(`/api/workspace/module/${encodeURIComponent(moduleId)}`);
      this.moduleExtras = data;
      this.lastLoadedModuleId = moduleId;
      this.render(store.state);
    } catch {
      this.moduleExtras = { quiz: [], submissions: [], attempts: [] };
    }
  }

  render(state) {
    if (!this.panel) return;
    if (!state.isLoggedIn || !state.hasCompletedOnboarding || state.currentTab !== 'workspace') return;

    const modules = this.getOrderedModules(state.roadmap);
    if (modules.length === 0) {
      this.panel.innerHTML = `
        <div class="ds-card shell-empty-state">
          <div class="shell-empty-icon"><i data-lucide="book-open"></i></div>
          <h2>No Active Roadmap</h2>
          <p class="lp-lead" style="font-size: 0.9rem;">Generate a roadmap first to unlock your in-app courses, interactive sandboxes, quizzes, and project submissions.</p>
          <button type="button" class="ds-btn ds-btn-primary" id="ws-empty-go-roadmap">Open Roadmap</button>
        </div>
      `;
      document.getElementById('ws-empty-go-roadmap')?.addEventListener('click', () => store.setTab('roadmap'));
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    let activeMod = modules.find(m => m.id === state.activeModuleId)
      || modules.find(m => m.status === 'unlocked')
      || modules[0];

    const currentIdx = modules.findIndex(m => m.id === activeMod.id);
    const prevMod = currentIdx > 0 ? modules[currentIdx - 1] : null;
    const nextMod = currentIdx < modules.length - 1 ? modules[currentIdx + 1] : null;

    if (state.roadmap?.id && this.lastLoadedModuleId !== activeMod.id) {
      this.lastLoadedModuleId = activeMod.id;
      this.quizFeedback = null;
      this.loadModuleExtras(activeMod.id);
    }

    const curriculum = getCourseCurriculum(activeMod);
    const chapters = curriculum.chapters || [];
    const activeChapterId = this.activeChapterByModule[activeMod.id] || chapters[0]?.id;
    const activeChapterIdx = Math.max(0, chapters.findIndex(c => c.id === activeChapterId));
    const activeChapter = chapters[activeChapterIdx] || chapters[0];

    const allProgress = loadLocalProgress();
    const modProgress = allProgress[activeMod.id] || { completedChapters: [], completedTasks: [] };
    const completedChaptersSet = new Set(modProgress.completedChapters || []);
    const completedTasksSet = new Set(modProgress.completedTasks || []);
    const chapterPct = chapters.length > 0 ? Math.round((completedChaptersSet.size / chapters.length) * 100) : 0;

    const sandboxKey = `${activeMod.id}:${activeChapter?.id || 'ch'}`;
    const currentStarter = activeChapter?.playground?.starterCode || '';
    if (activeChapter?.playground && this.sandboxCodeByKey[sandboxKey] === undefined) {
      this.sandboxCodeByKey[sandboxKey] = currentStarter;
    }
    const sandboxCode = this.sandboxCodeByKey[sandboxKey] || '';

    const resourcesHtml = (activeMod.resources || []).length > 0
      ? activeMod.resources.map(r => {
          const safeUrl = /^https?:\/\//i.test(r.url) ? r.url : '#';
          return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-secondary ds-btn-sm" style="justify-content: flex-start;">
            <i data-lucide="external-link" style="width: 14px; height: 14px;"></i> ${escapeHtml(r.title)}
          </a>`;
        }).join('')
      : `<p style="font-size: 0.82rem; color: var(--ds-text-muted);">All core lessons for this module are built right into this workspace.</p>`;

    const tasks = activeMod.practicalTasks || [];
    const quizHtml = (this.moduleExtras.quiz || []).length > 0
      ? this.moduleExtras.quiz.map((q, idx) => `
          <div class="ds-card" style="padding: 12px; background: var(--ds-bg-subtle);">
            <div style="font-size: 0.84rem; font-weight: 500; margin-bottom: 8px;">${idx + 1}. ${escapeHtml(q.question)}</div>
            <div style="display: flex; flex-direction: column; gap: 6px;">
              ${q.options.map((opt, oIdx) => `
                <label style="display: flex; align-items: center; gap: 8px; font-size: 0.8rem; cursor: pointer;">
                  <input type="radio" name="ws-quiz-${escapeHtml(q.id)}" value="${oIdx}" style="width: auto;">
                  <span>${escapeHtml(opt)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        `).join('')
      : `<p style="font-size: 0.82rem; color: var(--ds-text-muted);">Loading module quiz...</p>`;

    const subs = this.moduleExtras.submissions || [];
    const miniCheckState = this.miniCheckFeedback[sandboxKey];

    this.panel.innerHTML = `
      <div class="ws-course-shell">
        <!-- Top Course Switcher & Progress Bar -->
        <div class="ds-card ws-syllabus-bar">
          <div class="ws-syllabus-top">
            <div class="ws-course-select-wrap">
              <label for="ws-course-select" class="ws-mini-label">Active Course</label>
              <select id="ws-course-select" class="ds-input ws-course-select">
                ${modules.map((m, idx) => `
                  <option value="${escapeHtml(m.id)}" ${m.id === activeMod.id ? 'selected' : ''} ${m.status === 'locked' ? 'disabled' : ''}>
                    ${idx + 1}. ${escapeHtml(m.name)} (${m.status === 'completed' ? 'Completed' : m.status === 'locked' ? 'Locked' : 'In Progress'})
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="ws-progress-wrap">
              <div class="ws-progress-meta">
                <span>${escapeHtml(curriculum.badge)}</span>
                <strong>${completedChaptersSet.size}/${chapters.length} Chapters (${chapterPct}%)</strong>
              </div>
              <div class="ws-progress-track">
                <div class="ws-progress-fill" style="width: ${chapterPct}%;"></div>
              </div>
            </div>
            <div class="ws-header-actions">
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-ask-tutor-btn">
                <i data-lucide="sparkles" style="width: 14px; height: 14px;"></i> Ask AI Tutor
              </button>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-bookmark-btn">
                <i data-lucide="bookmark" style="width: 14px; height: 14px;"></i> ${activeMod.bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
              <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-complete-btn" ${activeMod.status === 'locked' ? 'disabled' : ''}>
                <i data-lucide="check-circle-2" style="width: 14px; height: 14px;"></i> ${activeMod.status === 'completed' ? 'Completed' : 'Complete Course'}
              </button>
            </div>
          </div>

          <!-- Chapter Stepper Pills -->
          <div class="ws-chapter-tabs" role="tablist">
            ${chapters.map((ch, idx) => {
              const isDone = completedChaptersSet.has(ch.id);
              const isActive = ch.id === activeChapter?.id;
              return `
                <button type="button" class="ws-chapter-tab ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-chapter-id="${escapeHtml(ch.id)}">
                  <span class="ws-chapter-num">${isDone ? '✓' : idx + 1}</span>
                  <span class="ws-chapter-title">${escapeHtml(ch.title)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Main Two-Column Course Layout -->
        <div class="ws-course-grid">
          <!-- Left Column: Interactive Lesson + Live Sandbox -->
          <div class="ws-lesson-col">
            <div class="ds-card ws-lesson-card">
              <div class="ws-lesson-head">
                <div>
                  <span class="ds-badge ds-badge-accent">${escapeHtml(activeMod.phaseName)} • Chapter ${activeChapterIdx + 1} of ${chapters.length}</span>
                  <h2 style="font-size: 1.35rem; margin-top: 8px;">${escapeHtml(activeChapter?.title || activeMod.name)}</h2>
                  <div class="ws-lesson-meta">
                    <span><i data-lucide="clock" style="width: 13px; height: 13px;"></i> ${escapeHtml(activeChapter?.duration || activeMod.duration)}</span>
                    <span>• ${escapeHtml(activeMod.difficulty)}</span>
                  </div>
                </div>
                <button type="button" class="ds-btn ${completedChaptersSet.has(activeChapter?.id) ? 'ds-btn-secondary' : 'ds-btn-primary'} ds-btn-sm" id="ws-toggle-chapter-btn">
                  <i data-lucide="check" style="width: 14px; height: 14px;"></i>
                  ${completedChaptersSet.has(activeChapter?.id) ? 'Chapter Completed' : 'Mark Chapter Done'}
                </button>
              </div>

              <p class="ws-lesson-summary">${escapeHtml(activeChapter?.summary || activeMod.description)}</p>

              <!-- Concept Sections -->
              <div class="ws-concepts-list">
                ${(activeChapter?.concepts || []).map(sec => `
                  <div class="ws-concept-block">
                    <h3>${escapeHtml(sec.heading)}</h3>
                    <p>${escapeHtml(sec.body)}</p>
                    ${sec.bullets?.length ? `
                      <ul>
                        ${sec.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                      </ul>
                    ` : ''}
                  </div>
                `).join('')}
              </div>

              <!-- Interactive In-App Sandbox -->
              ${activeChapter?.playground ? `
                <div class="ws-sandbox-card">
                  <div class="ws-sandbox-header">
                    <div>
                      <span class="ws-sandbox-badge">${activeChapter.playground.mode === 'html' ? 'LIVE HTML / CSS / JS PREVIEW' : 'LIVE JAVASCRIPT RUNNER'}</span>
                      <h4>${escapeHtml(activeChapter.playground.title)}</h4>
                      <p>${escapeHtml(activeChapter.playground.prompt)}</p>
                    </div>
                    <div class="ws-sandbox-actions">
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-sandbox-reset">Reset</button>
                      <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-sandbox-run">
                        <i data-lucide="play" style="width: 14px; height: 14px;"></i> ${activeChapter.playground.mode === 'html' ? 'Run Live Preview' : 'Run Code'}
                      </button>
                    </div>
                  </div>
                  <div class="ws-sandbox-split ${activeChapter.playground.mode === 'html' ? 'split-preview' : 'split-console'}">
                    <div class="ws-sandbox-editor-wrap">
                      <div class="ws-pane-label">Code Editor (Editable)</div>
                      <textarea id="ws-sandbox-editor" class="ws-sandbox-editor" spellcheck="false" rows="12">${escapeHtml(sandboxCode)}</textarea>
                    </div>
                    <div class="ws-sandbox-output-wrap">
                      <div class="ws-pane-label">${activeChapter.playground.mode === 'html' ? 'Live Rendered Output' : 'Console Output'}</div>
                      ${activeChapter.playground.mode === 'html'
                        ? `<iframe id="ws-sandbox-iframe" class="ws-sandbox-iframe" sandbox="allow-scripts" title="Live code preview"></iframe>`
                        : `<pre id="ws-sandbox-console" class="ws-sandbox-console">Click "Run Code" to execute this lesson snippet...</pre>`
                      }
                    </div>
                  </div>
                </div>
              ` : ''}

              <!-- Chapter Mini Concept Check -->
              ${activeChapter?.miniCheck ? `
                <div class="ws-minicheck-card">
                  <div class="ws-minicheck-title">Quick Concept Check</div>
                  <div class="ws-minicheck-q">${escapeHtml(activeChapter.miniCheck.question)}</div>
                  <div class="ws-minicheck-opts">
                    ${activeChapter.miniCheck.options.map((opt, idx) => `
                      <label class="ws-minicheck-opt">
                        <input type="radio" name="ws-minicheck" value="${idx}">
                        <span>${escapeHtml(opt)}</span>
                      </label>
                    `).join('')}
                  </div>
                  <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px;">
                    <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-minicheck-btn">Check Answer</button>
                    ${miniCheckState ? `
                      <span class="ds-badge ${miniCheckState.correct ? 'ds-badge-success' : 'ds-badge-warning'}">
                        ${miniCheckState.correct ? 'Correct! ' : 'Not quite — '} ${escapeHtml(miniCheckState.explanation)}
                      </span>
                    ` : ''}
                  </div>
                </div>
              ` : ''}

              <!-- Chapter Prev/Next -->
              <div class="ws-chapter-footer">
                <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-prev-chapter" ${activeChapterIdx <= 0 ? 'disabled' : ''}>
                  <i data-lucide="chevron-left" style="width: 14px; height: 14px;"></i> Previous Chapter
                </button>
                <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-next-chapter" ${activeChapterIdx >= chapters.length - 1 ? 'disabled' : ''}>
                  Next Chapter <i data-lucide="chevron-right" style="width: 14px; height: 14px;"></i>
                </button>
              </div>
            </div>

            <!-- Knowledge Check Quiz Card -->
            <div class="ds-card" style="padding: 20px; display: flex; flex-direction: column; gap: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                <h3 style="font-size: 0.98rem;">Final Module Assessment Quiz</h3>
                ${(this.moduleExtras.attempts || [])[0] ? `<span class="ds-badge ds-badge-success">Best / Last Score: ${this.moduleExtras.attempts[0].score}/${this.moduleExtras.attempts[0].total}</span>` : ''}
              </div>
              ${quizHtml}
              ${this.quizFeedback ? `
                <div class="ds-card" style="padding: 12px; background: var(--ds-bg-subtle); border-color: ${this.quizFeedback.passed ? 'var(--ds-success)' : 'var(--ds-warning)'}; font-size: 0.82rem;">
                  <strong>Score: ${this.quizFeedback.score}/${this.quizFeedback.total} (${this.quizFeedback.passed ? 'Passed!' : 'Review explanations and try again'})</strong>
                  ${(this.quizFeedback.results || []).map(r => `
                    <div style="margin-top: 6px; color: var(--ds-text-secondary);">
                      • ${r.correct ? '✓' : '✗'} ${escapeHtml(r.explanation || '')}
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-submit-quiz-btn" style="align-self: flex-start;">Submit Module Quiz</button>
            </div>

            <!-- Prev / Next Course Navigation -->
            <div style="display: flex; justify-content: space-between; gap: 12px;">
              <button type="button" class="ds-btn ds-btn-secondary" id="ws-prev-lesson" ${!prevMod ? 'disabled' : ''}>
                <i data-lucide="arrow-left" style="width: 15px; height: 15px;"></i> Previous Course
              </button>
              <button type="button" class="ds-btn ds-btn-secondary" id="ws-next-lesson" ${!nextMod ? 'disabled' : ''}>
                Next Course <i data-lucide="arrow-right" style="width: 15px; height: 15px;"></i>
              </button>
            </div>
          </div>

          <!-- Right Column: Practice Checklist, Notes, Project & Reference Links -->
          <div class="ws-side-col">
            ${tasks.length > 0 ? `
              <div class="ds-card" style="padding: 18px; display: flex; flex-direction: column; gap: 10px;">
                <h3 style="font-size: 0.95rem;">Hands-On Practice Checklist</h3>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  ${tasks.map((t, idx) => `
                    <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 0.84rem; color: var(--ds-text-secondary); cursor: pointer;">
                      <input type="checkbox" class="ws-task-check" data-task-idx="${idx}" ${completedTasksSet.has(idx) ? 'checked' : ''} style="margin-top: 3px; width: auto;">
                      <span style="${completedTasksSet.has(idx) ? 'text-decoration: line-through; opacity: 0.7;' : ''}">${escapeHtml(t)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="ds-card" style="padding: 18px; display: flex; flex-direction: column; gap: 10px;">
              <h3 style="font-size: 0.95rem;">Personal Study Notes</h3>
              <textarea class="ds-input" id="ws-notes-input" rows="5" placeholder="Write key takeaways, code snippets, or questions...">${escapeHtml(activeMod.notes || '')}</textarea>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-save-notes-btn">Save Notes</button>
            </div>

            <div class="ds-card" style="padding: 18px; display: flex; flex-direction: column; gap: 10px;">
              <h3 style="font-size: 0.95rem;">Project Submission</h3>
              <p style="font-size: 0.78rem; color: var(--ds-text-muted);">Submit your GitHub repo & live URL as completion evidence.</p>
              <form id="ws-project-form" style="display: flex; flex-direction: column; gap: 8px;">
                <input type="url" class="ds-input" id="ws-proj-github" required placeholder="https://github.com/username/repo">
                <input type="url" class="ds-input" id="ws-proj-live" placeholder="https://your-app.vercel.app (optional)">
                <textarea class="ds-input" id="ws-proj-desc" rows="2" required placeholder="Describe what you built..."></textarea>
                <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm">Submit Project Evidence</button>
              </form>
              ${subs.length > 0 ? `
                <div style="margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--ds-border); display: flex; flex-direction: column; gap: 6px;">
                  <div style="font-size: 0.74rem; font-weight: 600; color: var(--ds-text-muted);">Submitted Evidence (${subs.length})</div>
                  ${subs.map(s => `
                    <div class="ds-card" style="padding: 8px; background: var(--ds-bg-subtle); font-size: 0.76rem;">
                      <div style="font-weight: 500; margin-bottom: 3px;">${escapeHtml(s.description)}</div>
                      <a href="${escapeHtml(s.github_url)}" target="_blank" rel="noopener noreferrer" style="color: var(--ds-accent); text-decoration: underline;">GitHub Repo</a>
                      ${s.live_url ? ` • <a href="${escapeHtml(s.live_url)}" target="_blank" rel="noopener noreferrer" style="color: var(--ds-success); text-decoration: underline;">Live App</a>` : ''}
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            <div class="ds-card" style="padding: 18px;">
              <h3 style="font-size: 0.95rem; margin-bottom: 10px;">Supplementary Reference Docs</h3>
              <div style="display: flex; flex-direction: column; gap: 8px;">${resourcesHtml}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(state, activeMod, activeChapter, activeChapterIdx, chapters, prevMod, nextMod, sandboxKey, currentStarter);
    if (window.lucide) window.lucide.createIcons();
  }

  runSandbox(mode, code) {
    if (mode === 'html') {
      const iframe = document.getElementById('ws-sandbox-iframe');
      if (iframe) {
        iframe.srcdoc = code;
      }
      return;
    }

    const consoleEl = document.getElementById('ws-sandbox-console');
    if (!consoleEl) return;
    const logs = [];
    const formatArg = (arg) => {
      if (typeof arg === 'object' && arg !== null) {
        try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
      }
      return String(arg);
    };
    const sandboxConsole = {
      log: (...args) => {
        logs.push(args.map(formatArg).join(' '));
        consoleEl.textContent = logs.join('\n') || '(no output)';
      },
      error: (...args) => {
        logs.push('ERROR: ' + args.map(formatArg).join(' '));
        consoleEl.textContent = logs.join('\n');
      }
    };

    try {
      const fn = new Function('console', code);
      fn(sandboxConsole);
      if (logs.length === 0) {
        consoleEl.textContent = 'Code executed successfully (no console.log output).';
      }
    } catch (err) {
      consoleEl.textContent = `Runtime Error: ${err.message}`;
    }
  }

  bindEvents(state, activeMod, activeChapter, activeChapterIdx, chapters, prevMod, nextMod, sandboxKey, currentStarter) {
    // Course switcher
    document.getElementById('ws-course-select')?.addEventListener('change', (e) => {
      store.state.activeModuleId = e.target.value;
      store.notify();
    });

    // Chapter tabs
    this.panel.querySelectorAll('.ws-chapter-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const chId = btn.getAttribute('data-chapter-id');
        if (chId) {
          this.activeChapterByModule[activeMod.id] = chId;
          this.render(store.state);
        }
      });
    });

    // Mark chapter done toggle
    document.getElementById('ws-toggle-chapter-btn')?.addEventListener('click', () => {
      if (!activeChapter) return;
      const all = loadLocalProgress();
      const modProg = all[activeMod.id] || { completedChapters: [], completedTasks: [] };
      const set = new Set(modProg.completedChapters || []);
      if (set.has(activeChapter.id)) {
        set.delete(activeChapter.id);
      } else {
        set.add(activeChapter.id);
      }
      modProg.completedChapters = Array.from(set);
      all[activeMod.id] = modProg;
      saveLocalProgress(all);
      this.render(store.state);
    });

    // Prev / Next chapter
    document.getElementById('ws-prev-chapter')?.addEventListener('click', () => {
      if (activeChapterIdx > 0) {
        this.activeChapterByModule[activeMod.id] = chapters[activeChapterIdx - 1].id;
        this.render(store.state);
      }
    });
    document.getElementById('ws-next-chapter')?.addEventListener('click', () => {
      if (activeChapterIdx < chapters.length - 1) {
        this.activeChapterByModule[activeMod.id] = chapters[activeChapterIdx + 1].id;
        this.render(store.state);
      }
    });

    // Sandbox editor + auto-run HTML preview on load
    const editorEl = document.getElementById('ws-sandbox-editor');
    if (editorEl && activeChapter?.playground) {
      editorEl.addEventListener('input', () => {
        this.sandboxCodeByKey[sandboxKey] = editorEl.value;
      });
      if (activeChapter.playground.mode === 'html') {
        this.runSandbox('html', editorEl.value);
      }
    }

    document.getElementById('ws-sandbox-run')?.addEventListener('click', () => {
      if (!activeChapter?.playground || !editorEl) return;
      this.sandboxCodeByKey[sandboxKey] = editorEl.value;
      this.runSandbox(activeChapter.playground.mode, editorEl.value);
    });

    document.getElementById('ws-sandbox-reset')?.addEventListener('click', () => {
      if (!activeChapter?.playground || !editorEl) return;
      this.sandboxCodeByKey[sandboxKey] = currentStarter;
      editorEl.value = currentStarter;
      if (activeChapter.playground.mode === 'html') {
        this.runSandbox('html', currentStarter);
      } else {
        const consoleEl = document.getElementById('ws-sandbox-console');
        if (consoleEl) consoleEl.textContent = 'Reset to starter code. Click "Run Code" to execute.';
      }
    });

    // Mini concept check
    document.getElementById('ws-minicheck-btn')?.addEventListener('click', () => {
      if (!activeChapter?.miniCheck) return;
      const checked = document.querySelector('input[name="ws-minicheck"]:checked');
      if (!checked) {
        showToast('Select an answer first.', 'info');
        return;
      }
      const selected = parseInt(checked.value, 10);
      const isCorrect = selected === activeChapter.miniCheck.correctIndex;
      this.miniCheckFeedback[sandboxKey] = {
        correct: isCorrect,
        explanation: activeChapter.miniCheck.explanation
      };
      if (isCorrect) {
        const all = loadLocalProgress();
        const modProg = all[activeMod.id] || { completedChapters: [], completedTasks: [] };
        const set = new Set(modProg.completedChapters || []);
        set.add(activeChapter.id);
        modProg.completedChapters = Array.from(set);
        all[activeMod.id] = modProg;
        saveLocalProgress(all);
      }
      this.render(store.state);
    });

    // Practice tasks checklist
    this.panel.querySelectorAll('.ws-task-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const idx = parseInt(cb.getAttribute('data-task-idx'), 10);
        const all = loadLocalProgress();
        const modProg = all[activeMod.id] || { completedChapters: [], completedTasks: [] };
        const set = new Set(modProg.completedTasks || []);
        if (cb.checked) set.add(idx);
        else set.delete(idx);
        modProg.completedTasks = Array.from(set);
        all[activeMod.id] = modProg;
        saveLocalProgress(all);
        this.render(store.state);
      });
    });

    // Ask AI Tutor
    document.getElementById('ws-ask-tutor-btn')?.addEventListener('click', () => {
      store.setTab('chat');
      setTimeout(() => {
        const chatInput = document.getElementById('chat-input');
        if (chatInput) {
          chatInput.value = `Explain "${activeChapter?.title || activeMod.name}" in "${activeMod.name}" with a practical example and common pitfalls.`;
          chatInput.focus();
        }
      }, 60);
    });

    // Save notes
    document.getElementById('ws-save-notes-btn')?.addEventListener('click', async () => {
      const notes = document.getElementById('ws-notes-input')?.value || '';
      try {
        await apiRequest(`/api/workspace/module/${encodeURIComponent(activeMod.id)}/notes`, {
          method: 'PUT',
          body: {
            notes,
            bookmarked: activeMod.bookmarked,
            meta: { title: activeMod.name, type: activeMod.type, phaseName: activeMod.phaseName, skills: activeMod.skills }
          }
        });
        const rmMod = store.state.roadmap?.phases?.flatMap(p => p.nodes).find(n => n.id === activeMod.id);
        if (rmMod) rmMod.notes = notes;
        store.saveToStorage();
        showToast('Study notes saved.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Bookmark
    document.getElementById('ws-bookmark-btn')?.addEventListener('click', async () => {
      const nextBookmarked = !activeMod.bookmarked;
      const notes = document.getElementById('ws-notes-input')?.value || activeMod.notes || '';
      try {
        await apiRequest(`/api/workspace/module/${encodeURIComponent(activeMod.id)}/notes`, {
          method: 'PUT',
          body: {
            notes,
            bookmarked: nextBookmarked,
            meta: { title: activeMod.name, type: activeMod.type, phaseName: activeMod.phaseName, skills: activeMod.skills }
          }
        });
        const rmMod = store.state.roadmap?.phases?.flatMap(p => p.nodes).find(n => n.id === activeMod.id);
        if (rmMod) {
          rmMod.bookmarked = nextBookmarked;
          rmMod.notes = notes;
        }
        store.notify();
        showToast(nextBookmarked ? 'Course bookmarked.' : 'Bookmark removed.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Complete course
    document.getElementById('ws-complete-btn')?.addEventListener('click', async () => {
      const nextStatus = activeMod.status === 'completed' ? 'unlocked' : 'completed';
      try {
        const res = await apiRequest(`/api/roadmap/module/${encodeURIComponent(activeMod.id)}/status`, {
          method: 'PATCH',
          body: { status: nextStatus }
        });
        if (res.roadmap) store.setRoadmap(state.activeTrackId || 'custom', res.roadmap);
        showToast(nextStatus === 'completed' ? 'Course completed! Next module unlocked.' : 'Course reopened.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Submit quiz
    document.getElementById('ws-submit-quiz-btn')?.addEventListener('click', async () => {
      const answers = (this.moduleExtras.quiz || []).map(q => {
        const checked = document.querySelector(`input[name="ws-quiz-${q.id}"]:checked`);
        return { questionId: q.id, selectedOption: checked ? parseInt(checked.value, 10) : -1 };
      });
      try {
        const res = await apiRequest(`/api/workspace/module/${encodeURIComponent(activeMod.id)}/quiz`, {
          method: 'POST',
          body: { answers }
        });
        this.quizFeedback = res;
        showToast(`Quiz scored ${res.score}/${res.total} (${res.passed ? 'Passed' : 'Try again'})`, res.passed ? 'success' : 'warning');
        this.loadModuleExtras(activeMod.id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Submit project
    document.getElementById('ws-project-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const githubUrl = document.getElementById('ws-proj-github')?.value.trim();
      const liveUrl = document.getElementById('ws-proj-live')?.value.trim();
      const description = document.getElementById('ws-proj-desc')?.value.trim();
      try {
        await apiRequest(`/api/workspace/module/${encodeURIComponent(activeMod.id)}/project`, {
          method: 'POST',
          body: { githubUrl, liveUrl, description }
        });
        showToast('Project evidence submitted!', 'success');
        this.loadModuleExtras(activeMod.id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Prev / Next course
    document.getElementById('ws-prev-lesson')?.addEventListener('click', () => {
      if (prevMod) {
        store.state.activeModuleId = prevMod.id;
        store.notify();
      }
    });
    document.getElementById('ws-next-lesson')?.addEventListener('click', () => {
      if (nextMod) {
        store.state.activeModuleId = nextMod.id;
        store.notify();
      }
    });
  }
}

export default WorkspaceComponent;
