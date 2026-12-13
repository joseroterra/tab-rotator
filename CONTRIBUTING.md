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
- Test the popup, shortcut, notifications (granted and denied), and two independent windows in a real browser.
- Verify permissions and review for new network communication.
- Update the manifest version according to SemVer and document changes in CHANGELOG.md.
- Package only extension runtime files in the installable ZIP.
- Create a matching Git tag and release after validation.
