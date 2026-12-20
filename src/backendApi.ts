import { fetchAuthSession } from "aws-amplify/auth";

const API_URL = (import.meta.env.VITE_API_URL || "https://6oevwkcru4.execute-api.ap-south-1.amazonaws.com/Prod")
  .replace(/\/+$/, "");

async function request<T>(endpoint: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  const session = await fetchAuthSession();
  const token = session.tokens?.idToken?.toString();
  if (!token) throw new Error("Please sign in again.");
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: token },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result?.error?.message || result?.message || "API request failed.");
  return result as T;
}

export type BackendDonation = {
  donationId: string;
  donorId: string;
  donorName: string;
  name: string;
  quantity: number;
  remainingQuantity: number;
  location: string;
  category: string;
  preparedAt: string;
  expiryAt: string;
  safetyNotes?: string | null;
  status: "AVAILABLE" | "CANCELLED";
  createdAt: string;
};

export type BackendRequest = {
  requestId: string;
  donationId: string;
  ngoId: string;
  ngoName: string;
  foodName: string;
  location?: string;
  quantity: number;
  beneficiaries?: number;
  message?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
};

export type BackendAssignment = {
  assignmentId: string;
  requestId: string;
  donationId: string;
  ngoId: string;
  volunteerId: string;
  volunteerName: string;
  ngoName: string;
  foodName: string;
  donorId: string;
  donorName: string;
  quantity: number;
  pickupLocation: string;
  deliveryLocation: string;
  status: "ASSIGNED" | "ACCEPTED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "DELAYED" | "UNSUCCESSFUL";
  createdAt: string;
  updatedAt: string;
};

export type BackendNotification = {
  notificationId: string;
  recipientId: string;
  category: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  targetPage?: string;
};

export type BackendTracking = BackendAssignment & {
  timeline: Array<{ eventId: string; status: string; notes?: string | null; createdAt: string }>;
};

export type BackendUserProfile = {
  userId: string;
  email: string;
  fullName: string;
  role: "DONOR" | "NGO" | "VOLUNTEER" | "COORDINATOR";
  status: "PENDING" | "APPROVED" | "REJECTED";
  businessName?: string;
  registrationNumber?: string;
  phone?: string;
  address?: string;
  serviceArea?: string;
  peopleServed?: string;
  availability?: string;
  vehicleAvailable?: string;
  rejectionReason?: string;
};

export const getMyProfile = () =>
  request<{ success: boolean; data: BackendUserProfile }>("/users/me", "GET").then((r) => r.data);
export const createMyProfile = (profile: {
  role: "DONOR" | "NGO" | "VOLUNTEER";
  fullName: string;
  phone: string;
  businessName?: string;
  registrationNumber?: string;
  address?: string;
  serviceArea?: string;
  peopleServed?: string;
  availability?: string;
  vehicleAvailable?: string;
}) =>
  request<{ success: boolean; data: BackendUserProfile }>("/users/profile", "POST", profile).then((r) => r.data);
export const listPendingUsers = () =>
  request<{ success: boolean; count: number; data: BackendUserProfile[] }>("/coordinator/pending-users", "GET").then((r) => r.data);
export const listCoordinatorVolunteers = () =>
  request<{ success: boolean; data: BackendUserProfile[] }>("/coordinator/volunteers", "GET").then((r) => r.data);
export const approveUser = (userId: string) =>
  request<{ success: boolean; data: BackendUserProfile }>(`/coordinator/users/${encodeURIComponent(userId)}/approve`, "POST");
export const rejectUser = (userId: string, reason: string) =>
  request<{ success: boolean; data: BackendUserProfile }>(`/coordinator/users/${encodeURIComponent(userId)}/reject`, "POST", { reason });

export const listDonations = () => request<{ success: boolean; data: BackendDonation[] }>("/donations", "GET").then((r) => r.data);
export const listMyDonations = () => request<{ success: boolean; data: BackendDonation[] }>("/donations/mine", "GET").then((r) => r.data);
export const createDonation = (body: Record<string, unknown>) => request<{ success: boolean; data: BackendDonation }>("/donations", "POST", body);
export const updateDonation = (id: string, body: Record<string, unknown>) => request<{ success: boolean; data: BackendDonation }>(`/donations/${encodeURIComponent(id)}`, "PATCH", body);
export const cancelDonation = (id: string) => request<{ success: boolean }>(`/donations/${encodeURIComponent(id)}`, "DELETE");

export const listNgoRequests = () => request<{ success: boolean; data: BackendRequest[] }>("/ngo-requests", "GET").then((r) => r.data);
export const listMyNgoRequests = () => request<{ success: boolean; data: BackendRequest[] }>("/ngo-requests/mine", "GET").then((r) => r.data);
export const createNgoRequest = (body: Record<string, unknown>) => request<{ success: boolean; data: BackendRequest }>("/ngo-requests", "POST", body);
export const decideNgoRequest = (id: string, status: "APPROVED" | "REJECTED") => request<{ success: boolean; data: BackendRequest }>(`/ngo-requests/${encodeURIComponent(id)}/decision`, "POST", { status });

export const listMyAssignments = () => request<{ success: boolean; data: BackendTracking[] }>("/assignments/mine", "GET").then((r) => r.data);
export const listNgoDeliveries = () => request<{ success: boolean; data: BackendTracking[] }>("/assignments/ngo", "GET").then((r) => r.data);
export const listDonorTracking = () => request<{ success: boolean; data: BackendTracking[] }>("/assignments/donor", "GET").then((r) => r.data);
export const createAssignment = (requestId: string, volunteerId: string) => request<{ success: boolean; data: BackendAssignment }>("/assignments", "POST", { requestId, volunteerId });
export const updateAssignmentStatus = (id: string, status: BackendAssignment["status"], notes?: string) => request<{ success: boolean; data: BackendAssignment }>(`/assignments/${encodeURIComponent(id)}/status`, "POST", { status, notes });
export const listTracking = () => request<{ success: boolean; data: BackendTracking[] }>("/tracking", "GET").then((r) => r.data);

export const listNotifications = () => request<{ success: boolean; data: BackendNotification[] }>("/notifications", "GET").then((r) => r.data);
export const markNotificationRead = (id: string) => request<{ success: boolean }>(`/notifications/${encodeURIComponent(id)}/read`, "POST");
export const markAllNotificationsRead = () => request<{ success: boolean }>("/notifications/read-all", "POST");
