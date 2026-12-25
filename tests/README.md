# Project Tests

This folder uses Node.js's built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx --test` (already installed in `devDependencies` — zero extra testing packages required).

## Running Tests

```bash
npm test
```

## Folder Structure

- `tests/auth/` — Authentication, JWT session token, and verification logic tests.
- `tests/api/` — Backend service, geospatial utilities, and API validation tests.
