## Context

The trading tracker is a Rails + Vue application with no administrative interface. Currently, developers and operators manage data through the Rails console, direct database queries, or ad-hoc scripts. As the application grows (trades, stocks, goals, quotes), this approach becomes unsustainable. We need a standard, maintainable admin UI to inspect and manage core entities.

The backend already uses Rails with PostgreSQL, Redis, and ActionCable. The frontend is a separate Vite/Vue dev server. An admin interface fits naturally into the Rails backend as a mounted engine.

## Goals / Non-Goals

**Goals:**
- Provide a web-based admin panel for managing core data entities (trades, stocks, goals, etc.).
- Restrict access to the admin panel to development and authorized production users.
- Minimize custom UI work by leveraging an established Rails admin gem.
- Keep the admin panel separate from the main API/frontend.

**Non-Goals:**
- Building a custom admin UI from scratch.
- Replacing the existing frontend or API.
- Adding complex multi-tenant or role-based access control beyond basic admin authentication.

## Decisions

- **Tooling: Use RailsAdmin**
  - Rationale: RailsAdmin is a mature, widely-used Rails engine that provides a drop-in admin interface for ActiveRecord models. It requires minimal configuration and supports customization where needed. Alternatives like ActiveAdmin were considered, but RailsAdmin has simpler setup and fewer conventions to fight against.

- **Authentication: Devise + simple admin flag**
  - Rationale: The project already uses Devise for user authentication (or will). Adding an `admin` boolean flag to users and restricting the admin route to authenticated admins is straightforward and sufficient for current needs. More complex RBAC is out of scope.

- **Route: Mount at `/admin`**
  - Rationale: Standard convention, easy to proxy or firewall in production, and clearly separated from the API namespace (`/api/v1`).

- **Models exposed: Trade, Stock, Goal, and related core models**
  - Rationale: These are the primary entities operators need to inspect and manage. The admin panel can be extended later as new models are added.

## Risks / Trade-offs

- [Gem bloat / maintenance] → Pin RailsAdmin to a stable version and monitor for security advisories.
- [Production data exposure] → Restrict `/admin` to development by default; require explicit env var to enable in production.
- [Performance on large datasets] → Configure pagination and disable risky bulk actions if needed.
