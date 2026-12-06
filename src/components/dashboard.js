/* ==========================================
   AETHERPATH DASHBOARD COMPONENT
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

export class DashboardComponent {
  constructor() {
    this.welcomeTitle = document.getElementById('db-welcome-title');
    this.welcomeSub = document.getElementById('db-welcome-sub');
    this.stageBadge = document.getElementById('db-active-stage-badge');
    this.streakDaysEl = document.getElementById('dashboard-streak-days');

    this.progressPct = document.getElementById('dashboard-progress-pct');
    this.progressRatio = document.getElementById('dashboard-progress-ratio');
    this.progressFill = document.getElementById('dashboard-progress-fill');

    this.completedCourses = document.getElementById('dashboard-completed-courses');
    this.completedMilestones = document.getElementById('dashboard-completed-milestones');
    this.totalMilestones = document.getElementById('dashboard-total-milestones');

    this.skillsChartContainer = document.getElementById('skills-chart-container');
    this.nextActionContainer = document.getElementById('next-action-container');
    this.milestonesList = document.getElementById('dashboard-milestones-list');
    this.milestoneCounter = document.getElementById('dashboard-milestone-counter');
    this.skillsGapContainer = document.getElementById('skills-gap-container');

    this.initStaticActions();
  }

  initStaticActions() {
    document.getElementById('db-btn-open-roadmap')?.addEventListener('click', () => store.setTab('roadmap'));
    document.getElementById('db-btn-ask-aetheria')?.addEventListener('click', () => store.setTab('chat'));
    document.querySelectorAll('.db-page-link-card[data-goto-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-goto-tab');
        if (target) store.setTab(target);
      });
    });
    document.getElementById('db-btn-continue-learning')?.addEventListener('click', () => {
      const state = store.loadFromStorage();
      const firstUnlocked = state.roadmap?.phases?.flatMap(p => p.nodes).find(n => n.status === 'unlocked');
      if (firstUnlocked) {
        store.state.activeModuleId = firstUnlocked.id;
        store.notify();
        store.setTab('workspace');
      } else {
        store.setTab('roadmap');
      }
    });
  }

  render(state) {
    if (this.welcomeTitle) {
      const firstName = (state.profile?.name || 'Learner').split(' ')[0];
      this.welcomeTitle.textContent = `Welcome back, ${firstName}`;
    }

    if (state.isLoggedIn && this.streakDaysEl) {
      apiRequest('/api/analytics/summary')
        .then(data => {
          if (this.streakDaysEl) this.streakDaysEl.textContent = String(data.streakDays || 0);
        })
        .catch(() => {});
    }

    if (!state.roadmap) {
      this.renderEmptyDashboard();
      return;
    }

    const allNodes = [];
    let currentStageName = state.roadmap.phases[0]?.name || 'Active Learning Path';
    state.roadmap.phases.forEach(phase => {
      const hasUnlocked = (phase.nodes || []).some(n => n.status === 'unlocked');
      if (hasUnlocked) currentStageName = phase.name;
      (phase.nodes || []).forEach(node => allNodes.push(node));
    });

    if (this.stageBadge) this.stageBadge.textContent = currentStageName;
    if (this.welcomeSub) {
      this.welcomeSub.textContent = `${state.roadmap.name} • ${state.profile?.commitment || '5-10'} hrs/week (${state.profile?.level || 'Beginner'})`;
    }

    const totalTasks = allNodes.length;
    const completedTasks = allNodes.filter(n => n.status === 'completed').length;
    const skippedTasks = allNodes.filter(n => n.status === 'skipped').length;
    const progressPercent = totalTasks > 0 ? Math.round(((completedTasks + skippedTasks) / totalTasks) * 100) : 0;

    this.progressPct.textContent = `${progressPercent}%`;
    this.progressRatio.textContent = `${completedTasks + skippedTasks} / ${totalTasks} Tasks`;
    this.progressFill.style.width = `${progressPercent}%`;

    const completedCoursesCount = allNodes.filter(n => n.type === 'course' && n.status === 'completed').length;
    this.completedCourses.textContent = completedCoursesCount;

    const milestoneNodes = allNodes.filter(n => n.type === 'project' || n.type === 'assessment');
    const totalMilestonesCount = milestoneNodes.length;
    const completedMilestonesCount = milestoneNodes.filter(n => n.status === 'completed' || n.status === 'skipped').length;

    this.completedMilestones.textContent = completedMilestonesCount;
    this.totalMilestones.textContent = `/ ${totalMilestonesCount} Total`;
    this.milestoneCounter.textContent = `${completedMilestonesCount}/${totalMilestonesCount}`;

    this.renderNextBestAction(allNodes, state);
    this.renderMilestoneList(milestoneNodes, state);
    this.renderSkillsChart(allNodes, state.roadmap.skills || []);
    this.renderSkillGap(state);
  }

  renderEmptyDashboard() {
    if (this.stageBadge) this.stageBadge.textContent = 'No Active Path';
    if (this.welcomeSub) this.welcomeSub.textContent = 'Generate a personalized roadmap with Aetheria to start tracking your progress.';
    this.progressPct.textContent = '0%';
    this.progressRatio.textContent = '0/0 Tasks';
    this.progressFill.style.width = '0%';
    this.completedCourses.textContent = '0';
    this.completedMilestones.textContent = '0';
    this.totalMilestones.textContent = '/ 0 Total';
    this.milestoneCounter.textContent = '0/0';

    this.nextActionContainer.innerHTML = `
      <p style="font-size: 0.85rem; color: var(--ds-text-secondary); margin-bottom: 12px;">Describe your career objectives to Aetheria or generate a path from your profile.</p>
      <button class="ds-btn ds-btn-primary ds-btn-sm" id="dash-btn-go-chat">
        <i data-lucide="bot" style="width: 14px; height: 14px;"></i> Open Aetheria AI
      </button>
    `;
    document.getElementById('dash-btn-go-chat')?.addEventListener('click', () => store.setTab('chat'));

    this.milestonesList.innerHTML = `<p class="empty-list">No roadmap active yet.</p>`;
    this.skillsChartContainer.innerHTML = `<p class="empty-list">Select or generate a path to visualize your skill development.</p>`;
    if (this.skillsGapContainer) {
      this.skillsGapContainer.innerHTML = `<p class="empty-list">Complete onboarding or select a path to analyze skill gaps.</p>`;
    }

    if (window.lucide) window.lucide.createIcons();
  }

  renderSkillGap(state) {
    if (!this.skillsGapContainer) return;

    if (state.isLoggedIn) {
      apiRequest('/api/skills/matrix')
        .then(data => {
          const rows = data.matrix || [];
          if (rows.length === 0) return;

          this.skillsGapContainer.innerHTML = `
            <div style="overflow-x: auto;">
              <table class="db-matrix-table">
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Current</th>
                    <th>Required</th>
                    <th>Gap</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Resource</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(r => {
                    const statusClass = r.assessmentStatus === 'Assessment-Verified'
                      ? 'ds-badge-success'
                      : r.assessmentStatus.includes('Gap')
                      ? 'ds-badge-warning'
                      : 'ds-badge-accent';
                    const resLink = r.recommendedResources?.[0];
                    const safeUrl = resLink && /^https?:\/\//i.test(resLink.url) ? resLink.url : null;
                    return `
                      <tr>
                        <td><strong>${escapeHtml(r.skill)}</strong></td>
                        <td>${escapeHtml(r.currentProficiency)}</td>
                        <td>${escapeHtml(r.requiredProficiency)}</td>
                        <td>${r.gapScore}%</td>
                        <td><span class="ds-badge">${escapeHtml(r.priority)}</span></td>
                        <td><span class="ds-badge ${statusClass}">${escapeHtml(r.assessmentStatus)}</span></td>
                        <td>${safeUrl ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--ds-accent);text-decoration:underline;">${escapeHtml(resLink.provider)}</a>` : '—'}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `;
        })
        .catch(() => this.renderLocalSkillGap(state));
      return;
    }

    this.renderLocalSkillGap(state);
  }

  renderLocalSkillGap(state) {
    if (!state.skillGap || !this.skillsGapContainer) return;
    const { target, acquired, missing } = state.skillGap;
    this.skillsGapContainer.innerHTML = `
      <div class="skill-gap-layout">
        <div class="skill-gap-section">
          <span class="skill-gap-title">Target capabilities</span>
          <div class="skill-gap-tags">
            ${target.map(s => `<span class="skill-gap-tag target">${escapeHtml(s)}</span>`).join('')}
          </div>
        </div>
        <div class="skill-gap-section">
          <span class="skill-gap-title">Your acquired skills</span>
          <div class="skill-gap-tags">
            ${acquired.length > 0
              ? acquired.map(s => `<span class="skill-gap-tag acquired"><i data-lucide="check"></i> ${escapeHtml(s)}</span>`).join('')
              : '<span style="font-size: 0.8rem; color: var(--ds-text-muted);">No matching skills acquired yet.</span>'}
          </div>
        </div>
        <div class="skill-gap-section">
          <span class="skill-gap-title">Outstanding Skill Gaps</span>
          <div class="skill-gap-tags">
            ${missing.length > 0
              ? missing.map(s => `<span class="skill-gap-tag missing"><i data-lucide="compass"></i> ${escapeHtml(s)}</span>`).join('')
              : '<span class="skill-gap-tag acquired"><i data-lucide="award"></i> No remaining gaps!</span>'}
          </div>
        </div>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  async toggleModuleCompletion(node, state) {
    if (state.isLoggedIn && state.roadmap?.id) {
      const nextStatus = node.status === 'completed' ? 'unlocked' : 'completed';
      try {
        const res = await apiRequest(`/api/roadmap/module/${encodeURIComponent(node.id)}/status`, {
          method: 'PATCH',
          body: { status: nextStatus }
        });
        if (res.roadmap) store.setRoadmap(state.activeTrackId || 'custom', res.roadmap);
        showToast(nextStatus === 'completed' ? 'Module marked complete!' : 'Module reopened.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not update module.', 'error');
      }
    } else {
      store.toggleNodeStatus(node.id);
    }
  }

  renderNextBestAction(allNodes, state) {
    const nextActionNode = allNodes.find(n => n.status === 'unlocked');

    if (nextActionNode) {
      let tagText = 'Course';
      if (nextActionNode.type === 'project') tagText = 'Project';
      else if (nextActionNode.type === 'assessment') tagText = 'Assessment';

      this.nextActionContainer.innerHTML = `
        <div class="db-next-title">${escapeHtml(nextActionNode.name)}</div>
        <p class="db-next-desc">${escapeHtml(nextActionNode.description)}</p>
        <div class="db-next-meta">
          <span class="ds-badge ds-badge-accent">${escapeHtml(tagText)}</span>
          <span class="ds-badge"><i data-lucide="clock" style="width: 12px; height: 12px;"></i> ${escapeHtml(nextActionNode.duration)}</span>
          <span class="ds-badge">${escapeHtml(nextActionNode.difficulty || 'Beginner')}</span>
        </div>
        <div class="db-next-actions">
          <button type="button" class="ds-btn ds-btn-primary ds-btn-sm" id="dash-btn-open-workspace" style="flex: 1;">
            <i data-lucide="book-open" style="width: 14px; height: 14px;"></i> Open in Workspace
          </button>
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" id="dash-btn-complete-action">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i> Complete
          </button>
        </div>
      `;

      document.getElementById('dash-btn-open-workspace')?.addEventListener('click', () => {
        store.state.activeModuleId = nextActionNode.id;
        store.notify();
        store.setTab('workspace');
      });

      document.getElementById('dash-btn-complete-action')?.addEventListener('click', () => {
        this.toggleModuleCompletion(nextActionNode, state);
      });
    } else {
      const unfinished = allNodes.filter(n => n.status !== 'completed' && n.status !== 'skipped');
      if (unfinished.length === 0) {
        this.nextActionContainer.innerHTML = `
          <div style="text-align: center; padding: 12px 0;">
            <div class="db-next-title">Path Fully Complete</div>
            <p class="db-next-desc" style="margin-bottom: 0;">You have completed all courses, assessments, and projects in this learning path.</p>
          </div>
        `;
      } else {
        this.nextActionContainer.innerHTML = `
          <p class="db-next-desc" style="margin-bottom: 0;">Complete earlier unlocked prerequisites to unlock the next action.</p>
        `;
      }
    }
    if (window.lucide) window.lucide.createIcons();
  }

  renderMilestoneList(milestoneNodes, state) {
    if (milestoneNodes.length === 0) {
      this.milestonesList.innerHTML = `<p class="empty-list">No milestones in this track configuration.</p>`;
      return;
    }

    this.milestonesList.innerHTML = '';

    milestoneNodes.forEach(node => {
      const isCompleted = node.status === 'completed' || node.status === 'skipped';
      const isLocked = node.status === 'locked';

      const itemEl = document.createElement('div');
      itemEl.className = `db-milestone-row ${isCompleted ? 'completed' : ''}`;

      let statusLabel = 'Locked';
      let badgeClass = '';
      if (node.status === 'unlocked') { statusLabel = 'Unlocked'; badgeClass = 'ds-badge-accent'; }
      else if (node.status === 'completed') { statusLabel = 'Completed'; badgeClass = 'ds-badge-success'; }
      else if (node.status === 'skipped') { statusLabel = 'Skipped'; badgeClass = 'ds-badge-warning'; }

      itemEl.innerHTML = `
        <input type="checkbox" class="milestone-checkbox"
          ${isCompleted ? 'checked' : ''}
          ${isLocked ? 'disabled' : ''}
          data-id="${escapeHtml(node.id)}"
          style="width: 16px; height: 16px; cursor: pointer;">
        <div class="db-milestone-info">
          <span class="db-milestone-name">${escapeHtml(node.name)}</span>
          <span class="db-milestone-sub">${escapeHtml(node.type.toUpperCase())} • ${escapeHtml(node.duration)}</span>
        </div>
        <span class="ds-badge ${badgeClass}">${escapeHtml(statusLabel)}</span>
      `;

      itemEl.querySelector('.milestone-checkbox')?.addEventListener('change', () => {
        this.toggleModuleCompletion(node, state);
      });

      this.milestonesList.appendChild(itemEl);
    });
  }

  renderSkillsChart(allNodes, trackSkills) {
    if (!trackSkills || trackSkills.length === 0) {
      this.skillsChartContainer.innerHTML = `<p class="empty-list">No predefined skills found in this path.</p>`;
      return;
    }

    const rowsHtml = trackSkills.slice(0, 8).map(skill => {
      const skillNodes = allNodes.filter(node => node.skills && node.skills.includes(skill));
      const completedCount = skillNodes.filter(node => node.status === 'completed' || node.status === 'skipped').length;
      const pct = skillNodes.length > 0 ? Math.round((completedCount / skillNodes.length) * 100) : 0;

      return `
        <div class="db-skill-bar-row">
          <div class="db-skill-bar-top">
            <span class="db-skill-bar-name">${escapeHtml(skill)}</span>
            <span class="db-skill-bar-pct">${pct}% (${completedCount}/${skillNodes.length} modules)</span>
          </div>
          <div class="ds-progress">
            <div class="ds-progress-bar" style="width: ${pct}%; ${pct === 100 ? 'background: var(--ds-success);' : ''}"></div>
          </div>
        </div>
      `;
    }).join('');

    this.skillsChartContainer.innerHTML = `<div class="db-skill-bars">${rowsHtml}</div>`;
  }
}
export default DashboardComponent;
