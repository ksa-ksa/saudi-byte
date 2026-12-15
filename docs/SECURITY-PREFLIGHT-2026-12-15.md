# SAUDI BYTE — Security Preflight (15 Dec 2026)

This branch is an isolated, non-production validation branch.

- Branch: `sb-security-preflight-20261215`
- Base: `main`
- Scope: update only `sharp` and `terser`, generate a reproducible npm lockfile, audit all dependencies, run the full Node test suite, and execute the exact Vercel build command.
- Vercel: this branch is explicitly skipped by `ignoreCommand` (exit code 0); named approved preview branches and Production retain their existing build behavior.
- Production, Supabase, the local ports 8244–8249, and the separate RC6 RADAR PATCH 1 work are out of scope.

Dependency targets:
- `sharp@0.35.6` (the 0.35 line includes the security fix; see the current advisory record).
- `terser@5.51.4` (at or above the fixed 5.51.3 release).

The lockfile is committed only if lockfile integrity verification, clean install, full npm audit, tests, and the release build all pass. Audit and test evidence is uploaded as a GitHub Actions artifact regardless of the result.

No production deployment or merge is performed by this branch.


## CI correction (15 Dec 2026)

Two earlier Actions runs confirmed that lock generation, integrity checks (126 package entries), `npm ci` (79 packages installed), `npm audit` (0 vulnerabilities), `npm ls`, and the exact Vercel build all succeeded. The overall workflow failed only in the test stage because the suite ran before `public/` was generated and parallel browser tests raced over the extracted Chromium binary (`ENOENT public/index.html`, `ETXTBSY`, and `ldd /tmp/chromium` errors). The workflow now runs the exact build before the full Node test suite and serializes the suite with `--test-concurrency=1`. This is a test orchestration correction, not a test deletion or bypass.
