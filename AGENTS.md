# Agent instructions

## Project and source of truth

Tab Rotator is a lightweight, local-first Chromium extension for automatic tab rotation, particularly for dashboards and monitoring screens. The canonical source is this repository (`joseroterra/tab-rotator`). Work from the current branch and inspect existing files and relevant issues before changing anything. Do not reconstruct code from old chat messages or ZIP archives.

Read [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md), and `manifest.json` before making relevant changes. The manifest is the authoritative installed version. GitHub issues track planned work; the changelog records shipped changes. Do not assume proposed features or releases already exist.

## Architecture

- `manifest.json`: Manifest V3, permissions, extension entry points, and browser-scoped shortcut.
- `background.js`: service worker, alarm scheduling, per-window session state, message handling, and shortcut lifecycle.
- `rotation.js`: pure tab-selection and rotation logic.
- `notifications.js`: optional local status notifications with best-effort dismissal; failures must not affect rotation.
- `shortcut.js`: read the browser-managed toggle binding and open native shortcut settings.
- `popup.html`, `popup.js`, `popup.css`: settings UI, Midnight appearance, status, and installed version.
- `auto-scroll.js`: optional site-scoped isolated-world scrolling, speed normalization, and short authorization leases.
- `countdown.js`: read the actual per-window alarm and format its remaining time; never schedule rotation from the popup.
- `theme.js`: normalize and apply the System, Dark or Light preference.
- `icons/`: local mascot PNGs and separate optimized toolbar icons; preserve the approved Midnight identity.
- `tests/`: regression tests using the native Node.js test runner.
- `scripts/package.py`: explicit runtime-file packaging and SHA-256 checksum generation.
- `.github/workflows/ci.yml`: automated validation and packaging.
- `.github/workflows/release.yml`: version-tag-driven publication after checks pass.

Keep responsibilities separate. Prefer simple, readable native JavaScript, HTML and CSS; no build step, framework, or runtime dependencies. Use Chromium extension APIs instead of OS-level simulated keystrokes.

## Behavioral invariants

- Rotation is opt-in and independent per browser window and profile.
- Do not steal window focus when activating a tab. Never rotate a tab in an unintended window.
- Support selected tabs and optional inclusion of newly opened tabs; respect tab-strip order. Fresh starts activate the leftmost eligible tab. Apply and resume preserve the active eligible tab or fall back to the leftmost eligible tab. Pause does not activate a tab; schedule a new interval after initial activation.
- Keep interval validation (30 seconds to 24 hours), pause/resume, and the configurable browser-scoped toggle shortcut. The default is Ctrl+Shift+Y.
- Keep persistent defaults local and window/tab identifiers session-scoped. Do not automatically resume a previous browser session using stale identifiers.
- Auto Scroll is off by default and scoped to the active eligible tab in a configured window. Stop on pause, hidden page or expired authorization; never scroll on an ungranted site. Grants are profile-wide; speed and enable state are window-local.
- Account for service worker suspension, closed or moved tabs, and fewer than two eligible tabs.
- Keep the popup accessible, preserve the Midnight palette and System/Dark/Light options, and display the version dynamically from the manifest. Theme preference is local to the browser profile. Keep the close-framed toolbar icon distinct from the full mascot artwork.

Target Brave and Chromium 120+; Linux, NixOS and niri are the primary environment. Do not claim compatibility with additional browsers or versions without evidence.

## Security and privacy

Follow SECURITY.md and least privilege. The baseline permissions are `alarms`, `storage`, and `tabs`; the latter exposes tab metadata and must be used only as needed. The maintainer approved `notifications` as an optional permission only; request it through an explicit user gesture and revoke it when disabled. The maintainer explicitly approved optional scripting and HTTP(S) host permissions for Auto Scroll. Request only displayed exact scheme/hostname patterns on an explicit user gesture; never request wildcard host grants. Use only packaged isolated-world top-frame code for scrolling geometry. Do not collect page text, form values, cookies or credentials. URLs may be read transiently for host checks only; never persist or transmit full URLs. No required host permissions, registered content scripts, incognito access, telemetry, remote code or external network requests. Do not introduce new permissions or relax these constraints without explicit maintainer approval and a documented rationale.

Validate messages and inputs, render untrusted titles with textContent, and preserve isolation and serialized state changes. Never commit secrets or personal browser data. Keep GitHub Actions permissions minimal and third-party actions pinned to immutable commit SHAs.

## Workflow and validation

1. Inspect current code, documentation, tests, and relevant issues; make the smallest coherent change.
2. Add or update regression tests for changed behavior. Preserve unrelated changes.
3. Run the following commands with Node.js 22 or newer:

   ```bash
   node --check background.js
   node --check rotation.js
   node --check popup.js
   node --check shortcut.js
   node --check notifications.js
   node --check theme.js
   node --check countdown.js
   node --check auto-scroll.js
   node --test tests/*.test.mjs
   python3 scripts/package.py
   ```

4. For runtime changes, verify the manifest and test in a real browser when available: popup, shortcut, two windows, separate profiles, pause/resume, and restart behavior as applicable.
5. Review the diff for security, update relevant documentation and the Unreleased changelog for user-visible changes, and report actual validation results. If a test cannot be run, state that explicitly. Never report an unverified CI run or browser test as passed.

Use focused branches and prefer pull requests for ongoing changes. Follow Conventional Commits with concise imperative English descriptions (e.g. `fix(rotation): handle closed tabs`). Do not rewrite history, force-push, merge a PR, or bypass protections without explicit authorization.

## Releases and communication

Use Semantic Versioning and Keep a Changelog. Keep the manifest version, changelog, tag and release consistent. Follow CONTRIBUTING.md's release checklist and package only runtime files. A version tag on main triggers release publication, so treat pushing a tag as a release action. Never claim that a ZIP, GitHub release or CI run exists without verifying it. Do not bump versions, create tags, publish releases, choose or change a license, or change repository visibility unless authorized by the maintainer.

Write code, comments, UI strings, commit messages, issues and repository documentation in English. Communicate with the maintainer in Brazilian Portuguese unless requested otherwise. Summarize changes, tests, outstanding limitations and decisions requiring approval.
