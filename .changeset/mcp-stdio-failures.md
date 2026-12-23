---
"@vitest-agent/mcp": patch
---

## Bug Fixes

* The server exits 1 when its client closes stdout, instead of retrying the write. Closing stdin still exits 0
* A request with an invalid `id`, such as `null`, is answered with JSON-RPC error `-32600`, and a line that is not valid UTF-8 with `-32700`. The session continues after either
