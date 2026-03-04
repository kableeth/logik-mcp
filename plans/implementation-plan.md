# Logik.io MCP Server — Implementation Plan

## Context

Logik.io is a CPQ (Configure, Price, Quote) product configurator. Managing Logik resources currently requires manual navigation of the Admin Console. This project builds an open-source MCP server that wraps the Logik.io REST API, enabling AI agents (Claude, Cursor, etc.) to interact with Logik through natural language.

---

## Phase 1: Runtime Core (Current)

### Architecture

```
src/
├── index.ts              # Express app + Streamable HTTP transport
├── server.ts             # MCP server setup + tool registration
├── client/
│   └── logik-client.ts   # Typed Logik API HTTP client
├── tools/
│   ├── runtime/          # 10 runtime tools (configuration, BOM, set, layout)
│   └── admin/            # Phase 2+
├── firewall/
│   ├── roles.ts          # Role definitions (admin, configurator, viewer)
│   └── check-access.ts   # Access check enforcement
├── audit/
│   └── logger.ts         # Structured JSON audit logging
└── types/
    ├── logik.ts          # Logik API types
    └── config.ts         # Server configuration
```

### Runtime Tools (Phase 1)

| Tool | Logik Endpoint | Category |
|------|----------------|----------|
| `start_configuration` | POST `/api/{blueprint}/configuration` | runtime_write |
| `get_configuration` | GET `/api/{blueprint}/configuration/{uuid}` | runtime_read |
| `update_configuration` | PATCH `/api/{blueprint}/configuration/{uuid}` | runtime_write |
| `save_configuration` | PATCH `/api/{blueprint}/configuration/{uuid}?save=true` | runtime_write |
| `get_set` | GET `/api/{blueprint}/configuration/{uuid}/sets/{set}` | runtime_read |
| `get_bom` | GET `/api/{blueprint}/configuration/{uuid}/bom` | runtime_read |
| `get_sales_bom` | GET `/api/{blueprint}/configuration/{uuid}/bom?type=sales` | runtime_read |
| `get_manufacturing_bom` | GET `/api/{blueprint}/configuration/{uuid}/bom?type=manufacturing` | runtime_read |
| `get_custom_bom` | GET `/api/{blueprint}/configuration/{uuid}/bom?type=custom` | runtime_read |
| `get_layout` | GET `/api/layout/{blueprint}` | runtime_read |

### Role-Based Access Control

| Role | runtime_write | runtime_read | admin_read | admin_write |
|------|:---:|:---:|:---:|:---:|
| admin | Y | Y | Y | Y |
| configurator | Y | Y | - | - |
| viewer | - | Y | - | - |

### Key Design Decisions

- **Dual-token auth**: Logik uses separate Runtime and Admin API tokens
- **Content-Type v2 by default**: `application/vnd.logik.cfg-v2+json` for Product Picker support
- **Streamable HTTP transport**: Express serves MCP over HTTP with SSE for notifications
- **One tool per file**: Each tool exports schema, metadata, and handler function
- **Firewall + Audit wrapping**: `server.ts` wraps every handler with access check and audit logging

---

## Phase 2: Admin Read Operations (Planned)

- Admin API Token authentication
- Blueprint, Field, Rule, Managed Table list/get tools
- Impact analysis queries
- Pagination support

## Phase 3: Admin Write Operations (Planned)

- Create/update/delete tools for all admin resources
- Blueprint deployment with confirmation
- Rule cloning, CSV import/export
- Destructive operation safeguards

## Phase 4: Advanced Workflows (Planned)

- Matrix loader import
- Async job status polling
- Enrichment script management
- Performance optimization (caching)

---

## Environment Variables

```
LOGIK_TENANT          # Logik.io tenant name
LOGIK_SECTOR          # Logik.io sector (e.g., "us")
LOGIK_RUNTIME_TOKEN   # Runtime Bearer token
LOGIK_RUNTIME_ORIGIN  # Origin header for Runtime API
LOGIK_ADMIN_TOKEN     # Admin API Bearer token (Phase 2+)
PORT                  # Server port (default: 3001)
LOGIK_USER_ROLE       # User role: admin | configurator | viewer
LOGIK_USER_ID         # User ID for audit logging
```

---

*See `plans/PRD_Logik_MCP_Server.md` for the full PRD with all 65+ planned tools.*
