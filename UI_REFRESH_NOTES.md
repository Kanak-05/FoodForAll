# UI refresh notes — Festive Food Rescue

## What changed
- Established a shared green-and-white visual system with consistent typography, surfaces, borders, shadows, and spacing.
- Refined Coordinator and Donor navigation, headers, welcome banner, statistic cards, panels, donation rows, forms, and notifications.
- Brought the NGO dashboard into the same visual language, including its sidebar, browse-food cards, request history, statistics, and request modal.
- Polished the Volunteer sign-in landing state without pretending the currently placeholder volunteer workflow is connected.
- Added responsive layouts for tablet and mobile, visible keyboard focus states, reduced-motion support, and subtle hover transitions.
- Replaced the starter global CSS defaults that were introducing oversized type and purple/dark-mode styling.

## Preserved
Existing React components, role routing, local registration/login behavior, coordinator data and state flows, donor donation form/list flows, NGO browse/request flows, and existing handlers were not intentionally removed or rewritten.

## Verification
A production build could not be completed in this environment because the uploaded project did not include installed dependencies and `npm ci` could not finish successfully. Run `npm ci` and then `npm run build` in the project directory on a machine with npm registry access. `npm run lint` should also be run there.
