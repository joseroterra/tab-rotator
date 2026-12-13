# Security Policy

## Supported versions

Security fixes are targeted at the latest maintained release. Upgrade to the latest version before reporting a vulnerability when practical.

## Reporting a vulnerability

Please report vulnerabilities privately to the repository owner through GitHub. If private vulnerability reporting is enabled, use the repository's Security tab. Otherwise, arrange a private contact channel with the maintainer. Do not publish exploit details or sensitive browser data in a public issue.

Include affected versions, browser and operating system, reproduction steps, and impact. Redact credentials, URLs, and other sensitive information. There is no guaranteed response or remediation SLA.

## Security principles

- Minimize extension permissions; justify any new permission in the README and pull request.
- No telemetry, external network communication, remote code, or extraction of page text, forms, cookies or credentials.
- Optional Auto Scroll uses packaged isolated-world top-frame code to inspect only scrolling geometry and scroll positions. Scheme/hostname patterns are derived from tab URLs in memory; never persist or transmit full URLs.
- No registered content scripts, required host permissions, or incognito access. Optional scripting and HTTP(S) site access require explicit user authorization. Request only displayed exact hosts; revocation and short leases stop scrolling.
- Treat tab titles and runtime messages as untrusted input.
- Preserve isolation between windows and profiles.
- Keep runtime dependencies at zero.

Review source changes and run tests before distributing a release. Automated checks and source review are not substitutes for independent security auditing or real-browser validation.
