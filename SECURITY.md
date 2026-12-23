# Security policy

RustonOS is an early alpha, but security reports are taken seriously.

## Supported versions

Only the latest `main` branch and the latest **Distro** artifact are supported. There are no long-term branches yet.

## Reporting a vulnerability

Please **do not open a public issue** for a vulnerability. Report it privately:

1. Open the repository's **Security** tab and choose **Report a vulnerability** (GitHub private advisory), or
2. Contact the maintainers through the links in the repository profile.

Include: affected component, steps to reproduce, impact, and the version/commit you tested.

We will acknowledge the report, investigate, and credit you in the advisory unless you prefer to stay anonymous.

## Scope

In scope:

- the shell (`src/`) - XSS, privilege issues, unsafe handling of untrusted app data;
- `rustonos-appd` and `rustonos-apps` - command injection, bypass of the recipe allowlist, CORS/Host checks;
- `rustonos-sysd` - the `/api/power` allowlist, request parsing, DoS;
- `distro/` - default credentials, sandbox escapes, insecure file permissions;
- `kernel/` - the RustonOS kernel configuration.

Out of scope: third-party applications that RustonOS merely catalogues (report those upstream), issues that require physical access, and the known alpha limitations listed in the README (no disk encryption, no UEFI secure boot, no signed updates).

## Known limitations (not vulnerabilities)

- The disk image is not encrypted.
- There is no update/signature chain yet.
- The two local services are unauthenticated by design: they only accept loopback connections from the local shell origins.
