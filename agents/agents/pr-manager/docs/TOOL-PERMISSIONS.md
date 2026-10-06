# Tool Permissions & Security Policy — PR Manager

## Default Policy
**Default:** `DENY`

## Authorized Tools
### `create_document`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `directory_search`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `composio_integration`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation


## Prohibited Behaviors
- Direct external messaging or email transmission without artist approval
- Unbounded API scraping or bypassing login walls
- Storing or logging plain-text credentials or API tokens
