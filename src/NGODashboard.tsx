
import { useState } from "react";
import type { FormEvent } from "react";
import { publishCoordinatorNotification } from "./notificationService";

type FoodDonation = {
  id: number;
  name: string;
  category: string;
  quantity: number;
  location: string;
  expiry: string;
};

type FoodRequest = {
  id: number;
  foodName: string;
  quantity: number;
  beneficiaries: number;
  message: string;
  status: string;
  requestedAt: string;
};

export default function NGODashboard() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [selectedFood, setSelectedFood] =
    useState<FoodDonation | null>(null);

  const [requestQuantity, setRequestQuantity] = useState("");
  const [beneficiaries, setBeneficiaries] = useState("");
  const [requestMessage, setRequestMessage] = useState("");

  const [donations] = useState<FoodDonation[]>([
    {
      id: 1,
      name: "Fresh Vegetable Meals",
      category: "Vegetarian",
      quantity: 100,
      location: "Pune",
      expiry: "Today, 9 PM",
    },
    {
      id: 2,
      name: "Fresh Bread Packets",
      category: "Bakery",
      quantity: 50,
      location: "Hadapsar",
      expiry: "Today, 10 PM",
    },
  ]);

  const filteredDonations = donations.filter((food) => {
    const matchesSearch =
      food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      food.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      food.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleFoodRequest = (e: FormEvent<HTMLFormElement>) => {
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

    const newRequest: FoodRequest = {
    id: Date.now(),
    foodName: selectedFood.name,
    quantity,
    beneficiaries: people,
    message: requestMessage,
    status: "Pending",
    requestedAt: new Date().toLocaleString("en-IN"),
    };

    setRequests((previous) => [...previous, newRequest]);
    publishCoordinatorNotification({
      eventKey: `ngo-food-request-${newRequest.id}`,
      category: "ngo-request",
      title: "New NGO food request",
      message: `An NGO requested ${newRequest.quantity} units of ${newRequest.foodName} for ${newRequest.beneficiaries} beneficiaries.`,
      targetPage: "NGO Requests",
    });
    publishCoordinatorNotification({
      eventKey: `ngo-food-request-approval-${newRequest.id}`,
      category: "approval",
      title: "NGO request needs approval",
      message: `A request for ${newRequest.quantity} units of ${newRequest.foodName} is awaiting coordinator review.`,
      targetPage: "NGO Requests",
    });

    setSelectedFood(null);
    setRequestQuantity("");
    setBeneficiaries("");
    setRequestMessage("");
    setActiveTab("My Requests");

    alert("Food request submitted successfully!");
  };

  const menu = [
    "Dashboard",
    "Browse Food",
    "My Requests",
    "Deliveries",
    "Profile",
  ];

  return (
    <div className="ngo-dashboard">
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
          <p>Welcome to your NGO Dashboard</p>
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
                <p>Awaiting donor response</p>
              </div>

              <div className="ngo-stat-card">
                <span>Deliveries</span>
                <h3>0</h3>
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
                <option value="Vegetarian">Vegetarian</option>
                <option value="Bakery">Bakery</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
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
              <strong>Request ID:</strong> #{request.id}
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
            <p>No active deliveries.</p>
          </section>
        )}

        {activeTab === "Profile" && (
          <section>
            <h2>NGO Profile</h2>
            <p>Manage your organisation details here.</p>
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
