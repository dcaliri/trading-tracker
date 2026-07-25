## Why

The trading tracker currently lacks a way for administrators to view and manage core data entities like trades, stocks, and goals through a dedicated interface. Building and debugging requires direct database access or ad-hoc Rails console commands, which is slow and error-prone. An admin interface will provide a self-service dashboard for inspecting and managing application data during development and operations.

## What Changes

- Add an admin interface using RailsAdmin (or a similar Rails-native admin framework) to the backend.
- Expose the admin panel at a dedicated route (e.g., `/admin`) with authentication restricted to development/admin use.
- Allow managing trades, stocks, goals, and other core models through the admin UI.
- Update Docker Compose and deployment configuration to make the admin route accessible where needed.

## Capabilities

### New Capabilities
- `admin-interface`: Provides a web-based admin panel for managing application data entities.

### Modified Capabilities
- None.

## Impact

- Backend: New Rails engine/mount for the admin interface, new dependency on an admin gem (e.g., `rails_admin`), and additional routes/controllers.
- Frontend: Minimal direct impact; admin panel is served from the Rails backend.
- Infrastructure: Docker Compose and environment configuration may need updates for admin route access.
- Dependencies: Adds a new Ruby gem to the backend Gemfile.
