import { useEffect, useMemo, useState } from "react";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type BackendNotification,
} from "./backendApi";

type Props = {
  onNavigate: (page: string) => void;
  compact?: boolean;
};

type NotificationCategory = "donation" | "ngo-request" | "approval" | "volunteer" | "pickup" | "delivery" | "urgent" | "system";
const categoryMeta: Record<NotificationCategory, { label: string; icon: string; tone: string }> = {
  donation: { label: "Food donation", icon: "🍱", tone: "green" },
  "ngo-request": { label: "NGO request", icon: "🤝", tone: "orange" },
  approval: { label: "Approval", icon: "🛡️", tone: "orange" },
  volunteer: { label: "Volunteer", icon: "🚚", tone: "blue" },
  pickup: { label: "Pickup", icon: "📍", tone: "blue" },
  delivery: { label: "Delivery", icon: "📦", tone: "green" },
  urgent: { label: "Urgent", icon: "⚠️", tone: "red" },
  system: { label: "System", icon: "⚙️", tone: "gray" },
};

function relativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(date);
}

export default function CoordinatorNotifications({ onNavigate, compact = false }: Props) {
  const [items, setItems] = useState<BackendNotification[]>([]);
  const [scope, setScope] = useState<"All" | "Unread" | "Read">("All");
  const [category, setCategory] = useState<"All" | NotificationCategory>("All");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listNotifications()
      .then((notifications) => {
        if (active) {
          setItems(notifications);
          setError("");
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Unable to load notifications.");
      });
    return () => { active = false; };
  }, []);

  const markRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems((previous) => previous.map((item) => item.notificationId === id ? { ...item, read: true } : item));
      window.dispatchEvent(new Event("backend-notifications-change"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update notification.");
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems((previous) => previous.map((item) => ({ ...item, read: true })));
      window.dispatchEvent(new Event("backend-notifications-change"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update notifications.");
    }
  };

  const unreadCount = items.filter((item) => !item.read).length;
  const filtered = useMemo(() => items
    .filter((item) => scope === "All" || (scope === "Unread" ? !item.read : item.read))
    .filter((item) => category === "All" || item.category === category)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  [items, scope, category]);

  return (
    <section className={`coordinator-notifications ${compact ? "notification-popover-content" : ""}`}>
      <div className="notifications-page-heading">
        <div>
          <span className="notifications-eyebrow">COORDINATOR INBOX</span>
          <h2>{compact ? "Notifications" : "Notifications"}</h2>
          <p>{unreadCount ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"} need your attention` : "You're all caught up."}</p>
        </div>
        {unreadCount > 0 && (
          <button className="notification-mark-all" onClick={() => void markAllRead()}>
            Mark all as read
          </button>
        )}
      </div>

      <div className="notification-filters">
        <div className="notification-tabs" role="group" aria-label="Notification status">
          {(["All", "Unread", "Read"] as const).map((value) => (
            <button key={value} className={scope === value ? "selected" : ""} onClick={() => setScope(value)}>
              {value}{value === "Unread" ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>
        <label className="notification-category-select">
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value as "All" | NotificationCategory)}>
            <option value="All">All categories</option>
            {Object.entries(categoryMeta).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
          </select>
        </label>
      </div>

      <div className="notification-feed">
        {error && <p className="auth-error">{error}</p>}
        {filtered.length === 0 ? (
          <div className="notification-empty">
            <div className="notification-empty-icon">🔔</div>
            <h3>{items.length === 0 ? "No notifications yet" : "Nothing to show"}</h3>
            <p>{items.length === 0 ? "New donations, requests and platform activity will appear here." : "Try changing the status or category filter."}</p>
          </div>
        ) : filtered.map((item) => {
          const meta = categoryMeta[item.category as NotificationCategory] || categoryMeta.system;
          return (
            <article className={`coordinator-notification-card ${item.read ? "is-read" : "is-unread"}`} key={item.notificationId}>
              <div className={`notification-category-icon ${meta.tone}`}>{meta.icon}</div>
              <div className="notification-card-copy">
                <div className="notification-title-line">
                  <h3>{item.title}</h3>
                  {!item.read && <span className="notification-new-dot" aria-label="Unread" />}
                  <span className={`notification-category-pill ${meta.tone}`}>{meta.label}</span>
                </div>
                <p>{item.message}</p>
                <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
              </div>
              <div className="notification-card-actions">
                {item.targetPage && (
                  <button
                    className="notification-open-button"
                    onClick={() => {
                      if (!item.read) void markRead(item.notificationId);
                      onNavigate(item.targetPage!);
                    }}
                  >
                    Open
                  </button>
                )}
                {!item.read ? (
                  <button className="notification-read-button" onClick={() => void markRead(item.notificationId)}>
                    Mark as read
                  </button>
                ) : <span className="notification-read-label">Read</span>}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
