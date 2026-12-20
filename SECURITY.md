# Security Policy

## Supported Versions

Only the latest version deployed on the `main` branch receives security updates and fixes.

| Version | Supported |
| ------- | --------- |
| `main` (latest) | Yes |
| Older commits | No |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report suspected vulnerabilities privately using one of the following methods:

1. **GitHub Private Vulnerability Reporting** (if enabled): Use the repository's **Security** tab -> **Report a vulnerability**.
2. **Direct Maintainer Contact**: Reach out to the repository maintainer via their GitHub profile (`@Divyanshgupta2580`) requesting a private channel for a security report.

Please include as much of the following as possible:
- Type of vulnerability (e.g., auth bypass, IDOR, injection, XSS, secret exposure)
- Affected file path, route, or feature
- Steps to reproduce or a minimal proof of concept
- Potential impact

## Response Expectations

- Maintainers will aim to acknowledge reports within **3 business days**.
- Validated issues will be prioritized based on severity and patched on `main`.
- Please allow reasonable time for a fix and disclosure coordination before posting details publicly.

## Security Practices

- Never commit `.env`, `.env.local`, API keys, JWT secrets, or database credentials.
- Report any accidentally exposed credentials immediately so they can be rotated.
- All user-scoped API routes enforce session verification and resource ownership checks.
