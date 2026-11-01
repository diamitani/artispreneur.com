> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Tool Permissions & Security Policy — Outreach & CRM Manager

## Default Policy
**Default:** `DENY`

## Authorized Tools
### `directory_search`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `create_document`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `composio_integration`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation


## Prohibited Behaviors
- Direct external messaging or email transmission without artist approval
- Unbounded API scraping or bypassing login walls
- Storing or logging plain-text credentials or API tokens
