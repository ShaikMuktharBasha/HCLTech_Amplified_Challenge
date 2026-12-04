/* ==========================================
   AETHERPATH TOAST NOTIFICATION UTILITY
   ========================================== */

export function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('ds-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'ds-toast-container';
    container.className = 'ds-toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `ds-toast ${type}`;
  toast.setAttribute('role', 'status');

  const iconMap = {
    success: 'check-circle-2',
    error: 'alert-circle',
    warning: 'alert-triangle',
    info: 'info'
  };

  const iconEl = document.createElement('i');
  iconEl.setAttribute('data-lucide', iconMap[type] || 'info');
  iconEl.style.width = '16px';
  iconEl.style.height = '16px';
  iconEl.style.flexShrink = '0';

  const textEl = document.createElement('span');
  textEl.textContent = message;

  toast.appendChild(iconEl);
  toast.appendChild(textEl);
  container.appendChild(toast);

  if (window.lucide) {
    window.lucide.createIcons();
  }

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, duration);
}
