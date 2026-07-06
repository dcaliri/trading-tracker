## ADDED Requirements

### Requirement: Open positions include server-rendered recommendation
The `/api/v1/open_positions` response SHALL include `recommendation` for each position. The client SHALL NOT compute recommendations locally.

#### Scenario: Client consumes recommendation from API
- **WHEN** system fetches `/api/v1/open_positions`
- **THEN** each position object SHALL contain a top-level `recommendation` string field (`take_profit`, `stop_loss`, `review`, or `hold`)
- **AND** client SHALL NOT implement local threshold math for recommendations

### Requirement: View open positions
The system SHALL display a list of open trades on the Open Positions screen, showing ticker, direction, quantity, entry price, current price, unrealized P/L, % P/L, and recommendation.

#### Scenario: Open positions load on startup
- **WHEN** user opens the Open Positions tab
- **THEN** system fetches `/api/v1/open_positions` and renders a table with at least one row per open trade

#### Scenario: Recommendation badge renders server value
- **WHEN** API returns `recommendation: "take_profit"`
- **THEN** UI SHALL show a readable badge with label "Take Profit" mapped from the server string

### Requirement: Close a trade
The system SHALL allow users to close an open position by entering an exit price and fees.

#### Scenario: Successful close
- **WHEN** user enters a positive exit price and taps Close
- **THEN** system sends a POST to `/api/v1/trades/:id/close` and refreshes the trades list

#### Scenario: Validation prevents negative exit price
- **WHEN** user enters an exit price <= 0
- **THEN** system SHALL disable the Close button or show an inline error

### Requirement: Create a trade
The system SHALL allow users to open a new position by entering ticker, direction, quantity, entry price, broker, and opened-at timestamp.

#### Scenario: Successful creation
- **WHEN** all required fields are filled and valid
- **THEN** system sends a POST to `/api/v1/trades` and navigates back to the trades list

#### Scenario: Tickering auto-capitalization
- **WHEN** user types ticker in lowercase
- **THEN** system SHALL uppercase the ticker before submission

### Requirement: Recommendations update in real time
The system SHALL refresh open positions when a trade change event is received over ActionCable. Refreshed data SHALL include the latest server-rendered recommendation.

#### Scenario: WebSocket refresh after close
- **WHEN** server broadcasts a `trades` channel message
- **THEN** client SHALL reload `/api/v1/open_positions` and replace recommendations with fresh server values
