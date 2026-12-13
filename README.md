# Tab Rotator

A lightweight, local-first Chromium extension that automatically cycles through selected tabs in a browser window.

**Version 1.2.0 · Manifest V3 · Zero runtime dependencies**

Built for dashboards, monitoring screens, and everyday browsing. Rotate tabs without simulating keystrokes or stealing window focus.

## Midnight Edition (v1.3.0 preview)

Midnight Edition introduces a dark-anime identity and a refined violet-accented interface while keeping the extension lightweight and local-first.

> Availability: v1.3.0 is currently distributed as a local test ZIP. The source in this pull request is still v1.2.0; the Midnight runtime files and icons have not yet been synchronized. These features describe the preview package, not an official GitHub release.

### Appearance

In the Midnight preview, open the popup and choose **Appearance**:

| Theme | Behavior |
| --- | --- |
| System (default) | Follows the operating system's color scheme. |
| Dark | Forces the Midnight dark palette. |
| Light | Forces the light palette with violet accents. |

The appearance preference is saved locally per browser profile and does not change the rotation settings of individual windows.

### Visual identity

- Silver-haired anime mascot with a dark hoodie and violet rotation motif.
- Local PNG icons (16, 32, 48 and 128 px) for the browser toolbar and extension manager.
- Matching mascot in the popup header and desktop notifications.
- Green Running and amber Paused indicators, with a switch for optional notifications.

The Midnight dark palette uses `#0D1117` for the background, `#161B22` for surfaces and `#7C3AED` for the primary accent.

### Testing the preview

Extract the supplied v1.3.0 ZIP into a permanent directory, replace the existing extension files, then click **Reload** at `brave://extensions`. Confirm that the popup displays v1.3.0 and test System, Dark and Light modes, the shortcut and status notifications.

The visual changes require no additional permissions, remote assets, or runtime dependencies. Real-browser validation is still pending.

## Features

- Set a rotation interval from 30 seconds to 24 hours.
- Choose specific tabs or include all tabs, including newly opened tabs.
- Start, pause, and resume rotation with a customizable keyboard shortcut.
- Manage rotations independently in each window and browser profile.
- Follow the current tab-strip order.
- Support light and dark system themes.
- Display the installed version directly in the popup.
- Optional silent desktop status notifications.

## Installation

Requires a Chromium-based browser version 120 or later. Designed for Brave on Linux (including NixOS and niri); other Chromium browsers have not been exhaustively tested.

```bash
git clone https://github.com/joseroterra/tab-rotator.git
```

1. Open `brave://extensions` (or `chrome://extensions` in Chrome).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the cloned directory containing `manifest.json`.
4. Optionally pin the extension to the toolbar.

Install the extension in each browser profile where you want to use it. Keep the directory in a permanent location. To update, pull the latest changes and click **Reload** on the extension card.

## Usage

1. Open the popup in the browser window you want to rotate.
2. Choose the interval and at least two tabs.
3. Click **Start rotation**.
4. Use **Pause** or **Resume rotation** to control the timer.

| Shortcut | Action |
| --- | --- |
| Ctrl + Shift + Y | Start, pause, or resume rotation in the current window |

The popup displays the currently assigned shortcut (or Not assigned). Click **Change** to open the browser's native shortcut settings. You can also customize the shortcut at `brave://extensions/shortcuts` (Chrome: `chrome://extensions/shortcuts`). It is browser-scoped by default, not a global OS shortcut. If the key combination conflicts with another binding, choose an available one.

On first shortcut use, all currently open tabs are selected using the saved default interval and inclusion mode (five minutes by default). Subsequent toggles retain the window's selection and interval. Applying settings or resuming starts a new interval.

## Status notifications

Enable **Show status notifications** in the popup and approve the optional browser permission. This applies to the current profile, not just the window. Notifications confirm successful starts, pauses, resumes and settings changes, and report shortcut failures. No alerts are sent on routine tab switches. The extension requests dismissal after about three seconds; display and timing depend on the browser and desktop notification service. Turn the setting off to revoke the optional permission. Rotation works without notifications.

## Privacy and security

Tab Rotator does not intentionally send data to external services, inject content scripts, or access page contents. It has no host permissions or runtime dependencies.

| Permission | Purpose |
| --- | --- |
| `alarms` | Schedule rotations using Chromium's alarm API. |
| `storage` | Save preferences locally and keep window-specific state in session storage. |
| `tabs` | Read tab titles for selection. This permission also exposes URL metadata, though the extension does not read or store URLs. |
| `notifications` (optional) | Display local status messages; requested only when enabled. |

Incognito access is disabled. Chromium may display a browsing-history permission warning for `tabs`.

## Limitations

- Rotation must be enabled independently per window.
- Restarting the browser, reloading/updating the extension, or closing the window stops the rotation. Default interval and inclusion mode are retained.
- Browser throttling or system suspension may delay alarms.
- With fewer than two eligible tabs, rotation skips the current tick.
- Reopen the popup to refresh its tab list.
- Automatic page refresh is not currently supported.

## Development

The extension uses native JavaScript, HTML and CSS, with Manifest V3 and no build step.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and commit conventions, [CHANGELOG.md](CHANGELOG.md) for version history, and [SECURITY.md](SECURITY.md) for reporting security issues.

## License

No public license has been selected yet. All rights are reserved by the respective rights holders until licensing terms are established.
