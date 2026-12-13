<p align="center"><img src="icons/icon-128.png" width="128" height="128" alt="Tab Rotator Midnight mascot"></p>

# Tab Rotator - Midnight Edition

A lightweight, local-first Chromium extension that automatically cycles through selected tabs in a browser window.

**Version 1.5.0 · Manifest V3 · Zero runtime dependencies**

Built for dashboards, monitoring screens, and everyday browsing. Rotate tabs without simulating keystrokes or stealing window focus.

## Midnight Edition

Midnight introduces a dark-anime identity and a violet-accented interface while keeping the extension lightweight and local-first. The mascot appears in the popup and desktop notifications. Dedicated, closely framed toolbar icons make it easier to recognize the extension when pinned.

Choose **Appearance** in the popup:

| Theme | Behavior |
| --- | --- |
| System (default) | Follows the operating system's color scheme. |
| Dark | Forces the Midnight dark palette. |
| Light | Forces the light palette with violet accents. |

The appearance preference is saved locally per browser profile. Running is green; Paused is amber. The dark palette uses `#0D1117` for the background, `#161B22` for surfaces and `#7C3AED` for the primary accent.

## Features

- Set a rotation interval from 30 seconds to 24 hours, with a live countdown to the next scheduled rotation.
- Choose specific tabs or include all tabs, including newly opened tabs.
- Start, pause, and resume rotation with a customizable keyboard shortcut.
- Manage rotations independently in each window and browser profile.
- Follow the current tab-strip order.
- Choose System, Dark or Light appearance; preferences are saved per profile.
- Display the installed version directly in the popup.
- Optional silent desktop status notifications.
- Optional Auto Scroll with three speeds, automatic direction reversal and explicit site authorization.

## Installation

Use the installable ZIP from [Releases](https://github.com/joseroterra/tab-rotator/releases) when a published release is available. Extract it to a permanent directory and load the inner `tab-rotator` folder. Alternatively, clone the repository as described below. v1.4.0 is the published stable release. v1.5.0 Auto Scroll is under review and requires browser validation.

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

On first shortcut use, all currently open tabs are selected using the saved default interval and inclusion mode (five minutes by default). Subsequent toggles retain the window's selection and interval. A fresh start (including first shortcut use) immediately activates the leftmost selected tab. Applying changes or resuming preserves the active tab if it is still eligible; otherwise it activates the leftmost selected tab. Pausing never changes the active tab. The new countdown starts after the chosen tab is activated, and Auto Scroll follows that tab when enabled.

## Rotation countdown

The timer to the right of **Rotation interval** displays the remaining time until the actual per-window Chromium alarm. It refreshes once per second while the popup is open, uses MM:SS (HH:MM:SS for intervals of an hour or more), and shows --:-- while stopped or paused. Reopening the popup does not restart rotation. Applying settings or resuming starts a fresh interval. The display stays at 00:00 if the browser delays a due alarm; it does not predict a new deadline. The countdown does not require additional permissions.

## Auto Scroll

Auto Scroll is off by default and configured independently per window. Enable it, select Slow (30 px/s), Medium (60 px/s) or Fast (120 px/s), click **Authorize selected sites**, and approve the browser permission prompt. Click Start rotation or Apply changes. The active eligible tab scrolls down and reverses at the bottom and top. Pause and tab switches stop scrolling; resuming begins from the current position. A short authorization lease expires if the extension cannot validate the tab.

Only the displayed HTTP(S) scheme/hostname patterns are requested, covering paths and ports on each host. Grants are profile-wide; authorize new hosts separately. **Revoke Auto Scroll access** removes optional scripting and site grants in the profile without revoking notifications. Previously granted sites may be authorized without another prompt. Unauthorized and restricted pages still rotate normally. Auto Scroll uses the document scrolling element, falling back to a large visible vertical container when needed. Iframes, shadow DOM and custom virtual scrolling may not work. Hidden pages do not scroll.

## Status notifications

Enable **Show status notifications** in the popup and approve the optional browser permission. This applies to the current profile, not just the window. Notifications confirm successful starts, pauses, resumes and settings changes, and report shortcut failures. No alerts are sent on routine tab switches. The extension requests dismissal after about three seconds; display and timing depend on the browser and desktop notification service. Turn the setting off to revoke the optional permission. Rotation works without notifications.

## Privacy and security

Tab Rotator makes no intentional external network requests and has no runtime dependencies. Optional Auto Scroll injects only the packaged scrolling function in the isolated world of an authorized top-level tab. It reads geometry and scroll positions, not text, form values, cookies or credentials. No host permissions are required at installation.

| Permission | Purpose |
| --- | --- |
| `alarms` | Schedule rotations using Chromium's alarm API. |
| `storage` | Save preferences locally and keep window-specific state in session storage. |
| `tabs` | Read tab titles for selection and derive scheme/hostname patterns for optional Auto Scroll. Full URLs are not persisted or transmitted. |
| `notifications` (optional) | Display local status messages; requested only when enabled. |
| `scripting` (optional) | Run the local scrolling function on authorized tabs. |
| HTTP(S) host access (optional) | Request individual selected hosts with a user gesture; never request a wildcard host grant. |

Incognito access is disabled. Chromium may display a browsing-history permission warning for `tabs`.

## Limitations

- Rotation must be enabled independently per window.
- Restarting the browser, reloading/updating the extension, or closing the window stops the rotation. Default interval, inclusion mode and appearance are retained.
- Browser throttling or system suspension may delay alarms.
- With fewer than two eligible tabs, rotation skips the current tick.
- Reopen the popup to refresh its tab list.
- Automatic page refresh is not currently supported.

## Development

The extension uses native JavaScript, HTML and CSS, with Manifest V3 and no runtime build step. Run `python3 scripts/package.py` to generate a versioned installable ZIP and SHA-256 checksum under `dist/`. CI validates the code, tests and package. A matching version tag on main triggers the release workflow.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and commit conventions, [CHANGELOG.md](CHANGELOG.md) for version history, and [SECURITY.md](SECURITY.md) for reporting security issues.

## License

No public license has been selected yet. All rights are reserved by the respective rights holders until licensing terms are established.
