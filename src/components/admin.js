/* ==========================================
   AETHERPATH ADMIN CONSOLE COMPONENT (RBAC)
   ========================================== */

import { apiRequest } from '../services/api.js';
import { showToast } from '../utils/toast.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class AdminComponent {
  constructor() {
    this.panel = document.getElementById('admin-panel');
    this.loaded = false;
  }

  async loadAndRender() {
    if (!this.panel) return;
    try {
      const data = await apiRequest('/api/admin/overview');
      const h = data.health || {};
      const reports = data.reports || [];

      this.panel.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px;">
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.72rem; color: var(--ds-text-muted); text-transform: uppercase;">Platform Status</div>
              <div style="font-size: 1.4rem; font-weight: 700; color: var(--ds-success); margin-top: 4px;">${escapeHtml(h.status || 'healthy')}</div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.72rem; color: var(--ds-text-muted); text-transform: uppercase;">Registered Users</div>
              <div style="font-size: 1.4rem; font-weight: 700; margin-top: 4px;">${h.usersCount || 0}</div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.72rem; color: var(--ds-text-muted); text-transform: uppercase;">Active Roadmaps</div>
              <div style="font-size: 1.4rem; font-weight: 700; margin-top: 4px;">${h.pathsCount || 0}</div>
            </div>
            <div class="ds-card" style="padding: 18px;">
              <div style="font-size: 0.72rem; color: var(--ds-text-muted); text-transform: uppercase;">Verified Resources</div>
              <div style="font-size: 1.4rem; font-weight: 700; margin-top: 4px;">${h.resourcesCount || 0}</div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div class="ds-card" style="padding: 20px;">
              <h3 style="font-size: 1rem; margin-bottom: 12px;">Add Verified Resource</h3>
              <form id="admin-add-resource-form" style="display: flex; flex-direction: column; gap: 10px;">
                <input type="text" class="ds-input" id="adm-res-title" required placeholder="Resource Title">
                <input type="text" class="ds-input" id="adm-res-provider" required placeholder="Provider (e.g. MDN Web Docs)">
                <input type="url" class="ds-input" id="adm-res-url" required placeholder="https://official-docs.org/...">
                <input type="text" class="ds-input" id="adm-res-category" value="Web Development" placeholder="Category">
                <select class="ds-input" id="adm-res-diff">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <input type="text" class="ds-input" id="adm-res-skills" placeholder="Skills (comma separated)">
                <textarea class="ds-input" id="adm-res-desc" rows="2" required placeholder="Short description"></textarea>
                <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm">Add to Verified Catalog</button>
              </form>
            </div>

            <div class="ds-card" style="padding: 20px;">
              <h3 style="font-size: 1rem; margin-bottom: 12px;">Reported Resource Links (${reports.length})</h3>
              ${reports.length > 0 ? `
                <div style="display: flex; flex-direction: column; gap: 8px; max-height: 360px; overflow-y: auto;">
                  ${reports.map(r => `
                    <div class="ds-card" style="padding: 12px; background: var(--ds-bg-subtle); font-size: 0.8rem;">
                      <div style="display: flex; justify-content: space-between; align-items: center;">
                        <strong>${escapeHtml(r.resource_title)}</strong>
                        <span class="ds-badge ${r.status === 'resolved' ? 'ds-badge-success' : 'ds-badge-warning'}">${escapeHtml(r.status)}</span>
                      </div>
                      <p style="color: var(--ds-text-secondary); margin: 4px 0;">${escapeHtml(r.reason)}</p>
                      ${r.status !== 'resolved' ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm adm-resolve-btn" data-id="${escapeHtml(r.id)}">Mark Resolved</button>` : ''}
                    </div>
                  `).join('')}
                </div>
              ` : `<p style="font-size: 0.84rem; color: var(--ds-text-muted);">No broken-link reports open.</p>`}
            </div>
          </div>
        </div>
      `;

      document.getElementById('admin-add-resource-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiRequest('/api/admin/resources', {
            method: 'POST',
            body: {
              title: document.getElementById('adm-res-title').value.trim(),
              provider: document.getElementById('adm-res-provider').value.trim(),
              url: document.getElementById('adm-res-url').value.trim(),
              category: document.getElementById('adm-res-category').value.trim(),
              difficulty: document.getElementById('adm-res-diff').value,
              skills: document.getElementById('adm-res-skills').value.split(',').map(s => s.trim()).filter(Boolean),
              description: document.getElementById('adm-res-desc').value.trim()
            }
          });
          showToast('Resource added to verified catalog!', 'success');
          this.loadAndRender();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      this.panel.querySelectorAll('.adm-resolve-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          try {
            await apiRequest(`/api/admin/reports/${encodeURIComponent(id)}/resolve`, { method: 'PATCH' });
            showToast('Report marked resolved.', 'success');
            this.loadAndRender();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      this.panel.innerHTML = `
        <div class="ds-card shell-empty-state">
          <div class="shell-empty-icon"><i data-lucide="shield-alert"></i></div>
          <h2>Administrator Access Required</h2>
          <p style="font-size: 0.875rem; color: var(--ds-text-secondary);">${escapeHtml(err.message)}</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    }
  }

  render(state) {
    if (state.isLoggedIn && state.currentTab === 'admin' && !this.loaded) {
      this.loaded = true;
      this.loadAndRender();
    }
  }
}

export default AdminComponent;
