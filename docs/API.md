# Local browser API
POST /api/v1 with application/json and x-hms header set to 1. All requests carry h (BAY or ELM), branch (Central or North) and op. Login takes data.email, data.password and optional data.code. Hold the returned session cookie. Read returns rows, user and version. Write accepts version, action, optional target id and data keyed by the field names in apps/shared.ts. Refresh after each write. A stale version rejects the entire write. Setup issues a pending TOTP secret. Logout deletes the session. Errors return 400 with error text.

This internal command interface is provisional. Resource-specific endpoints, status codes, durable idempotency keys, pagination and generated OpenAPI documentation are pending.
