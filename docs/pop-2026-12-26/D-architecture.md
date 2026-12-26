# Architecture

![How the roster workspace connects](D-architecture.png)

Source: [D-architecture.mmd](D-architecture.mmd).

## The rules it holds to

1. **One reader.** The dashboard, spreadsheet, Ask Artie and MCP all call `loadRosterSnapshot`. A fix or a privacy rule lands everywhere at once.
2. **Consent decides what is read.** If an artist didn't share contracts, the contracts table is never queried for them.
3. **The database holds the seat limit.** `roster_accept_invite` locks the roster row, so two artists can't take the same last seat.
4. **Failed is not empty.** If songs can't be loaded, the page says so. It never says "no songs".
5. **No second agent runtime.** The agent tools here are quick reads. Long agent work stays on the Cloudflare Worker.

## Who can do what

| | Manager | Artist | Anyone else |
|---|---|---|---|
| See shared records | Yes | Their own | No |
| Change what is shared | No | Yes | No |
| Remove from roster | Yes | Yes (leave) | No |
| Change songs, splits or contracts | No | Yes | No |
| Open an invite made for another email | No | No | No |
