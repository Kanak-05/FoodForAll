# Coordinator Notifications — Implementation Notes

## Implemented

- Replaced the Coordinator's seeded demo notification array with an event-driven notification store.
- Added a bell badge with the unread count, a dropdown preview, and a dedicated Notifications page.
- Added All / Unread / Read filters, category filtering, newest-first ordering, Mark as read, Mark all as read, and Open navigation actions.
- Added notification categories for food donations, NGO requests, approvals, volunteer registrations, pickup updates, delivery updates, urgent alerts and system events.
- Added duplicate protection using stable event keys.
- Added local persistence and same-browser-tab synchronization using `localStorage`, the browser `storage` event and an in-app event.
- Connected donor donation creation, NGO food requests, NGO/volunteer registration, coordinator NGO approval actions, and food-tracking status changes.
- Added delivery states for Delayed and Unsuccessful so the Coordinator can record those outcomes and generate corresponding alerts.
- Added urgent expiry notifications when a new donation is due to expire within two hours.
- Replaced static Coordinator activity examples with the latest real notification records.

## Modified / added files

- `src/notificationService.ts` — new notification model, persistence, deduplication and subscription service.
- `src/CoordinatorNotifications.tsx` — new reusable notification list, filters and actions.
- `src/App.tsx` — Coordinator bell, unread badge, dropdown, dedicated page and Coordinator-side event hooks.
- `src/AuthGate.tsx` — volunteer and NGO registration events.
- `src/DonorDashboard.tsx` — donor donation event publishing.
- `src/NGODashboard.tsx` — NGO food request event publishing.
- `src/App.css` — responsive notification and delivery-status styling.

## Existing architecture / backend finding

The inspected project contains a React/Vite frontend with account data stored in browser `localStorage`. No backend API client, server routes, database integration, or notification endpoint was present in the supplied project. This implementation therefore uses a reusable browser-persistent notification service.

Notifications persist across refreshes and synchronize between tabs on the same browser origin. This is not a secure cross-user or cross-device notification backend: localStorage is accessible to the browser profile and cannot enforce coordinator-only authorization. For production deployment, add an authenticated backend notification API/database with server-side coordinator authorization, event creation in donor/NGO/volunteer workflows, and real-time delivery (e.g. WebSocket/SSE or polling). Do not treat the localStorage implementation as a substitute for that authorization layer.

## Events that still require backend / workflow support

- Volunteer accept/start actions cannot be emitted from a volunteer workflow because the supplied Volunteer experience is currently a placeholder.
- Unassigned pickup alerts require a real assignment state and a scheduled server-side expiry/assignment monitor.
- Automatic delayed/unsuccessful delivery events require volunteer-side status updates or an operations process. The Coordinator can currently set these statuses in Food Tracking, which creates the notification.

## Build verification

`npm run build` was attempted. It stopped before compiling application code because the dependency installation in this environment was incomplete and TypeScript could not resolve `vite/client` and `node` type definitions. Run `npm ci` in an environment with npm registry access, then `npm run build` and `npm run lint`.
