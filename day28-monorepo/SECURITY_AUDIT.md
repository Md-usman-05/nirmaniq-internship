# Security Audit

| Area                      | Risk     | OWASP                         | Status / fix                                                                                                                                                         |
| ------------------------- | -------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JWT and admin credentials | Critical | A02 Cryptographic Failures    | Removed hardcoded fallback and plaintext login. API now fails fast for required environment variables and verifies salted scrypt hashes with timing-safe comparison. |
| Route authorization       | High     | A01 Broken Access Control     | Added Roles decorator/guard; JWT guard precedes role guard; project deletion requires PM.                                                                            |
| Inputs and SQL search     | High     | A03 Injection                 | Global whitelist validation is enabled; UUID and integer pipes are used; TypeORM bindings are retained and ILIKE wildcards are escaped.                              |
| Error/dev exposure        | Medium   | A05 Security Misconfiguration | Swagger, simulated error, and expired-token helper remain development-only.                                                                                          |
| Brute force               | Medium   | A07 Authentication Failures   | Global API 100/min, auth 5/min, uploads 50/min; health is exempt.                                                                                                    |
| Headers and XSS           | Medium   | A05/A03                       | Helmet and backend/frontend CSP headers are configured; no unsafe DOM/eval patterns found.                                                                           |
| Upload metadata           | High     | A01/A03                       | Authentication, filename allow-list, MIME allow-list, and 1-byte–5 MiB bounds added.                                                                                 |

## SQL injection comparison

Vulnerable: `where("p.name ILIKE '%" + search + "%'")`

Fixed: `andWhere("p.name ILIKE :q ESCAPE '\\\\'", { q })`; user input is bound and literal `%`, `_`, and backslashes are escaped before wrapping with wildcards.

## Backlog

- Move JWT storage from localStorage to HttpOnly secure cookies with CSRF protection.
- Persist in-memory tower progress to PostgreSQL with ownership checks.
- Supply `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` from the test environment when running Playwright.
