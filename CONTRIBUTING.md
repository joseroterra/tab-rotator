# Contributing

## Development

Use native JavaScript, HTML, and CSS with Manifest V3. No build step or third-party runtime dependencies. Use Node.js 22 or newer to run tests.

```bash
node --test tests/*.test.mjs
node --check background.js
node --check rotation.js
node --check popup.js
node --check shortcut.js
node --check notifications.js
node --check theme.js
node --check countdown.js
node --check auto-scroll.js
python3 scripts/package.py
```

Load the repository as an unpacked extension in a Chromium-based browser for integration testing.

## Commit conventions

Follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

```text
<type>(<optional scope>): <description>
```

Use concise, imperative English descriptions.

| Type | Purpose |
| --- | --- |
| feat | New functionality |
| fix | Bug fix |
| docs | Documentation |
| refactor | Internal code restructuring |
| test | Tests |
| ci | Continuous integration |
| chore | Repository maintenance |
| perf | Performance improvements |
| style | Formatting without behavior changes |

Examples:

```text
feat(rotation): support per-tab intervals
fix(shortcuts): preserve window-specific settings
docs: update installation instructions
test(rotation): cover closed tabs
```

Use focused branches such as `feat/per-tab-intervals` and `fix/shortcut-toggle`. Prefer pull requests for subsequent changes. Document breaking changes using the Conventional Commits breaking-change notation.

## Release checklist

- Run syntax checks and unit tests.
- Test the popup, shortcut, notifications (granted and denied), appearance modes, countdown synchronization, pinned toolbar icon, and two independent windows in a real browser.
- Test Auto Scroll on authorized and denied sites, direction reversal, speed, pause/resume, tab switches, revocation, navigation and dashboard scroll containers.
- Test starting from an excluded tab, starting from a later selected tab, applying changes and resuming with eligible and excluded active tabs; verify countdown starts after activation.
- Verify permissions and review for new network communication.
- Update the manifest version according to SemVer and document changes in CHANGELOG.md.
- Run `python3 scripts/package.py` (Python 3.9+); verify the installable ZIP and SHA-256 checksum in `dist/`.
- After review, merge into main and push a matching annotated `vMAJOR.MINOR.PATCH` tag only with maintainer authorization. The release workflow checks the tag against the manifest, validates the code and packages the runtime before creating a GitHub release.
- Verify the workflow and download assets. Do not assume a release was published just because a tag was created.
