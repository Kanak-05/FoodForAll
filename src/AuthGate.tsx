import { useEffect, useState } from "react";
import {
  confirmSignUp,
  fetchAuthSession,
  signIn,
  signOut as cognitoSignOut,
  signUp,
} from "aws-amplify/auth";
import App, { type RegisteredAccount } from "./App";
import DonorDashboard from "./DonorDashboard";
import NGODashboard from "./NGODashboard";
import VolunteerDashboard from "./VolunteerDashboard";
import "./Auth.css";
import {
  approveUser,
  createMyProfile,
  getMyProfile,
  listCoordinatorVolunteers,
  listPendingUsers,
  rejectUser,
  type BackendUserProfile,
} from "./backendApi";

type UserRole = "Donor" | "NGO" | "Volunteer" | "Coordinator";
type AccountStatus = "Pending" | "Approved" | "Rejected";
const roleLabels: Record<BackendUserProfile["role"], UserRole> = {
  DONOR: "Donor",
  NGO: "NGO",
  VOLUNTEER: "Volunteer",
  COORDINATOR: "Coordinator",
};

type User = {
  userId: string;
  name: string;
  email: string;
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

const roleFromProfile = (role: BackendUserProfile["role"]): UserRole => roleLabels[role];

const userFromProfile = (profile: BackendUserProfile): User => ({
  userId: profile.userId,
  name: profile.fullName,
  email: profile.email,
  role: roleFromProfile(profile.role),
  status: profile.status === "APPROVED" ? "Approved" : profile.status === "REJECTED" ? "Rejected" : "Pending",
  businessName: profile.businessName,
  registrationNumber: profile.registrationNumber,
  phone: profile.phone,
  address: profile.address,
  serviceArea: profile.serviceArea,
  peopleServed: profile.peopleServed,
  availability: profile.availability,
  vehicleAvailable: profile.vehicleAvailable,
});

export default function AuthGate() {
  const [coordinatorUsers, setCoordinatorUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState("");
  const [isSessionLoading, setIsSessionLoading] = useState(true);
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

  const loadCoordinatorUsers = async () => {
    const [pending, volunteers] = await Promise.all([
      listPendingUsers(),
      listCoordinatorVolunteers(),
    ]);
    const uniqueProfiles = new Map<string, BackendUserProfile>();
    [...pending, ...volunteers].forEach((profile) => uniqueProfiles.set(profile.userId, profile));
    setCoordinatorUsers([...uniqueProfiles.values()].map(userFromProfile));
  };

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const session = await fetchAuthSession();
        if (!session.tokens?.idToken || !active) return;
        const profile = await getMyProfile();
        if (!active) return;
        const user = userFromProfile(profile);
        setCurrentUser(user);
        if (user.role === "Coordinator") await loadCoordinatorUsers();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not restore your session.");
      } finally {
        if (active) setIsSessionLoading(false);
      }
    };
    void restoreSession();
    return () => { active = false; };
  }, []);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPendingMessage("");

    if (!loginRole) {
      setError("Please select your account type.");
      return;
    }

    try {
      const result = await signIn({ username: form.email.trim().toLowerCase(), password: form.password });
      if (!result.isSignedIn) {
        setError("Additional sign-in verification is required. Complete the Cognito verification flow and try again.");
        return;
      }
      const profile = await getMyProfile();
      const user = userFromProfile(profile);
      if (user.role !== loginRole) {
        await cognitoSignOut();
        setError(`This account is registered as ${user.role}. Select the correct role.`);
        return;
      }
      if (user.status !== "Approved") {
        await cognitoSignOut();
        setError(user.status === "Pending"
          ? "Your account is awaiting Coordinator approval."
          : "This registration was not approved. Please contact the Coordinator.");
        return;
      }
      setCurrentUser(user);
      if (user.role === "Coordinator") await loadCoordinatorUsers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    }
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPendingMessage("");

    if (form.role === "Coordinator") {
      setError("Coordinator accounts are invitation-only.");
      return;
    }

    try {
      await signUp({
        username: form.email.trim().toLowerCase(),
        password: form.password,
        options: {
          userAttributes: { email: form.email.trim().toLowerCase() },
        },
      });
      setAwaitingConfirmation(true);
      setPendingMessage("A verification code has been sent to your email.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Registration failed.");
    }
  };

  const handleConfirmRegistration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      if (!emailConfirmed) {
        await confirmSignUp({
          username: form.email.trim().toLowerCase(),
          confirmationCode: confirmationCode.trim(),
        });
        setEmailConfirmed(true);
      }
      const session = await fetchAuthSession();
      if (!session.tokens?.idToken) {
        const result = await signIn({ username: form.email.trim().toLowerCase(), password: form.password });
        if (!result.isSignedIn) throw new Error("Complete Cognito sign-in verification before continuing.");
      }
      let profile: BackendUserProfile;
      try {
        profile = await createMyProfile({
          role: form.role.toUpperCase() as "DONOR" | "NGO" | "VOLUNTEER",
          fullName: form.name.trim(),
          phone: form.phone,
          businessName: form.businessName,
          registrationNumber: form.registrationNumber,
          address: form.address,
          serviceArea: form.serviceArea,
          peopleServed: form.peopleServed,
          availability: form.availability,
          vehicleAvailable: form.vehicleAvailable,
        });
      } catch (createError) {
        try {
          profile = await getMyProfile();
        } catch {
          throw createError;
        }
      }
      setCurrentUser(userFromProfile(profile));
      setEmailConfirmed(false);
      setAwaitingConfirmation(false);
      setIsRegistering(false);
      setPendingMessage("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Email verification failed.");
    }
  };

  const updateAccountStatus = async (
    email: string,
    status: "Approved" | "Rejected",
    reason?: string
  ) => {
    const target = coordinatorUsers.find((user) => user.email.toLowerCase() === email.toLowerCase());
    if (!target) {
      setError("Could not locate the user profile to update.");
      return;
    }
    try {
      if (status === "Approved") await approveUser(target.userId);
      else await rejectUser(target.userId, reason || "");
      await loadCoordinatorUsers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update account status.");
    }
  };

  const coordinatorAccounts: RegisteredAccount[] = coordinatorUsers.map((user) => ({
    name: user.name,
    email: user.email,
    userId: user.userId,
    role: user.role,
    status: user.status,
    businessName: user.businessName,
    registrationNumber: user.registrationNumber,
    phone: user.phone,
    address: user.address,
    serviceArea: user.serviceArea,
    peopleServed: user.peopleServed,
    availability: user.availability,
    vehicleAvailable: user.vehicleAvailable,
  }));

  const handleSignOut = async () => {
    try {
      await cognitoSignOut();
      setCurrentUser(null);
      setCoordinatorUsers([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign out.");
    }
  };

  if (isSessionLoading) {
    return <div className="auth-page"><div className="auth-card">Restoring your secure session…</div></div>;
  }

  if (currentUser?.role === "Coordinator") {
    return (
      <App
        accounts={coordinatorAccounts}
        onUpdateAccountStatus={updateAccountStatus}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (currentUser?.role === "Donor") {
    return (
      <DonorDashboard
        userName={currentUser.name}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (currentUser?.role === "NGO") {
    return <NGODashboard profile={currentUser} />;
}

if (currentUser?.role === "Volunteer") {
  return (
    <VolunteerDashboard
      userName={currentUser.name}
      onSignOut={() => void handleSignOut()}
    />
  );
}

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">♻</div>
        <p className="auth-tag">FESTIVE FOOD RESCUE</p>

        <h1>{awaitingConfirmation ? "Verify Your Email" : isRegistering ? "Create Account" : "Welcome Back"}</h1>
        <p className="auth-subtitle">
          {awaitingConfirmation
            ? "Enter the confirmation code sent to your email."
            : isRegistering
            ? "Register for your role in the food rescue network."
            : "Sign in to your food rescue account."}
        </p>

        <form onSubmit={awaitingConfirmation ? handleConfirmRegistration : isRegistering ? handleRegister : handleLogin}>
          {awaitingConfirmation && (
            <label>
              Email verification code
              <input
                autoComplete="one-time-code"
                required
                value={confirmationCode}
                onChange={(event) => setConfirmationCode(event.target.value)}
              />
            </label>
          )}
          {isRegistering && !awaitingConfirmation && (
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
                  minLength={12}
                  value={form.password}
                  placeholder="At least 12 characters"
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
              </label>
            </>
          )}

          {!isRegistering && !awaitingConfirmation && (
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
            {awaitingConfirmation ? emailConfirmed ? "Retry Profile Setup" : "Verify Email and Continue" : isRegistering ? "Create Account" : "Sign In"}
          </button>
        </form>

        {!awaitingConfirmation && <p className="auth-switch">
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
        </p>}

        <p className="auth-footer">
          Together, we can reduce food waste and feed more people.
        </p>
      </div>
    </div>
  );
}
