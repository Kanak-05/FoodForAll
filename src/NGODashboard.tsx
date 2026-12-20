
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  createNgoRequest,
  listDonations,
  listMyNgoRequests,
  listNgoDeliveries,
  listNotifications,
  type BackendNotification,
  type BackendTracking,
} from "./backendApi";
import RoleNotifications from "./RoleNotifications";

type FoodDonation = {
  id: number;
  backendId?: string;
  name: string;
  category: string;
  quantity: number;
  location: string;
  expiry: string;
};

type FoodRequest = {
  id: number;
  requestId: string;
  foodName: string;
  quantity: number;
  beneficiaries: number;
  message: string;
  status: string;
  requestedAt: string;
};

type Props = {
  profile: {
    name: string;
    email: string;
    businessName?: string;
    registrationNumber?: string;
    phone?: string;
    address?: string;
    serviceArea?: string;
    peopleServed?: string;
  };
};

export default function NGODashboard({ profile }: Props) {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [selectedFood, setSelectedFood] =
    useState<FoodDonation | null>(null);

  const [requestQuantity, setRequestQuantity] = useState("");
  const [beneficiaries, setBeneficiaries] = useState("");
  const [requestMessage, setRequestMessage] = useState("");

  const [donations, setDonations] = useState<FoodDonation[]>([]);
  const [backendError, setBackendError] = useState("");
  const [deliveries, setDeliveries] = useState<BackendTracking[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    Promise.all([listDonations(), listMyNgoRequests(), listNgoDeliveries(), listNotifications()])
      .then(([donationItems, requestItems, deliveryItems, notificationItems]) => {
        setDonations(donationItems.map((item, index) => ({
          id: index + 1,
          backendId: item.donationId,
          name: item.name,
          category: item.category,
          quantity: item.remainingQuantity,
          location: item.location,
          expiry: new Date(item.expiryAt).toLocaleString(),
        })));
        setRequests(requestItems.map((item, index) => ({
          id: index + 1,
          requestId: item.requestId,
          foodName: item.foodName,
          quantity: item.quantity,
          beneficiaries: item.beneficiaries || 0,
          message: item.message || "",
          status: item.status.charAt(0) + item.status.slice(1).toLowerCase(),
          requestedAt: new Date(item.createdAt).toLocaleString(),
        })));
        setDeliveries(deliveryItems);
        setNotificationCount(notificationItems.filter((item: BackendNotification) => !item.read).length);
      })
      .catch((caught) => setBackendError(caught instanceof Error ? caught.message : "Unable to load backend records."));
  }, []);

  useEffect(() => {
    const refreshNotificationCount = () => {
      listNotifications()
        .then((items) => setNotificationCount(items.filter((item) => !item.read).length))
        .catch((caught) => setBackendError(caught instanceof Error ? caught.message : "Unable to refresh notifications."));
    };
    window.addEventListener("backend-notifications-change", refreshNotificationCount);
    return () => window.removeEventListener("backend-notifications-change", refreshNotificationCount);
  }, []);

  const filteredDonations = donations.filter((food) => {
    const matchesSearch =
      food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      food.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      food.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleFoodRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedFood) return;

    const quantity = Number(requestQuantity);
    const people = Number(beneficiaries);

    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > selectedFood.quantity
    ) {
      alert("Please enter a valid quantity within the available amount.");
      return;
    }

    if (!Number.isInteger(people) || people <= 0) {
      alert("Please enter a valid number of beneficiaries.");
      return;
    }

    try {
      if (!selectedFood.backendId) throw new Error("This listing is not connected to the backend.");
      await createNgoRequest({
        donationId: selectedFood.backendId,
        quantity,
        beneficiaries: people,
        message: requestMessage,
      });
      const [donationItems, requestItems] = await Promise.all([listDonations(), listMyNgoRequests()]);
      setDonations(donationItems.map((item, index) => ({
        id: index + 1,
        backendId: item.donationId,
        name: item.name,
        category: item.category,
        quantity: item.remainingQuantity,
        location: item.location,
        expiry: new Date(item.expiryAt).toLocaleString(),
      })));
      setRequests(requestItems.map((item, index) => ({
        id: index + 1,
        requestId: item.requestId,
        foodName: item.foodName,
        quantity: item.quantity,
        beneficiaries: item.beneficiaries || 0,
        message: item.message || "",
        status: item.status.charAt(0) + item.status.slice(1).toLowerCase(),
        requestedAt: new Date(item.createdAt).toLocaleString(),
      })));
      setSelectedFood(null);
      setRequestQuantity("");
      setBeneficiaries("");
      setRequestMessage("");
      setActiveTab("My Requests");
    } catch (caught) {
      setBackendError(caught instanceof Error ? caught.message : "Unable to submit request.");
      return;
    }
  };

  const menu = [
    "Dashboard",
    "Browse Food",
    "My Requests",
    "Deliveries",
    "Notifications",
    "Profile",
  ];

  return (
    <div className="ngo-dashboard">
      {backendError && <p className="empty-message">{backendError}</p>}
      <aside className="ngo-sidebar">
        <h2>Festive Food Rescue</h2>
        <p>NGO Panel</p>

        {menu.map((item) => (
          <button
            key={item}
            onClick={() => setActiveTab(item)}
            className={activeTab === item ? "active" : ""}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="ngo-main">
        <header>
          <h1>{activeTab}</h1>
          <p>Welcome to your NGO Dashboard{notificationCount > 0 ? ` · ${notificationCount} unread notifications` : ""}</p>
        </header>

        {activeTab === "Dashboard" && (
          <section>
            <h2>Overview</h2>

            <div className="ngo-stats-grid">
              <div className="ngo-stat-card">
                <span>Available Donations</span>
                <h3>{donations.length}</h3>
                <p>Food listings available</p>
              </div>

              <div className="ngo-stat-card">
                <span>My Requests</span>
                <h3>{requests.length}</h3>
                <p>Total food requests</p>
              </div>

              <div className="ngo-stat-card">
                <span>Pending Requests</span>
                <h3>
                  {requests.filter((r) => r.status === "Pending").length}
                </h3>
                <p>Awaiting Coordinator review</p>
              </div>

              <div className="ngo-stat-card">
                <span>Deliveries</span>
                <h3>{deliveries.filter((delivery) => delivery.status === "DELIVERED").length}</h3>
                <p>Completed deliveries</p>
              </div>
            </div>

            <div className="ngo-activity-card">
              <h3>Recent Activity</h3>
              {requests.length === 0 ? (
                <p>No recent activity to display.</p>
              ) : (
                requests.slice().reverse().map((request) => (
                  <p key={request.id}>
                    Requested {request.quantity} units of {request.foodName}
                  </p>
                ))
              )}
            </div>
          </section>
        )}

        {activeTab === "Browse Food" && (
          <section>
            <h2>Available Food Donations</h2>

            <p className="ngo-section-subtitle">
              Find surplus food donations available in your area.
            </p>

            <div className="ngo-filter-bar">
              <input
                type="text"
                placeholder="Search food or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Meals">Meals</option>
                <option value="Rice & Biryani">Rice & Biryani</option>
                <option value="Bakery">Bakery</option>
                <option value="Fruits">Fruits</option>
                <option value="Snacks">Snacks</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="ngo-food-grid">
              {filteredDonations.length > 0 ? (
                filteredDonations.map((food) => (
                  <article className="ngo-food-card" key={food.id}>
                    <div className="ngo-food-card-top">
                      <span className="ngo-category-tag">
                        {food.category}
                      </span>

                      <span className="ngo-available-tag">
                        Available
                      </span>
                    </div>

                    <h3>{food.name}</h3>

                    <div className="ngo-food-details">
                      <p>
                        <strong>Quantity:</strong> {food.quantity}
                      </p>
                      <p>
                        <strong>Location:</strong> {food.location}
                      </p>
                      <p>
                        <strong>Expiry:</strong> {food.expiry}
                      </p>
                    </div>

                    <button onClick={() => setSelectedFood(food)}>
                      Request Food
                    </button>
                  </article>
                ))
              ) : (
                <p>No matching food donations found.</p>
              )}
            </div>
          </section>
        )}


{activeTab === "My Requests" && (
  <section>
    <h2>My Food Requests</h2>

    <p className="ngo-section-subtitle">
      Track all your submitted food requests.
    </p>

    {requests.length === 0 ? (
      <div className="ngo-activity-card">
        <p>No food requests submitted yet.</p>
      </div>
    ) : (
      <div className="ngo-requests-grid">
        {requests.map((request) => (
          <article className="ngo-history-card" key={request.id}>
            <div className="ngo-request-card-header">
              <h3>{request.foodName}</h3>
              <span className="ngo-pending-badge">
                {request.status}
              </span>
            </div>

            <p>
              <strong>Request ID:</strong> {request.requestId}
            </p>

            <p>
              <strong>Quantity:</strong> {request.quantity}
            </p>

            <p>
              <strong>Beneficiaries:</strong> {request.beneficiaries}
            </p>

            <p>
              <strong>Message:</strong> {request.message || "No message"}
            </p>

            <p>
              <strong>Requested On:</strong> {request.requestedAt}
            </p>
          </article>
        ))}
      </div>
    )}
  </section>
)}


        {activeTab === "Deliveries" && (
          <section>
            <h2>Food Deliveries</h2>
            {deliveries.length === 0 ? <p>No deliveries linked to your requests yet.</p> : deliveries.map((item) => (
              <article className="ngo-history-card" key={item.assignmentId}>
                <h3>{item.foodName}</h3>
                <p>{item.quantity} units · Volunteer: {item.volunteerName}</p>
                <p>Status: <strong>{item.status.replaceAll("_", " ")}</strong></p>
                <p>Pickup: {item.pickupLocation} · Delivery: {item.deliveryLocation}</p>
                <ol>{item.timeline.map((trackingEvent) => <li key={trackingEvent.eventId}>{trackingEvent.status.replaceAll("_", " ")} — {new Date(trackingEvent.createdAt).toLocaleString()}</li>)}</ol>
              </article>
            ))}
          </section>
        )}

        {activeTab === "Notifications" && (
          <RoleNotifications onNavigate={setActiveTab} />
        )}

        {activeTab === "Profile" && (
          <section>
            <h2>NGO Profile</h2>
            <p>Organization account details</p>
            <dl>
              <dt>Contact person</dt><dd>{profile.name}</dd>
              <dt>Email</dt><dd>{profile.email}</dd>
              <dt>Organization</dt><dd>{profile.businessName || "Not provided"}</dd>
              <dt>Registration number</dt><dd>{profile.registrationNumber || "Not provided"}</dd>
              <dt>Phone</dt><dd>{profile.phone || "Not provided"}</dd>
              <dt>Address</dt><dd>{profile.address || "Not provided"}</dd>
              <dt>Service area</dt><dd>{profile.serviceArea || "Not provided"}</dd>
              <dt>People served</dt><dd>{profile.peopleServed || "Not provided"}</dd>
            </dl>
          </section>
        )}
      </main>

      {selectedFood && (
        <div className="ngo-request-overlay">
          <form
            className="ngo-request-form"
            onSubmit={handleFoodRequest}
          >
            <h2>Request Food</h2>

            <p>
              Food: <strong>{selectedFood.name}</strong>
            </p>

            <p>
              Available Quantity: {selectedFood.quantity}
            </p>

            <label>Required Quantity</label>
            <input
              type="number"
              min="1"
              max={selectedFood.quantity}
              value={requestQuantity}
              onChange={(e) => setRequestQuantity(e.target.value)}
              required
            />

            <label>Number of Beneficiaries</label>
            <input
              type="number"
              min="1"
              value={beneficiaries}
              onChange={(e) => setBeneficiaries(e.target.value)}
              required
            />

            <label>Request Message</label>
            <textarea
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              placeholder="Explain your food requirement..."
            />

            <div className="ngo-request-actions">
              <button type="submit">Submit Request</button>

              <button
                type="button"
                onClick={() => setSelectedFood(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
