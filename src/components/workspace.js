/* ==========================================
   AETHERPATH LEARNING WORKSPACE COMPONENT
   ========================================== */

import { store } from '../state.js';
import { apiRequest } from '../services/api.js';
import { showToast } from '../utils/toast.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class WorkspaceComponent {
  constructor() {
    this.panel = document.getElementById('workspace-panel');
    this.lastLoadedModuleId = null;
    this.moduleExtras = { quiz: [], submissions: [], attempts: [] };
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
          <p class="lp-lead" style="font-size: 0.9rem;">Generate a roadmap first to unlock your lessons, notes, quizzes, and project submissions.</p>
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
      this.loadModuleExtras(activeMod.id);
    }

    const resourcesHtml = (activeMod.resources || []).length > 0
      ? activeMod.resources.map(r => {
          const safeUrl = /^https?:\/\//i.test(r.url) ? r.url : '#';
          return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-secondary ds-btn-sm" style="justify-content: flex-start;">
            <i data-lucide="external-link" style="width: 14px; height: 14px;"></i> ${escapeHtml(r.title)}
          </a>`;
        }).join('')
      : `<p style="font-size: 0.84rem; color: var(--ds-text-muted);">No external links attached for this assessment.</p>`;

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

    this.panel.innerHTML = `
      <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; align-items: start;">
        <div style="display: flex; flex-direction: column; gap: 18px;">
          <!-- Lesson Header Card -->
          <div class="ds-card" style="padding: 22px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
              <div>
                <span class="ds-badge ds-badge-accent">${escapeHtml(activeMod.phaseName)}</span>
                <h2 style="font-size: 1.35rem; margin-top: 8px;">${escapeHtml(activeMod.name)}</h2>
                <div style="display: flex; gap: 12px; font-size: 0.78rem; color: var(--ds-text-muted); margin-top: 6px;">
                  <span>${escapeHtml(activeMod.type.toUpperCase())}</span>
                  <span>• ${escapeHtml(activeMod.duration)}</span>
                  <span>• ${escapeHtml(activeMod.difficulty)}</span>
                  <span>• Status: ${escapeHtml(activeMod.status)}</span>
                </div>
              </div>
              <div style="display: flex; gap: 8px;">
                <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-bookmark-btn">
                  <i data-lucide="bookmark" style="width: 14px; height: 14px;"></i> ${activeMod.bookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
                <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-complete-btn" ${activeMod.status === 'locked' ? 'disabled' : ''}>
                  <i data-lucide="check-circle-2" style="width: 14px; height: 14px;"></i> ${activeMod.status === 'completed' ? 'Completed' : 'Mark Complete'}
                </button>
              </div>
            </div>
            <p style="font-size: 0.9rem; color: var(--ds-text-secondary); line-height: 1.6; margin-top: 14px;">${escapeHtml(activeMod.description)}</p>
            ${tasks.length > 0 ? `
              <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--ds-border);">
                <div style="font-size: 0.78rem; font-weight: 600; text-transform: uppercase; color: var(--ds-text-muted); margin-bottom: 8px;">Practice Tasks</div>
                <ul style="margin-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 0.86rem; color: var(--ds-text-secondary);">
                  ${tasks.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
                </ul>
              </div>
            ` : ''}
          </div>

          <!-- Official Resources Card -->
          <div class="ds-card" style="padding: 20px;">
            <h3 style="font-size: 0.98rem; margin-bottom: 12px;">Official Learning Resources</h3>
            <div style="display: flex; flex-direction: column; gap: 8px;">${resourcesHtml}</div>
          </div>

          <!-- Module Quiz Card -->
          <div class="ds-card" style="padding: 20px; display: flex; flex-direction: column; gap: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <h3 style="font-size: 0.98rem;">Knowledge Check Quiz</h3>
              ${(this.moduleExtras.attempts || [])[0] ? `<span class="ds-badge ds-badge-success">Last Score: ${this.moduleExtras.attempts[0].score}/${this.moduleExtras.attempts[0].total}</span>` : ''}
            </div>
            ${quizHtml}
            <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="ws-submit-quiz-btn" style="align-self: flex-start;">Submit Quiz</button>
          </div>

          <!-- Prev / Next Navigation -->
          <div style="display: flex; justify-content: space-between; gap: 12px;">
            <button type="button" class="ds-btn ds-btn-secondary" id="ws-prev-lesson" ${!prevMod ? 'disabled' : ''}>
              <i data-lucide="arrow-left" style="width: 15px; height: 15px;"></i> Previous Lesson
            </button>
            <button type="button" class="ds-btn ds-btn-secondary" id="ws-next-lesson" ${!nextMod ? 'disabled' : ''}>
              Next Lesson <i data-lucide="arrow-right" style="width: 15px; height: 15px;"></i>
            </button>
          </div>
        </div>

        <!-- Right Column: Notes & Project Submission -->
        <div style="display: flex; flex-direction: column; gap: 18px;">
          <div class="ds-card" style="padding: 20px; display: flex; flex-direction: column; gap: 10px;">
            <h3 style="font-size: 0.98rem;">Personal Study Notes</h3>
            <textarea class="ds-input" id="ws-notes-input" rows="6" placeholder="Write key takeaways, code snippets, or questions for Aetheria...">${escapeHtml(activeMod.notes || '')}</textarea>
            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="ws-save-notes-btn">Save Notes</button>
          </div>

          <div class="ds-card" style="padding: 20px; display: flex; flex-direction: column; gap: 10px;">
            <h3 style="font-size: 0.98rem;">Project Submission</h3>
            <p style="font-size: 0.8rem; color: var(--ds-text-muted);">Submit your GitHub repository and live deployment URL as completion evidence.</p>
            <form id="ws-project-form" style="display: flex; flex-direction: column; gap: 10px;">
              <input type="url" class="ds-input" id="ws-proj-github" required placeholder="https://github.com/username/repo">
              <input type="url" class="ds-input" id="ws-proj-live" placeholder="https://your-app.vercel.app (optional)">
              <textarea class="ds-input" id="ws-proj-desc" rows="3" required placeholder="Describe what you built and key technical decisions..."></textarea>
              <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm">Submit Project Evidence</button>
            </form>
            ${subs.length > 0 ? `
              <div style="margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--ds-border); display: flex; flex-direction: column; gap: 8px;">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--ds-text-muted);">Submitted Evidence (${subs.length})</div>
                ${subs.map(s => `
                  <div class="ds-card" style="padding: 10px; background: var(--ds-bg-subtle); font-size: 0.78rem;">
                    <div style="font-weight: 500; margin-bottom: 4px;">${escapeHtml(s.description)}</div>
                    <a href="${escapeHtml(s.github_url)}" target="_blank" rel="noopener noreferrer" style="color: var(--ds-accent); text-decoration: underline;">GitHub Repo</a>
                    ${s.live_url ? ` • <a href="${escapeHtml(s.live_url)}" target="_blank" rel="noopener noreferrer" style="color: var(--ds-success); text-decoration: underline;">Live App</a>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Bind actions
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
        showToast(nextBookmarked ? 'Module bookmarked.' : 'Bookmark removed.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('ws-complete-btn')?.addEventListener('click', async () => {
      const nextStatus = activeMod.status === 'completed' ? 'unlocked' : 'completed';
      try {
        const res = await apiRequest(`/api/roadmap/module/${encodeURIComponent(activeMod.id)}/status`, {
          method: 'PATCH',
          body: { status: nextStatus }
        });
        if (res.roadmap) store.setRoadmap(state.activeTrackId || 'custom', res.roadmap);
        showToast(nextStatus === 'completed' ? 'Lesson completed!' : 'Lesson reopened.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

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
        showToast(`Quiz scored ${res.score}/${res.total} (${res.passed ? 'Passed' : 'Try again'})`, res.passed ? 'success' : 'warning');
        this.loadModuleExtras(activeMod.id);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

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

    if (window.lucide) window.lucide.createIcons();
  }
}

export default WorkspaceComponent;
