# SAUDI BYTE — Security Preflight Execution Results

**Date:** 15 December 2026  
**Branch:** `sb-security-preflight-20261215`  
**Base:** `main` at `145de57b755f5d271c5b8c186da1a4a3e004cf49`  
**Scope:** Dependency security patch, reproducible install, audit, test/build evidence, backup verification, and release readiness.

## Changes made on the isolated branch

- Updated `sharp` from `0.34.3` to `0.35.6`.
- Updated `terser` from `5.43.1` to `5.51.4`.
- Added an isolated GitHub Actions preflight workflow.
- Added a branch-specific Vercel ignore rule for `sb-security-preflight-20261215`.
- Added this execution record.

No merge, production deployment, Supabase change, or local-port interaction was performed.

## Security advisory verification

- sharp 0.34.x is affected by a high-severity librsvg dependency advisory; the sharp 0.35.5 line contains the fix. The branch uses 0.35.6.
- terser 5.x versions before 5.51.3 are affected by CVE-2026-140012 / GHSA-6jpm-p5cq-9q44; the branch uses 5.51.4.

## CSP and Vercel

- The current `main/vercel.json` includes the exact Supabase HTTPS and WSS origins in `connect-src`; no wildcard was needed.
- The branch-specific ignore rule was tested locally: Vercel ignore command returned exit code 1 for this branch (ignore deployment).
- Vercel deployment listing for this branch returned zero deployments.

## Dependency lock and audit blockers

- Current `main` has no `package-lock.json`.
- The execution environment cannot resolve `registry.npmjs.org` or alternate npm registries (DNS `EAI_AGAIN`).
- `npm ci --offline` fails with `ENOTCACHED` because required tarballs are not cached.
- `npm audit --offline` reported zero vulnerabilities from the local offline context, but this is **not** an authoritative online audit and is not counted as a pass.
- A GitHub Actions preflight workflow was added to generate the lockfile, verify integrity hashes, run a clean install, run full audit, execute tests, and run the exact Vercel build. No workflow run was returned for the branch commits, so no CI result or generated main lockfile is claimed.
- The separate RC4 archive's lockfile has 7 registry entries without integrity fields; this lockfile is not the main branch lockfile and must not be substituted for it.

## Local RC4 archive checks

These checks were run against the attached `SAUDI-BYTE-RC4-FINAL.zip` extracted into an isolated workspace, not against a fresh checkout of main:

- JavaScript syntax: 165/165 passed.
- JSON parsing: 12/12 passed.
- `scripts/test-ai-context.cjs`: passed.
- `scripts/test-nexus-final-release.cjs`: 4/4 passed.
- `scripts/test-image-route.cjs`: passed.
- `node --test`: 52 passed, 8 blocked by missing installed packages:
  - `@sparticuz/chromium`
  - `playwright-core`
  - `fflate`
  - `pdf-lib`
- `scripts/test-scan-audit.cjs`: blocked because `@sparticuz/chromium` is not installed.
- `scripts/build-release.cjs`: reached the build step, then stopped because `terser` is not installed in the isolated environment. No build success is claimed.

## Backup verification

The following source archives/reports were not modified; their SHA-256 values were recorded:

- `SAUDI-BYTE-RC4-FINAL.zip`: `7ca2494cfd4ee92e142d75dcffc596baba8e10ad7ff4570fa7133286b0134da4`
- `SAUDI-BYTE-RC4-FINAL-QA.zip`: `eec20892a72b7c4b9d7fde9fa721161280f01ac5383f4bb760daf9da93964cf2`
- `SAUDI-BYTE-RC4-FINAL-AR.md`: `f66aa707e8f9831bc300871d49c9e5b6bc2ba0d0325c4d8d58acc9d014d8322c`
- `BANDAR-MEMO-SITE-RC4-FINAL.txt`: `55a7b63f301b93ba05d5de2c749905c6898fdc36b7a0eb008071c629cf6ae39b`
- `before (1).zip`: `3fad45bb9f7efc41c1df172cdfbc5fcac8c9f6f67056a8d1510dc3f2982a526a`

## Final status

**Not ready for production deployment yet.**

The direct dependency versions are patched on the isolated branch, but a trustworthy lockfile, online npm audit, clean install, complete test suite, and release build are still unverified because npm registry access and a GitHub Actions run were unavailable in this execution. Do not merge or deploy this branch until those gates pass.

The separate RC6 RADAR PATCH 1 project and local ports 8244–8249 were not touched.
