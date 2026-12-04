/* ==========================================
   AETHERPATH VERIFIED RESOURCE CATALOG COMPONENT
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

export class ResourcesComponent {
  constructor() {
    this.panel = document.getElementById('resources-panel');
    this.searchInput = document.getElementById('res-filter-search');
    this.categorySelect = document.getElementById('res-filter-category');
    this.difficultySelect = document.getElementById('res-filter-difficulty');
    this.providerSelect = document.getElementById('res-filter-provider');
    this.typeSelect = document.getElementById('res-filter-type');
    this.costSelect = document.getElementById('res-filter-cost');
    this.clearBtn = document.getElementById('res-filter-clear');
    this.countEl = document.getElementById('res-results-count');
    this.gridEl = document.getElementById('res-catalog-grid');

    this.loaded = false;
    this.initEvents();
  }

  initEvents() {
    const triggerFetch = () => this.fetchResources();
    if (this.searchInput) {
      let timer = null;
      this.searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(triggerFetch, 250);
      });
    }
    [this.categorySelect, this.difficultySelect, this.providerSelect, this.typeSelect, this.costSelect].forEach(el => {
      if (el) el.addEventListener('change', triggerFetch);
    });
    if (this.clearBtn) {
      this.clearBtn.addEventListener('click', () => {
        if (this.searchInput) this.searchInput.value = '';
        if (this.categorySelect) this.categorySelect.value = '';
        if (this.difficultySelect) this.difficultySelect.value = '';
        if (this.providerSelect) this.providerSelect.value = '';
        if (this.typeSelect) this.typeSelect.value = '';
        if (this.costSelect) this.costSelect.value = '';
        this.fetchResources();
      });
    }

    if (this.gridEl) {
      this.gridEl.addEventListener('click', async (e) => {
        const reportBtn = e.target.closest('.res-report-btn');
        if (!reportBtn) return;
        const resourceId = reportBtn.getAttribute('data-id');
        const reason = prompt('Describe the issue with this resource link (e.g., 404 Not Found, outdated):');
        if (!reason || !reason.trim()) return;
        try {
          const res = await apiRequest('/api/resources/report', {
            method: 'POST',
            body: { resourceId, reason: reason.trim() }
          });
          showToast(res.message || 'Report submitted.', 'success');
        } catch (err) {
          showToast(err.message || 'Unable to submit report.', 'error');
        }
      });
    }
  }

  async loadMeta() {
    try {
      const meta = await apiRequest('/api/resources/meta');
      const populate = (select, items, defaultLabel) => {
        if (!select) return;
        const current = select.value;
        select.innerHTML = `<option value="">${defaultLabel}</option>` +
          items.map(i => `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`).join('');
        if (current) select.value = current;
      };
      populate(this.categorySelect, meta.categories || [], 'All Categories');
      populate(this.difficultySelect, meta.difficulties || [], 'All Difficulties');
      populate(this.providerSelect, meta.providers || [], 'All Providers');
      populate(this.typeSelect, meta.resourceTypes || [], 'All Types');
      populate(this.costSelect, meta.costTypes || [], 'Free & Paid');
    } catch (err) {
      console.error('Failed to load resource metadata', err);
    }
  }

  async fetchResources() {
    if (!this.gridEl) return;
    const params = new URLSearchParams();
    if (this.searchInput?.value.trim()) params.set('q', this.searchInput.value.trim());
    if (this.categorySelect?.value) params.set('category', this.categorySelect.value);
    if (this.difficultySelect?.value) params.set('difficulty', this.difficultySelect.value);
    if (this.providerSelect?.value) params.set('provider', this.providerSelect.value);
    if (this.typeSelect?.value) params.set('type', this.typeSelect.value);
    if (this.costSelect?.value) params.set('costType', this.costSelect.value);

    try {
      const data = await apiRequest(`/api/resources?${params.toString()}`);
      this.renderResources(data.resources || []);
    } catch (err) {
      this.gridEl.innerHTML = `<div class="ds-card" style="padding: 24px; grid-column: 1 / -1; color: var(--ds-danger);">Failed to load verified resources: ${escapeHtml(err.message)}</div>`;
    }
  }

  renderResources(resources) {
    if (this.countEl) {
      this.countEl.textContent = `${resources.length} verified resource${resources.length === 1 ? '' : 's'}`;
    }
    if (!this.gridEl) return;

    if (resources.length === 0) {
      this.gridEl.innerHTML = `
        <div class="ds-card shell-empty-state" style="grid-column: 1 / -1; margin: 16px auto;">
          <div class="shell-empty-icon"><i data-lucide="search-x"></i></div>
          <h3>No matching resources</h3>
          <p style="font-size: 0.875rem; color: var(--ds-text-secondary);">Try clearing one or more filters to browse all verified open-source providers.</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    this.gridEl.innerHTML = resources.map(r => {
      const safeUrl = /^https?:\/\//i.test(r.url) ? r.url : '#';
      const diffBadge = r.difficulty === 'Beginner' ? 'ds-badge-success' : r.difficulty === 'Intermediate' ? 'ds-badge-accent' : 'ds-badge-warning';
      return `
        <article class="ds-card ds-card-interactive" style="padding: 20px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <span class="ds-badge">${escapeHtml(r.provider)}</span>
            <span class="ds-badge ${diffBadge}">${escapeHtml(r.difficulty)}</span>
          </div>
          <div>
            <h3 style="font-size: 1rem; font-weight: 600; margin-bottom: 6px; color: var(--ds-text);">${escapeHtml(r.title)}</h3>
            <p style="font-size: 0.82rem; color: var(--ds-text-secondary); line-height: 1.55;">${escapeHtml(r.description)}</p>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            ${(r.skills || []).slice(0, 4).map(s => `<span class="ds-badge" style="font-size: 0.7rem;">${escapeHtml(s)}</span>`).join('')}
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 12px; font-size: 0.75rem; color: var(--ds-text-muted); margin-top: auto; padding-top: 8px; border-top: 1px solid var(--ds-border);">
            <span><i data-lucide="clock" style="width: 12px; height: 12px; vertical-align: middle;"></i> ${escapeHtml(r.estimatedDuration)}</span>
            <span><i data-lucide="book-open" style="width: 12px; height: 12px; vertical-align: middle;"></i> ${escapeHtml(r.resourceType)}</span>
            <span><i data-lucide="tag" style="width: 12px; height: 12px; vertical-align: middle;"></i> ${escapeHtml(r.costType)}</span>
            <span>Verified ${escapeHtml(r.lastVerifiedAt)}</span>
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-primary ds-btn-sm" style="flex: 1;">
              Open Official Resource <i data-lucide="external-link" style="width: 13px; height: 13px;"></i>
            </a>
            <button type="button" class="ds-btn ds-btn-ghost ds-btn-sm res-report-btn" data-id="${escapeHtml(r.id)}" title="Report broken or outdated link">
              <i data-lucide="flag" style="width: 13px; height: 13px;"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  render(state) {
    if (state.isLoggedIn && state.hasCompletedOnboarding && state.currentTab === 'resources' && !this.loaded) {
      this.loaded = true;
      this.loadMeta().then(() => this.fetchResources());
    }
  }
}

export default ResourcesComponent;
