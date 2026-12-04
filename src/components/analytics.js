/* ==========================================
   AETHERPATH ANALYTICS & MOTIVATION COMPONENT
   ========================================== */

import { apiRequest } from '../services/api.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const ACHIEVEMENT_LABELS = {
  first_module: { title: 'First Milestone', desc: 'Completed your first roadmap module' },
  quiz_passer: { title: 'Quiz Verified', desc: 'Passed a module knowledge check' },
  project_builder: { title: 'Project Shipped', desc: 'Submitted repository evidence' },
  streak_3: { title: '3-Day Streak', desc: 'Studied 3 consecutive days' }
};

export class AnalyticsComponent {
  constructor() {
    this.panel = document.getElementById('analytics-panel');
    this.lastRenderTime = 0;
  }

  async loadAndRender() {
    if (!this.panel) return;
    try {
      const data = await apiRequest('/api/analytics/summary');
      const weeklyPct = data.weeklyTargetMinutes > 0
        ? Math.min(100, Math.round((data.weeklyMinutes / data.weeklyTargetMinutes) * 100))
        : 0;

      const maxCalMins = Math.max(30, ...(data.calendar || []).map(c => c.minutes));

      this.panel.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.75rem; color: var(--ds-text-muted); text-transform: uppercase;">Learning Streak</div>
              <div style="font-size: 1.75rem; font-weight: 700; margin-top: 6px;">${data.streakDays} day${data.streakDays === 1 ? '' : 's'}</div>
              <div style="font-size: 0.78rem; color: var(--ds-text-secondary); margin-top: 4px;">Consecutive active days</div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.75rem; color: var(--ds-text-muted); text-transform: uppercase;">Weekly Study Target</div>
              <div style="font-size: 1.75rem; font-weight: 700; margin-top: 6px;">${Math.round(data.weeklyMinutes / 60 * 10) / 10} / ${Math.round(data.weeklyTargetMinutes / 60)} hrs</div>
              <div class="ds-progress" style="margin-top: 10px;"><div class="ds-progress-bar" style="width: ${weeklyPct}%;"></div></div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.75rem; color: var(--ds-text-muted); text-transform: uppercase;">Modules Completed</div>
              <div style="font-size: 1.75rem; font-weight: 700; margin-top: 6px;">${data.completedModules}</div>
              <div style="font-size: 0.78rem; color: var(--ds-text-secondary); margin-top: 4px;">${data.passedQuizzes} quizzes passed</div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.75rem; color: var(--ds-text-muted); text-transform: uppercase;">Projects Submitted</div>
              <div style="font-size: 1.75rem; font-weight: 700; margin-top: 6px;">${data.projectCount}</div>
              <div style="font-size: 0.78rem; color: var(--ds-text-secondary); margin-top: 4px;">Total ${data.totalMinutes} mins logged</div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px;">
            <div class="ds-card" style="padding: 20px;">
              <h3 style="font-size: 0.98rem; margin-bottom: 14px;">14-Day Learning Activity</h3>
              <div style="display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; align-items: end; height: 120px;">
                ${(data.calendar || []).map(day => {
                  const h = Math.max(6, Math.round((day.minutes / maxCalMins) * 100));
                  const bg = day.minutes > 0 ? 'var(--ds-accent)' : 'var(--ds-border)';
                  return `
                    <div title="${escapeHtml(day.date)}: ${day.minutes} mins" style="display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end;">
                      <div style="width: 100%; height: ${h}%; background: ${bg}; border-radius: 4px;"></div>
                      <span style="font-size: 0.62rem; color: var(--ds-text-muted);">${escapeHtml(day.date.slice(8))}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="ds-card" style="padding: 20px;">
              <h3 style="font-size: 0.98rem; margin-bottom: 12px;">Milestone Achievements</h3>
              ${(data.achievements || []).length > 0 ? `
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  ${data.achievements.map(a => {
                    const meta = ACHIEVEMENT_LABELS[a.achievement_code] || { title: a.achievement_code, desc: 'Milestone unlocked' };
                    return `
                      <div class="ds-card" style="padding: 10px 12px; background: var(--ds-bg-subtle); display: flex; justify-content: space-between; align-items: center;">
                        <div>
                          <div style="font-size: 0.85rem; font-weight: 600;">${escapeHtml(meta.title)}</div>
                          <div style="font-size: 0.74rem; color: var(--ds-text-muted);">${escapeHtml(meta.desc)}</div>
                        </div>
                        <span class="ds-badge ds-badge-success">Earned</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `<p style="font-size: 0.84rem; color: var(--ds-text-muted);">Complete your first lesson, quiz, or project to earn achievements.</p>`}
            </div>
          </div>

          <div class="ds-card" style="padding: 20px;">
            <h3 style="font-size: 0.98rem; margin-bottom: 12px;">Recent Activity Log</h3>
            ${(data.recentActivity || []).length > 0 ? `
              <div style="display: flex; flex-direction: column; gap: 8px;">
                ${data.recentActivity.map(act => `
                  <div style="display: flex; justify-content: space-between; font-size: 0.82rem; padding: 8px 10px; border-radius: 6px; background: var(--ds-bg-subtle);">
                    <span><strong>${escapeHtml(act.activity_type.replace(/_/g, ' '))}</strong></span>
                    <span style="color: var(--ds-text-muted);">${act.study_minutes} mins • ${escapeHtml(String(act.created_at).slice(0, 16))}</span>
                  </div>
                `).join('')}
              </div>
            ` : `<p style="font-size: 0.84rem; color: var(--ds-text-muted);">No recorded activity yet. Complete modules or quizzes in your Workspace to track progress.</p>`}
          </div>
        </div>
      `;
    } catch (err) {
      this.panel.innerHTML = `<div class="ds-card" style="padding: 24px; color: var(--ds-danger);">Unable to load analytics: ${escapeHtml(err.message)}</div>`;
    }
  }

  render(state) {
    if (state.isLoggedIn && state.hasCompletedOnboarding && state.currentTab === 'analytics') {
      const now = Date.now();
      if (now - this.lastRenderTime > 1500) {
        this.lastRenderTime = now;
        this.loadAndRender();
      }
    }
  }
}

export default AnalyticsComponent;
