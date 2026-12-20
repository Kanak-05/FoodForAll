
import { useState } from "react";
import "./App.css";
import { publishCoordinatorNotification } from "./notificationService";

type Donation = {
  id: number;
  name: string;
  quantity: number;
  location: string;
  expiryAt: string;
  status: string;
};

type Props = {
  userName: string;
  onSignOut: () => void;
};

export default function DonorDashboard({ userName, onSignOut }: Props) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [form, setForm] = useState({
    name: "",
    quantity: "",
    location: "",
    expiryAt: "",
  });
  const [error, setError] = useState("");

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Add Food Donation", icon: "🍱" },
    { name: "My Donations", icon: "📋" },
    { name: "Pickup Status", icon: "📍" },
    { name: "Notifications", icon: "🔔" },
  ];

  const addDonation = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (new Date(form.expiryAt) <= new Date()) {
      setError("Expiry time must be in the future.");
      return;
    }

    const newDonation: Donation = {
      id: Date.now(),
      name: form.name,
      quantity: Number(form.quantity),
      location: form.location,
      expiryAt: form.expiryAt,
      status: "Available",
    };

    setDonations((previous) => [newDonation, ...previous]);
    publishCoordinatorNotification({
      eventKey: `donor-donation-${newDonation.id}`,
      category: "donation",
      title: "New food donation",
      message: `${userName} submitted ${newDonation.quantity} meals of ${newDonation.name} for pickup at ${newDonation.location}.`,
      targetPage: "Food Donations",
    });
    if (new Date(newDonation.expiryAt).getTime() - Date.now() <= 2 * 60 * 60 * 1000) {
      publishCoordinatorNotification({
        eventKey: `donor-donation-expiry-${newDonation.id}`,
        category: "urgent",
        title: "Food approaching expiry",
        message: `${newDonation.name} from ${userName} is due to expire within two hours.`,
        targetPage: "Food Donations",
      });
    }
    setForm({ name: "", quantity: "", location: "", expiryAt: "" });
    setShowForm(false);
    setActivePage("My Donations");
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
                <h2>0</h2>
                <small>Pickup records will appear here</small>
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

              <label className="full-field">
                Pickup Location *
                <input required value={form.location} placeholder="Area, city"
                  onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </label>

              <label className="full-field">
                Food Safe Until *
                <input required type="datetime-local" value={form.expiryAt}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={(e) => setForm({ ...form, expiryAt: e.target.value })} />
              </label>

              <div className="full-field form-actions">
                <button type="button" className="cancel-button"
                  onClick={() => { setShowForm(false); setActivePage("Dashboard"); }}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Save Food Donation
                </button>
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
            <p className="empty-message">Pickup updates will appear here once an NGO request is approved and a volunteer is assigned.</p>
          </section>
        )}

        {activePage === "Notifications" && (
          <section className="panel" style={{ marginTop: "24px", padding: "28px" }}>
            <div className="panel-heading">
              <div><h2>Notifications</h2><p>Updates about your donations and pickups.</p></div>
            </div>
            <p className="empty-message">You have no new notifications.</p>
          </section>
        )}

        <footer className="footer">
          <span>© 2026 Festive Food Rescue</span>
          <span>Reducing waste. Feeding lives. 🌱</span>
        </footer>
      </main>
    </div>
  );
}
