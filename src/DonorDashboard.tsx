
import { useEffect, useState } from "react";
import "./App.css";
import {
  cancelDonation,
  createDonation,
  listDonorTracking,
  listNotifications,
  listMyDonations,
  updateDonation,
  type BackendNotification,
  type BackendTracking,
} from "./backendApi";
import RoleNotifications from "./RoleNotifications";

type Donation = {
  id: string;
  donationId?: string;
  name: string;
  quantity: number;
  location: string;
  category: string;
  preparedAt: string;
  expiryAt: string;
  safetyNotes: string;
  status: string;
};

type Props = {
  userName: string;
  onSignOut: () => void;
};

export default function DonorDashboard({ userName, onSignOut }: Props) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [editingDonation, setEditingDonation] = useState<Donation | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [form, setForm] = useState({
    name: "",
    quantity: "",
    location: "",
    category: "Meals",
    preparedAt: "",
    expiryAt: "",
    safetyNotes: "",
  });
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState<BackendTracking[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    Promise.all([listMyDonations(), listDonorTracking(), listNotifications()])
      .then(([items, trackingItems, notifications]) => {
        setDonations(items.map((item) => ({
        id: item.donationId,
        donationId: item.donationId,
        name: item.name,
        quantity: item.quantity,
        location: item.location,
        category: item.category,
        preparedAt: item.preparedAt,
        expiryAt: item.expiryAt,
        safetyNotes: item.safetyNotes || "",
        status: item.status === "AVAILABLE" ? "Available" : "Cancelled",
        })));
        setTracking(trackingItems);
        setNotificationCount(notifications.filter((item: BackendNotification) => !item.read).length);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load donations."));
  }, []);

  useEffect(() => {
    const refreshNotificationCount = () => {
      listNotifications()
        .then((items) => setNotificationCount(items.filter((item) => !item.read).length))
        .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to refresh notifications."));
    };
    window.addEventListener("backend-notifications-change", refreshNotificationCount);
    return () => window.removeEventListener("backend-notifications-change", refreshNotificationCount);
  }, []);

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Add Food Donation", icon: "🍱" },
    { name: "My Donations", icon: "📋" },
    { name: "Pickup Status", icon: "📍" },
    { name: "Notifications", icon: "🔔" },
  ];

  const addDonation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (new Date(form.expiryAt) <= new Date()) {
      setError("Expiry time must be in the future.");
      return;
    }
    if (form.preparedAt && new Date(form.preparedAt) > new Date()) {
      setError("Preparation time cannot be in the future.");
      return;
    }
    if (form.preparedAt && new Date(form.expiryAt) <= new Date(form.preparedAt)) {
      setError("Expiry must be later than preparation time.");
      return;
    }

    try {
      const body = {
        name: form.name,
        quantity: Number(form.quantity),
        location: form.location,
        category: form.category,
        preparedAt: form.preparedAt,
        expiryAt: form.expiryAt,
        safetyNotes: form.safetyNotes,
      };
      if (editingDonation?.donationId) await updateDonation(editingDonation.donationId, body);
      else await createDonation(body);
      const items = await listMyDonations();
      setDonations(items.map((item) => ({
        id: item.donationId,
        donationId: item.donationId,
        name: item.name,
        quantity: item.quantity,
        location: item.location,
        category: item.category,
        preparedAt: item.preparedAt,
        expiryAt: item.expiryAt,
        safetyNotes: item.safetyNotes || "",
        status: item.status === "AVAILABLE" ? "Available" : "Cancelled",
      })));
      setForm({ name: "", quantity: "", location: "", category: "Meals", preparedAt: "", expiryAt: "", safetyNotes: "" });
      setEditingDonation(null);
      setShowForm(false);
      setActivePage("My Donations");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save donation.");
    }
  };

  const editDonation = async (item: Donation) => {
    if (!item.donationId) return;
    setEditingDonation(item);
    setForm({
      name: item.name,
      quantity: String(item.quantity),
      location: item.location,
      category: item.category || "Meals",
      preparedAt: item.preparedAt ? new Date(item.preparedAt).toISOString().slice(0, 16) : "",
      expiryAt: new Date(item.expiryAt).toISOString().slice(0, 16),
      safetyNotes: item.safetyNotes,
    });
    setShowForm(true);
    setActivePage("Add Food Donation");
  };

  const cancelDonationItem = async (item: Donation) => {
    if (!item.donationId) return;
    if (!window.confirm("Cancel this donation?")) return;
    try {
      await cancelDonation(item.donationId);
      setDonations((previous) =>
        previous.map((entry) => entry.donationId === item.donationId
          ? { ...entry, status: "Cancelled" }
          : entry)
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to cancel donation.");
    }
  };

  const openAddForm = () => {
    setActivePage("Add Food Donation");
    setShowForm(true);
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">♻</div>
          <div>
            <h2>Festive<span>Rescue</span></h2>
            <p>Food Rescue Platform</p>
          </div>
        </div>

        <div className="menu-label">DONOR MENU</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => {
                setActivePage(item.name);
                setShowForm(item.name === "Add Food Donation");
                setError("");
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span>💚</span>
            <h3>Every meal matters!</h3>
            <p>Your surplus food can make a difference in someone's life.</p>
          </div>
          <div className="profile">
            <div className="avatar">{userName.charAt(0).toUpperCase()}</div>
            <div>
              <strong>{userName}</strong>
              <small>Food Donor</small>
            </div>
            <button className="text-button" onClick={onSignOut}>↪</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Donor Portal / {activePage}</span>
            <h2>{activePage}</h2>
          </div>
          <div className="topbar-actions">
            <button className="notification" onClick={() => setActivePage("Notifications")}>
              ♧
              {notificationCount > 0 && <span className="notification-badge">{notificationCount}</span>}
            </button>
            <div className="top-avatar">{userName.charAt(0).toUpperCase()}</div>
          </div>
        </header>

        <section className="welcome-banner">
          <div>
            <span className="welcome-tag">FOOD DONOR PORTAL</span>
            <h1>Welcome, {userName}! 👋</h1>
            <p>Manage your surplus food donations and help reduce food waste.</p>
            <button className="primary-button" onClick={openAddForm}>
              + Add New Donation
            </button>
          </div>
          <div className="welcome-illustration">🥗</div>
        </section>

        {activePage === "Dashboard" && (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top"><span className="stat-icon green">🍱</span></div>
                <p>My Donations</p>
                <h2>{donations.length}</h2>
                <small>Total food listings</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span className="stat-icon purple">🥘</span></div>
                <p>Meals Listed</p>
                <h2>{donations.reduce((sum, item) => sum + item.quantity, 0)}</h2>
                <small>Total meals offered</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span className="stat-icon orange">⏳</span></div>
                <p>Available Donations</p>
                <h2>{donations.filter((item) => item.status === "Available").length}</h2>
                <small>Waiting for NGO requests</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span className="stat-icon blue">🚚</span></div>
                <p>Completed Pickups</p>
                <h2>{tracking.filter((item) => item.status === "DELIVERED").length}</h2>
                <small>Donations delivered to NGOs</small>
              </div>
            </section>

            <section className="panel" style={{ marginTop: "24px", padding: "28px" }}>
              <div className="panel-heading">
                <div>
                  <h2>Getting Started</h2>
                  <p>Three simple steps to rescue surplus food.</p>
                </div>
              </div>
              <div className="activity-item">
                <span className="activity-dot green-dot"></span>
                <div><strong>1. Add your surplus food</strong><p>Share food name, quantity, location and expiry time.</p></div>
              </div>
              <div className="activity-item">
                <span className="activity-dot purple-dot"></span>
                <div><strong>2. Wait for an NGO request</strong><p>Registered NGOs can discover available food.</p></div>
              </div>
              <div className="activity-item">
                <span className="activity-dot orange-dot"></span>
                <div><strong>3. Coordinate the pickup</strong><p>Track collection and delivery updates.</p></div>
              </div>
            </section>
          </>
        )}

        {activePage === "Add Food Donation" && showForm && (
          <section className="panel donation-form-panel">
            <div className="panel-heading">
              <div>
                <h2>Add New Food Donation</h2>
                <p>Provide details about the surplus food you want to donate.</p>
              </div>
            </div>

            <form className="donation-form" onSubmit={addDonation}>
              {error && <p className="form-error full-field">{error}</p>}

              <label>
                Food Name *
                <input required value={form.name} placeholder="Example: Vegetable Biryani"
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>

              <label>
                Quantity (meals) *
                <input required type="number" min="1" value={form.quantity}
                  placeholder="Example: 100"
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </label>

              <label>
                Food Category *
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option>Meals</option><option>Rice & Biryani</option><option>Bakery</option>
                  <option>Fruits</option><option>Snacks</option><option>Other</option>
                </select>
              </label>

              <label className="full-field">
                Pickup Address *
                <input required value={form.location} placeholder="Area, city"
                  onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </label>

              <label>
                Prepared At *
                <input required type="datetime-local" value={form.preparedAt}
                  max={new Date().toISOString().slice(0, 16)}
                  onChange={(e) => setForm({ ...form, preparedAt: e.target.value })} />
              </label>

              <label className="full-field">
                Food Safe Until *
                <input required type="datetime-local" value={form.expiryAt}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={(e) => setForm({ ...form, expiryAt: e.target.value })} />
              </label>

              <label className="full-field">
                Food safety details *
                <textarea required value={form.safetyNotes} maxLength={1000}
                  onChange={(e) => setForm({ ...form, safetyNotes: e.target.value })} />
              </label>

              <div className="full-field form-actions">
                <button type="button" className="cancel-button"
                  onClick={() => { setShowForm(false); setEditingDonation(null); setActivePage("Dashboard"); }}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">{editingDonation ? "Save Changes" : "Save Food Donation"}</button>
              </div>
            </form>
          </section>
        )}

        {activePage === "My Donations" && (
          <section className="panel" style={{ marginTop: "24px", padding: "28px" }}>
            <div className="panel-heading">
              <div>
                <h2>My Food Donations</h2>
                <p>Food listings submitted from your donor account.</p>
              </div>
              <button className="primary-button" onClick={openAddForm}>+ Add Donation</button>
            </div>

            {donations.length === 0 ? (
              <p className="empty-message">You haven't added any donations yet.</p>
            ) : (
              <div className="food-list">
                {donations.map((item) => (
                  <div className="food-row" key={item.id}>
                    <div className="food-picture">🍱</div>
                    <div className="food-details">
                      <h3>{item.name}</h3>
                      <p>📍 {item.location}</p>
                      <small>Safe until: {new Date(item.expiryAt).toLocaleString()}</small>
                    </div>
                    <div className="food-quantity">
                      <strong>{item.quantity}</strong>
                      <small>Meals</small>
                    </div>
                    <div className="food-status">
                      <span className="available">{item.status}</span>
                    </div>
                    {item.status === "Available" && (
                      <div className="ngo-actions">
                        <button className="approve-button" onClick={() => void editDonation(item)}>Edit</button>
                        <button className="reject-button" onClick={() => void cancelDonationItem(item)}>Cancel</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activePage === "Pickup Status" && (
          <section className="panel" style={{ marginTop: "24px", padding: "28px" }}>
            <div className="panel-heading">
              <div><h2>Pickup Status</h2><p>Track collection of your donated food.</p></div>
            </div>
            {tracking.length === 0 ? <p className="empty-message">No pickups have been assigned yet.</p> : tracking.map((item) => (
              <article className="ngo-request-card" key={item.assignmentId}>
                <div>
                  <h3>{item.foodName}</h3>
                  <p>{item.quantity} meals for {item.ngoName}</p>
                  <p>Status: <strong>{item.status.replaceAll("_", " ")}</strong></p>
                  <small>Pickup: {item.pickupLocation} · Delivery: {item.deliveryLocation}</small>
                  <ol>{item.timeline.map((trackingEvent) => <li key={trackingEvent.eventId}>{trackingEvent.status.replaceAll("_", " ")} — {new Date(trackingEvent.createdAt).toLocaleString()}</li>)}</ol>
                </div>
              </article>
            ))}
          </section>
        )}

        {activePage === "Notifications" && (
          <RoleNotifications onNavigate={setActivePage} />
        )}

        <footer className="footer">
          <span>© 2026 Festive Food Rescue</span>
          <span>Reducing waste. Feeding lives. 🌱</span>
        </footer>
      </main>
    </div>
  );
}
