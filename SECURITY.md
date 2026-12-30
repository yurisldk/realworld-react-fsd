# Security Policy

## Supported Versions

Security fixes are applied only to the latest release on `master`.

| Version           | Supported          |
| ----------------- | ------------------ |
| Latest (`master`) | :white_check_mark: |
| Older releases    | :x:                |

## Reporting a Vulnerability

Please do not open a public GitHub issue for security vulnerabilities.

Instead, report them privately through [GitHub Security Advisories](https://github.com/yurisldk/realworld-react-fsd/security/advisories/new) (`Security` -> `Advisories` -> `Report a vulnerability`).

Please include:

- A description of the vulnerability and its potential impact.
- Steps to reproduce or a minimal proof of concept.
- The affected commit, release tag, or package version.

## What to Expect

This is an educational open-source project maintained on a best-effort basis. You can expect an initial response within 7 days. If the report is confirmed, we will coordinate a fix and public disclosure; if it is out of scope or cannot be reproduced, we will explain why in the advisory thread.

## Scope Notes

Default local development settings in `.env.example`, `docker-compose.yml`, and `webpack.config.js` are intended strictly for local demo use and are not production secrets.
