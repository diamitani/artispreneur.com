# Tool Permissions & Security Policy — Distribution Manager

## Default Policy
**Default:** `DENY`

## Authorized Tools
### `catalog_lookup`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `create_document`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation

### `firecrawl_scrape`
- **Permission:** Scoped execution within tenant boundary
- **Side Effects:** Read-only / Staged write requiring user confirmation


## Prohibited Behaviors
- Direct external messaging or email transmission without artist approval
- Unbounded API scraping or bypassing login walls
- Storing or logging plain-text credentials or API tokens
