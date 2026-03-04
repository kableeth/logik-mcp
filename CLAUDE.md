# Logik.io MCP Server

Open-source MCP (Model Context Protocol) server that wraps the Logik.io REST API, enabling AI agents to interact with Logik.io CPQ through natural language.

## Tech Stack

- **Language**: TypeScript (strict mode)
- **MCP SDK**: `@modelcontextprotocol/sdk`
- **HTTP Transport**: Express + Streamable HTTP
- **Validation**: Zod schemas for all tool inputs
- **Testing**: Vitest

## Project Structure

```
src/
├── index.ts              # Express app + Streamable HTTP transport
├── server.ts             # MCP server setup + tool registration
├── client/
│   └── logik-client.ts   # Typed Logik API HTTP client
├── tools/
│   ├── runtime/          # Configuration, BOM, Set, Layout tools
│   └── admin/            # Blueprint, Field, Rule, Table tools (Phase 2+)
├── firewall/
│   ├── roles.ts          # Role definitions and permission matrix
│   └── check-access.ts   # Access check function
├── audit/
│   └── logger.ts         # Structured audit logging
└── types/
    ├── logik.ts          # Logik API response/request types
    └── config.ts         # Server configuration types
```

## Commands

```bash
npm run build      # Compile TypeScript to dist/
npm run dev        # Start dev server with watch mode
npm start          # Start production server
npm test           # Run tests with Vitest
npm run typecheck  # Type-check without emitting
```

## Environment Variables

See `.env.example` for all required variables. Key ones:

- `LOGIK_TENANT` — Your Logik.io tenant name
- `LOGIK_SECTOR` — Your Logik.io sector (e.g., "us")
- `LOGIK_RUNTIME_TOKEN` — Runtime Bearer token
- `LOGIK_RUNTIME_ORIGIN` — Origin header for Runtime API
- `LOGIK_ADMIN_TOKEN` — Admin API Bearer token
- `PORT` — Server port (default: 3001)

## Coding Standards

- **One tool per file** in `src/tools/runtime/` and `src/tools/admin/`
- **All tool inputs** validated with Zod schemas
- **Naming**: kebab-case filenames, camelCase variables, PascalCase types/interfaces
- **All API calls** go through `src/client/logik-client.ts` — never call fetch directly from tools
- **Every tool** must check firewall before execution and log to audit after
- **Tool pattern**: Zod schema → firewall check → API call → audit log → MCP response
- **Error handling**: All Logik API errors mapped to typed `LogikApiError` exceptions

## Architecture Decisions

- **Dual-token auth**: Logik uses separate tokens for Runtime (configuration/BOM) and Admin (blueprint/field/rule management) APIs
- **Role-based firewall**: Three roles (admin, configurator, viewer) with tool-category permissions
- **Streamable HTTP transport**: Express serves MCP over HTTP with SSE for notifications
- **Content-Type versioning**: Runtime API defaults to v2 (`application/vnd.logik.cfg-v2+json`) for Product Picker support

## PRD & Plans

- Full PRD: `plans/PRD_Logik_MCP_Server.md`
- Implementation plan: `plans/implementation-plan.md`
