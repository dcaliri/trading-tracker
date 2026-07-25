## 1. Setup

- [x] 1.1 Add `rails_admin` gem to the backend Gemfile
- [x] 1.2 Run `bundle install` in the backend container
- [x] 1.3 Install RailsAdmin configuration with `rails g rails_admin:install`

## 2. Core Implementation

- [x] 2.1 Configure RailsAdmin models (Trade, Goal) in the initializer
- [x] 2.2 Add `admin` boolean flag to the `users` table via migration
- [x] 2.3 Restrict `/admin` route to authenticated admin users only
- [x] 2.4 Mount RailsAdmin engine at `/admin` in the Rails routes

## 3. Verification

- [x] 3.1 Verify admin panel loads in development at `http://localhost:3001/admin`
- [x] 3.2 Verify non-admin users are blocked from accessing `/admin`
- [x] 3.3 Verify CRUD operations work for Trade and Goal in the admin panel
