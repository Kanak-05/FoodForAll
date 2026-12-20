import { useEffect, useState } from "react";
import App, { type RegisteredAccount } from "./App";
import DonorDashboard from "./DonorDashboard";
import NGODashboard from "./NGODashboard";
import "./Auth.css";
import { publishCoordinatorNotification } from "./notificationService";

type UserRole = "Donor" | "NGO" | "Volunteer" | "Coordinator";
type AccountStatus = "Pending" | "Approved" | "Rejected";

type User = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  status: AccountStatus;
  businessName?: string;
  registrationNumber?: string;
  phone?: string;
  address?: string;
  serviceArea?: string;
  peopleServed?: string;
  availability?: string;
  vehicleAvailable?: string;
};

const demoUsers: User[] = [
  {
    name: "Admin User",
    email: "admin@festiverescue.com",
    password: "Admin123!",
    role: "Coordinator",
    status: "Approved",
  },
  {
    name: "Demo Donor",
    email: "donor@festiverescue.com",
    password: "Donor123!",
    role: "Donor",
    status: "Approved",
  },
  {
    name: "Demo NGO",
    email: "ngo@festiverescue.com",
    password: "Ngo12345!",
    role: "NGO",
    status: "Approved",
  },
  {
    name: "Demo Volunteer",
    email: "volunteer@festiverescue.com",
    password: "Volunteer123!",
    role: "Volunteer",
    status: "Approved",
  },
];

export default function AuthGate() {
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const savedUsers = localStorage.getItem("festiveFoodRescueUsers");
      if (savedUsers) {
        const parsedUsers = JSON.parse(savedUsers) as User[];
        if (Array.isArray(parsedUsers)) {
          // Keep the single built-in Coordinator account available.
          const coordinator = demoUsers.find((user) => user.role === "Coordinator")!;
          const nonCoordinatorUsers = parsedUsers.filter(
            (user) => user.role !== "Coordinator"
          );
          return [coordinator, ...nonCoordinatorUsers];
        }
      }
    } catch (error) {
      console.error("Could not load saved accounts:", error);
    }
    return demoUsers;
  });

  useEffect(() => {
    try {
      localStorage.setItem("festiveFoodRescueUsers", JSON.stringify(users));
    } catch (error) {
      console.error("Could not save accounts:", error);
    }
  }, [users]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [pendingMessage, setPendingMessage] = useState("");
  const [loginRole, setLoginRole] = useState<UserRole | "">("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Donor" as UserRole,
    businessName: "",
    registrationNumber: "",
    phone: "",
    address: "",
    serviceArea: "",
    peopleServed: "",
    availability: "Available",
    vehicleAvailable: "No",
  });

  const handleLogin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPendingMessage("");

    if (!loginRole) {
      setError("Please select your account type.");
      return;
    }

    const user = users.find(
      (item) =>
        item.email.toLowerCase() === form.email.toLowerCase() &&
        item.password === form.password
    );

    if (!user) {
      setError("Incorrect email or password.");
      return;
    }

    if (user.role !== loginRole) {
      setError(
        `This account is registered as ${user.role}. Please select the correct role.`
      );
      return;
    }

    if (user.status === "Pending") {
      setError("Your account is awaiting Coordinator approval.");
      return;
    }

    if (user.status === "Rejected") {
      setError("This registration was not approved. Please contact the Coordinator.");
      return;
    }

    setCurrentUser(user);
  };

  const handleRegister = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPendingMessage("");

    if (form.role === "Coordinator") {
      setError("Coordinator accounts are invitation-only.");
      return;
    }

    if (
      users.some(
        (item) => item.email.toLowerCase() === form.email.toLowerCase()
      )
    ) {
      setError("This email is already registered.");
      return;
    }

    const newUser: User = {
      name: form.name,
      email: form.email,
      password: form.password,
      role: form.role,
      status: form.role === "Donor" ? "Approved" : "Pending",
      businessName: form.businessName,
      registrationNumber: form.registrationNumber,
      phone: form.phone,
      address: form.address,
      serviceArea: form.serviceArea,
      peopleServed: form.peopleServed,
      availability: form.availability,
      vehicleAvailable: form.vehicleAvailable,
    };

    setUsers((previous) => [...previous, newUser]);
    if (newUser.role === "NGO") {
      publishCoordinatorNotification({
        eventKey: `ngo-registration-approval-${newUser.email.toLowerCase()}`,
        category: "approval",
        title: "NGO registration needs approval",
        message: `${newUser.businessName || newUser.name} submitted an NGO registration for coordinator review.`,
        targetPage: "Account Approvals",
      });
    }
    if (newUser.role === "Volunteer") {
      publishCoordinatorNotification({
        eventKey: `volunteer-registration-${newUser.email.toLowerCase()}`,
        category: "volunteer",
        title: "New volunteer registration",
        message: `${newUser.name} registered as a volunteer${newUser.serviceArea ? ` in ${newUser.serviceArea}` : ""}. Account approval is pending.`,
        targetPage: "Account Approvals",
      });
      publishCoordinatorNotification({
        eventKey: `volunteer-approval-${newUser.email.toLowerCase()}`,
        category: "approval",
        title: "Volunteer approval required",
        message: `Review ${newUser.name}'s volunteer registration and approve or reject access.`,
        targetPage: "Account Approvals",
      });
    }

    if (newUser.status === "Pending") {
      setPendingMessage(
        "Registration submitted successfully. Your account is awaiting Coordinator approval. You can sign in after approval."
      );
      setIsRegistering(false);
      setForm({
        name: "",
        email: "",
        password: "",
        role: "Donor",
        businessName: "",
        registrationNumber: "",
        phone: "",
        address: "",
        serviceArea: "",
        peopleServed: "",
        availability: "Available",
        vehicleAvailable: "No",
      });
      return;
    }

    setCurrentUser(newUser);
  };

  const updateAccountStatus = (
    email: string,
    status: "Approved" | "Rejected"
  ) => {
    setUsers((previous) =>
      previous.map((user) =>
        user.email.toLowerCase() === email.toLowerCase()
          ? { ...user, status }
          : user
      )
    );
  };

  const coordinatorAccounts: RegisteredAccount[] = users.map(
    ({ password: _password, ...account }) => account
  );

  if (currentUser?.role === "Coordinator") {
    return (
      <App
        accounts={coordinatorAccounts}
        onUpdateAccountStatus={updateAccountStatus}
        onSignOut={() => setCurrentUser(null)}
      />
    );
  }

  if (currentUser?.role === "Donor") {
    return (
      <DonorDashboard
        userName={currentUser.name}
        onSignOut={() => setCurrentUser(null)}
      />
    );
  }

  if (currentUser?.role === "NGO") {
  return <NGODashboard />;
}

if (currentUser?.role === "Volunteer") {
  return (
    <div className="role-dashboard">
      <div className="role-card">
        <div className="auth-logo">♻</div>
        <p className="auth-tag">FESTIVE FOOD RESCUE</p>
        <h1>Welcome, {currentUser.name}!</h1>
        <p>You are signed in as <strong>Volunteer</strong>.</p>
        <div className="role-message">
          Your Volunteer Dashboard will be connected next.
        </div>
        <button className="auth-button" onClick={() => setCurrentUser(null)}>
          Sign Out
        </button>
      </div>
    </div>
  );
}

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">♻</div>
        <p className="auth-tag">FESTIVE FOOD RESCUE</p>

        <h1>{isRegistering ? "Create Account" : "Welcome Back"}</h1>
        <p className="auth-subtitle">
          {isRegistering
            ? "Register for your role in the food rescue network."
            : "Sign in to your food rescue account."}
        </p>

        <form onSubmit={isRegistering ? handleRegister : handleLogin}>
          {isRegistering && (
            <>
              <label>
                Register As
                <select
                  value={form.role}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value as UserRole,
                    })
                  }
                >
                  <option value="Donor">Food Donor</option>
                  <option value="NGO">NGO / Food Receiver</option>
                  <option value="Volunteer">Volunteer</option>
                </select>
              </label>

              <label>
                {form.role === "Donor"
                  ? "Contact Person Name"
                  : form.role === "NGO"
                    ? "NGO Contact Person"
                    : "Full Name"}
                <input
                  required
                  value={form.name}
                  placeholder="Enter your full name"
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>

              {form.role === "Donor" && (
                <label>
                  Restaurant / Business Name
                  <input
                    required
                    value={form.businessName}
                    placeholder="Enter business name"
                    onChange={(event) =>
                      setForm({ ...form, businessName: event.target.value })
                    }
                  />
                </label>
              )}

              {form.role === "NGO" && (
                <>
                  <label>
                    NGO Name
                    <input
                      required
                      value={form.businessName}
                      placeholder="Enter registered NGO name"
                      onChange={(event) =>
                        setForm({ ...form, businessName: event.target.value })
                      }
                    />
                  </label>

                  <label>
                    NGO Registration Number
                    <input
                      required
                      value={form.registrationNumber}
                      placeholder="Enter registration number"
                      onChange={(event) =>
                        setForm({
                          ...form,
                          registrationNumber: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Number of People Served
                    <input
                      required
                      type="number"
                      min="1"
                      value={form.peopleServed}
                      placeholder="Example: 100"
                      onChange={(event) =>
                        setForm({ ...form, peopleServed: event.target.value })
                      }
                    />
                  </label>
                </>
              )}

              <label>
                Mobile Number
                <input
                  required
                  type="tel"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={form.phone}
                  placeholder="10-digit mobile number"
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                />
              </label>

              <label>
                Email Address
                <input
                  required
                  type="email"
                  value={form.email}
                  placeholder="Enter your email"
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />
              </label>

              <label>
                {form.role === "Donor" ? "Business Address" : "Address"}
                <input
                  required
                  value={form.address}
                  placeholder="Enter your address"
                  onChange={(event) =>
                    setForm({ ...form, address: event.target.value })
                  }
                />
              </label>

              {form.role !== "Donor" && (
                <label>
                  {form.role === "NGO"
                    ? "NGO Service Area"
                    : "Preferred Volunteer Area"}
                  <input
                    required
                    value={form.serviceArea}
                    placeholder="Example: Hadapsar, Pune"
                    onChange={(event) =>
                      setForm({ ...form, serviceArea: event.target.value })
                    }
                  />
                </label>
              )}

              {form.role === "Volunteer" && (
                <>
                  <label>
                    Availability
                    <select
                      value={form.availability}
                      onChange={(event) =>
                        setForm({ ...form, availability: event.target.value })
                      }
                    >
                      <option>Available</option>
                      <option>Weekdays</option>
                      <option>Weekends</option>
                      <option>Evenings</option>
                    </select>
                  </label>

                  <label>
                    Do you have a vehicle?
                    <select
                      value={form.vehicleAvailable}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          vehicleAvailable: event.target.value,
                        })
                      }
                    >
                      <option>No</option>
                      <option>Yes - Two Wheeler</option>
                      <option>Yes - Four Wheeler</option>
                    </select>
                  </label>
                </>
              )}

              <label>
                Create Password
                <input
                  required
                  type="password"
                  minLength={8}
                  value={form.password}
                  placeholder="Minimum 8 characters"
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
              </label>
            </>
          )}

          {!isRegistering && (
            <>
              <label>
                Email Address
                <input
                  required
                  type="email"
                  value={form.email}
                  placeholder="Enter your registered email"
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />
              </label>

              <label>
                Password
                <input
                  required
                  type="password"
                  value={form.password}
                  placeholder="Enter your password"
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
              </label>

              <label>
                Login As
                <select
                  required
                  value={loginRole}
                  onChange={(event) =>
                    setLoginRole(event.target.value as UserRole | "")
                  }
                >
                  <option value="">Select your account type</option>
                  <option value="Donor">Food Donor</option>
                  <option value="NGO">NGO / Food Receiver</option>
                  <option value="Volunteer">Volunteer</option>
                  <option value="Coordinator">Coordinator</option>
                </select>
              </label>
            </>
          )}

          {error && <p className="auth-error">{error}</p>}
          {pendingMessage && <p className="role-message">{pendingMessage}</p>}

          <button className="auth-button" type="submit">
            {isRegistering ? "Create Account" : "Sign In"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering
            ? "Already have an account?"
            : "New to Festive Food Rescue?"}
          <button
            type="button"
            onClick={() => {
              setError("");
              setPendingMessage("");
              setIsRegistering(!isRegistering);
            }}
          >
            {isRegistering ? "Sign In" : "Register"}
          </button>
        </p>

        <p className="auth-footer">
          Together, we can reduce food waste and feed more people.
        </p>
      </div>
    </div>
  );
}
