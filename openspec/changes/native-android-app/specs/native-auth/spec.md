## ADDED Requirements

### Requirement: Biometric or PIN lock
The system SHALL offer an optional device-level authentication screen before exposing trading data.

#### Scenario: Biometric prompt on cold start when enabled
- **WHEN** user has enabled lock in settings and launches the app from a killed state
- **THEN** system SHALL show the biometric prompt immediately (fingerprint / face)

#### Scenario: Fallback to PIN after biometric failure
- **WHEN** biometric authentication fails or is unavailable
- **THEN** system SHALL fall back to a 4-6 digit PIN entry screen

#### Scenario: Authentication state persists while app is backgrounded
- **WHEN** user backgrounds and returns to the app within 60 seconds
- **THEN** system SHALL NOT re-prompt for biometric or PIN

#### Scenario: Re-authentication after 60 seconds
- **WHEN** user backgrounds the app for more than 60 seconds
- **THEN** system SHALL re-prompt for biometric or PIN before showing the dashboard

### Requirement: Auth timeout configuration
The system SHALL persist the timeout setting in local device storage.

#### Scenario: Timeout preference is remembered
- **WHEN** user changes timeout from 60 seconds to Never
- **THEN** system SHALL store the preference in device storage and apply it on next launch
