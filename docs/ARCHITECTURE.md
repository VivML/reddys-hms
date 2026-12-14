# Current architecture
Single npm package. React/Vite serves a responsive workspace via NestJS static hosting. The NestJS controller owns sessions, transaction boundaries and projections. apps/api/domain.ts validates commands and returns new versions. apps/shared.ts supplies roles, actions and form metadata. The browser loads ExcelJS on demand. PGlite provides local PostgreSQL without a Docker dependency.

The initial implementation uses direct SQL and a hospital event stream instead of the planned Prisma workspace. Split domains, introduce relational projections and database constraints, replace global serialization with scoped transactions and add an OpenAPI client before scaling. No external workers, cloud infrastructure or payment processing.
