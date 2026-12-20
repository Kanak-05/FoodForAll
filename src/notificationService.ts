export type NotificationCategory =
  | "donation"
  | "ngo-request"
  | "approval"
  | "volunteer"
  | "pickup"
  | "delivery"
  | "urgent"
  | "system";

export type CoordinatorNotification = {
  id: string;
  eventKey: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  audience: "Coordinator";
  targetPage?: string;
};

const STORAGE_KEY = "festiveFoodRescueCoordinatorNotifications";
const CHANGE_EVENT = "festive-rescue-notifications-change";

function readStored(): CoordinatorNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStored(items: CoordinatorNotification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function getCoordinatorNotifications() {
  return readStored().filter((item) => item.audience === "Coordinator");
}

export function publishCoordinatorNotification(
  notification: Omit<CoordinatorNotification, "id" | "createdAt" | "read" | "audience">
) {
  const existing = readStored();
  if (existing.some((item) => item.eventKey === notification.eventKey)) return;
  const next: CoordinatorNotification = {
    ...notification,
    id: notification.eventKey,
    createdAt: new Date().toISOString(),
    read: false,
    audience: "Coordinator",
  };
  writeStored([next, ...existing].slice(0, 300));
}

export function markCoordinatorNotificationRead(id: string) {
  writeStored(readStored().map((item) => item.id === id ? { ...item, read: true } : item));
}

export function markAllCoordinatorNotificationsRead() {
  writeStored(readStored().map((item) => ({ ...item, read: true })));
}

export function subscribeCoordinatorNotifications(callback: () => void) {
  const onChange = () => callback();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
