# Security and privacy

The local application has no sign-in, authentication, workspace authorization, or tenant isolation. Manual opportunities, self-reported profiles, notes, and assessment versions are stored in browser `localStorage`; they are not encrypted, access-controlled, synchronized, or backed up. They are unsuitable for confidential company information, especially on shared devices.

The scorecard sends its numeric dimension scores, mandatory gate states, and optional team-gap text to the configured Go API. Assessment notes and profile fields stay in the browser. The scoring API is stateless and unauthenticated. The browser proxy accepts only the score request; it does not fetch user-provided source URLs. Manual source links are opened in a new tab.

No SAM.gov or USAspending API credential is required or used by the current application. `.env.example` contains empty values for local PostgreSQL configuration; it contains no access token or production credential. Docker Compose requires a locally supplied PostgreSQL password.

The optional Cloudflare Worker exposes read-only public snapshot and R2 report listings after those resources are configured. It does not expose browser-local profiles or assessments. The PostgreSQL schema is not connected to the API. Authentication, CSRF protections, audit logging, secure private-data persistence, rate limiting, and authorization for exports are not implemented.

To report a vulnerability privately, use the [GitHub Security Advisories page](https://github.com/ranajahanzaib/federal-contract-bid-intel/security/advisories/new). See [SECURITY.md](../.github/SECURITY.md) for the reporting policy.
