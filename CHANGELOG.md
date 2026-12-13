# Changelog

All notable changes to Tab Rotator are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Automated packaging, checksum generation and tag-triggered GitHub release workflow.

## [1.5.0] - Unreleased

### Added

- Optional per-window Auto Scroll with three speeds and automatic reversal at vertical boundaries.
- Explicit site authorization, revocation, and fail-closed scrolling leases.
- Tests covering optional permissions, tab isolation, scroll direction and stopping.

### Changed

- Fresh starts immediately activate the leftmost selected tab. Apply and resume retain the active eligible tab or fall back to the leftmost selected tab; the countdown begins after activation.

## [1.4.0] - 2026-12-12

### Added

- Live per-window countdown synchronized with the browser's scheduled rotation alarm, displayed next to Rotation interval.
- Countdown state and formatting regression tests.

## [1.3.1] - 2026-12-12

### Changed

- Dedicated, closer-framed toolbar icons in 16, 24, 32 and 48 px for better visibility when pinned; full mascot artwork is preserved elsewhere.

## [1.3.0] - 2026-12-12

### Added

- Midnight Edition mascot, local icons and violet-accented appearance.
- System, Dark and Light appearance settings persisted locally per profile.
- Distinct Running and Paused status colors and a notifications switch.

### Changed

- Use the local mascot PNG for notification icons.

## [1.2.0] - 2026-12-12

### Added

- Repository documentation, security policy, contribution guidelines, and automated unit tests.
- Current keyboard shortcut in the popup, with a direct link to native browser shortcut settings.
- Optional silent desktop notifications for rotation status and shortcut failures.

## [1.1.1] - 2026-12-12

### Added

- Installed version in the popup footer, read directly from the manifest.

## [1.1.0] - 2026-12-12

### Added

- Browser-scoped keyboard shortcut to start, pause, and resume rotation.
- Customizable shortcut through the browser's extension settings.

## [1.0.0] - 2026-12-12

### Added

- Configurable tab rotation in independent browser windows.
- Selected-tab and all-tabs modes.
- Local preferences, session-specific state, and pause/resume controls.
- Light and dark themes.
- Manifest V3 with no runtime dependencies.

