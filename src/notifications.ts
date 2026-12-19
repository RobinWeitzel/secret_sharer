type NotificationType = 'error' | 'warning';

const DISPLAY_MS = 6000;
const LEAVE_ANIMATION_MS = 300;
const AREA_ID = 'notifications';

const APPEARANCE: Record<NotificationType, { color: string; icon: string }> = {
  error: { color: 'bg-red-600', icon: '✕' },
  warning: { color: 'bg-amber-600', icon: '⚠' },
};

function createToast(type: NotificationType, message: string): HTMLElement {
  const { color, icon } = APPEARANCE[type];
  const toast = document.createElement('div');
  toast.className = `notification-toast flex items-center gap-3 ${color} text-white px-6 py-4 rounded-lg shadow-lg max-w-md`;
  toast.setAttribute('role', 'alert');

  const iconElement = document.createElement('span');
  iconElement.className = 'text-xl font-bold';
  iconElement.textContent = icon;

  const text = document.createElement('span');
  text.className = 'flex-1';
  text.textContent = message;

  toast.append(iconElement, text);
  return toast;
}

function notificationArea(): HTMLElement {
  const existing = document.getElementById(AREA_ID);
  if (existing) return existing;
  const area = document.createElement('div');
  area.id = AREA_ID;
  area.className = 'notification-area flex flex-col gap-3';
  document.body.append(area);
  return area;
}

function showNotification(type: NotificationType, message: string): void {
  const toast = createToast(type, message);
  notificationArea().append(toast);
  setTimeout(() => toast.classList.add('leaving'), DISPLAY_MS);
  setTimeout(() => toast.remove(), DISPLAY_MS + LEAVE_ANIMATION_MS);
}

export const showError = (message: string): void => showNotification('error', message);

export const showWarning = (message: string): void => showNotification('warning', message);
