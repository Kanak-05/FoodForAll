import { useEffect, useState } from "react";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type BackendNotification,
} from "./backendApi";

type Props = {
  onNavigate: (page: string) => void;
};

const changed = () => window.dispatchEvent(new Event("backend-notifications-change"));

export default function RoleNotifications({ onNavigate }: Props) {
  const [items, setItems] = useState<BackendNotification[]>([]);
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
      changed();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update notification.");
    }
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((previous) => previous.map((item) => ({ ...item, read: true })));
      changed();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update notifications.");
    }
  };

  const unread = items.filter((item) => !item.read).length;
  return (
    <section className="panel" style={{ marginTop: 24, padding: 28 }}>
      <div className="panel-heading">
        <div><h2>Notifications</h2><p>{unread} unread update{unread === 1 ? "" : "s"}</p></div>
        {unread > 0 && <button className="text-button" onClick={() => void markAll()}>Mark all read</button>}
      </div>
      {error && <p className="auth-error">{error}</p>}
      {items.length === 0 && !error ? (
        <p className="empty-message">No notifications yet.</p>
      ) : items.map((item) => (
        <article className={`coordinator-notification-card ${item.read ? "is-read" : "is-unread"}`} key={item.notificationId}>
          <div className="notification-card-copy">
            <h3>{item.title}</h3>
            <p>{item.message}</p>
            <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
          </div>
          <div className="notification-card-actions">
            {item.targetPage && <button className="notification-open-button" onClick={() => {
              if (!item.read) void markRead(item.notificationId);
              onNavigate(item.targetPage!);
            }}>Open</button>}
            {!item.read && <button className="notification-read-button" onClick={() => void markRead(item.notificationId)}>Mark as read</button>}
          </div>
        </article>
      ))}
    </section>
  );
}
