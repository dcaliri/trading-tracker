## ADDED Requirements

### Requirement: Admin interface availability
The system SHALL provide a web-based admin interface accessible at `/admin` for authorized users.

#### Scenario: Admin accesses the panel
- **WHEN** an authenticated admin user navigates to `/admin`
- **THEN** the system renders the RailsAdmin dashboard

#### Scenario: Non-admin accesses the panel
- **WHEN** an authenticated non-admin user navigates to `/admin`
- **THEN** the system returns a 403 Forbidden response

#### Scenario: Unauthenticated user accesses the panel
- **WHEN** an unauthenticated user navigates to `/admin`
- **THEN** the system redirects to the sign-in page

### Requirement: Managed models
The admin interface SHALL allow managing the following models: Trade, Stock, and Goal.

#### Scenario: Admin views trades
- **WHEN** an admin user opens the Trades section in the admin panel
- **THEN** the system displays a paginated list of trades with sortable columns

#### Scenario: Admin edits a stock
- **WHEN** an admin user updates a Stock record through the admin panel
- **THEN** the system persists the changes and displays a success message

#### Scenario: Admin deletes a goal
- **WHEN** an admin user deletes a Goal record through the admin panel
- **THEN** the system removes the record and displays a success message
