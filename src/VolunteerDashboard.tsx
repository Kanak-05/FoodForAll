import { useEffect, useState } from "react";
import "./App.css";
import {
  listMyAssignments,
  listNotifications,
  updateAssignmentStatus,
  type BackendAssignment,
  type BackendTracking,
} from "./backendApi";
import RoleNotifications from "./RoleNotifications";

type Props = {
  userName: string;
  onSignOut: () => void;
};

export default function VolunteerDashboard({ userName, onSignOut }: Props) {
  const [assignments, setAssignments] = useState<BackendTracking[]>([]);
  const [error, setError] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);

  const refresh = () => {
    Promise.all([listMyAssignments(), listNotifications()])
      .then(([items, notifications]) => {
        setAssignments(items);
        setNotificationCount(notifications.filter((item) => !item.read).length);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load assignments."));
  };

  useEffect(refresh, []);

  useEffect(() => {
    const refreshNotificationCount = () => {
      listNotifications()
        .then((items) => setNotificationCount(items.filter((item) => !item.read).length))
        .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to refresh notifications."));
    };
    window.addEventListener("backend-notifications-change", refreshNotificationCount);
    return () => window.removeEventListener("backend-notifications-change", refreshNotificationCount);
  }, []);

  const updateStatus = async (assignment: BackendAssignment, status: BackendAssignment["status"]) => {
    try {
      await updateAssignmentStatus(assignment.assignmentId, status);
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update assignment.");
    }
  };

  return (
    <div className="role-dashboard">
      <div className="role-card" style={{ maxWidth: "760px" }}>
        <div className="auth-logo">♻</div>
        <p className="auth-tag">FESTIVE FOOD RESCUE</p>
        <h1>Welcome, {userName}!</h1>
        <button className="text-button" onClick={() => setShowNotifications((shown) => !shown)}>
          Notifications{notificationCount > 0 ? ` (${notificationCount})` : ""}
        </button>
        {showNotifications && <RoleNotifications onNavigate={() => setShowNotifications(false)} />}
        {error && <p className="empty-message">{error}</p>}
        <section className="panel" style={{ marginTop: "20px", textAlign: "left" }}>
          <h2>My Assignments</h2>
          {assignments.length === 0 ? (
            <p className="empty-message">No assignments have been assigned to you.</p>
          ) : assignments.map((assignment) => (
            <div className="ngo-request-card" key={assignment.assignmentId}>
              <div>
                <h3>Assignment {assignment.assignmentId.slice(0, 8)}</h3>
                <p>{assignment.foodName} · {assignment.quantity} meals</p>
                <p>Pickup: {assignment.pickupLocation}</p>
                <p>Delivery: {assignment.deliveryLocation} · {assignment.ngoName}</p>
                <p>Status: <strong>{assignment.status}</strong></p>
                <ol>{assignment.timeline.map((trackingEvent) => <li key={trackingEvent.eventId}>{trackingEvent.status.replaceAll("_", " ")} — {new Date(trackingEvent.createdAt).toLocaleString()}</li>)}</ol>
              </div>
              <div className="ngo-action-buttons">
                {assignment.status === "ASSIGNED" && (
                  <button className="approve-button" onClick={() => void updateStatus(assignment, "ACCEPTED")}>Accept</button>
                )}
                {["ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(assignment.status) && (
                  <>
                    {assignment.status === "ACCEPTED" && <button className="approve-button" onClick={() => void updateStatus(assignment, "PICKED_UP")}>Picked Up</button>}
                    {assignment.status === "PICKED_UP" && <button className="approve-button" onClick={() => void updateStatus(assignment, "IN_TRANSIT")}>In Transit</button>}
                    {assignment.status === "IN_TRANSIT" && <button className="approve-button" onClick={() => void updateStatus(assignment, "DELIVERED")}>Delivered</button>}
                  </>
                )}
              </div>
            </div>
          ))}
        </section>
        <button className="auth-button" onClick={onSignOut}>Sign Out</button>
      </div>
    </div>
  );
}
