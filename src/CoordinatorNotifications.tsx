import { useEffect, useMemo, useState } from "react";
import {
  getCoordinatorNotifications,
  markAllCoordinatorNotificationsRead,
  markCoordinatorNotificationRead,
  subscribeCoordinatorNotifications,
  type CoordinatorNotification,
  type NotificationCategory,
} from "./notificationService";

type Props = {
  onNavigate: (page: string) => void;
  compact?: boolean;
};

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
  const [items, setItems] = useState<CoordinatorNotification[]>(getCoordinatorNotifications);
  const [scope, setScope] = useState<"All" | "Unread" | "Read">("All");
  const [category, setCategory] = useState<"All" | NotificationCategory>("All");

  useEffect(() => subscribeCoordinatorNotifications(() => setItems(getCoordinatorNotifications())), []);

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
          <button className="notification-mark-all" onClick={() => markAllCoordinatorNotificationsRead()}>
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
        {filtered.length === 0 ? (
          <div className="notification-empty">
            <div className="notification-empty-icon">🔔</div>
            <h3>{items.length === 0 ? "No notifications yet" : "Nothing to show"}</h3>
            <p>{items.length === 0 ? "New donations, requests and platform activity will appear here." : "Try changing the status or category filter."}</p>
          </div>
        ) : filtered.map((item) => {
          const meta = categoryMeta[item.category];
          return (
            <article className={`coordinator-notification-card ${item.read ? "is-read" : "is-unread"}`} key={item.id}>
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
                      if (!item.read) markCoordinatorNotificationRead(item.id);
                      onNavigate(item.targetPage!);
                    }}
                  >
                    Open
                  </button>
                )}
                {!item.read ? (
                  <button className="notification-read-button" onClick={() => markCoordinatorNotificationRead(item.id)}>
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
