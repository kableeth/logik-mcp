# Product Requirements Document: Logik.io MCP Server

**Document Version:** 1.0  
**Date:** March 4, 2026  
**Author:** Sam Becker / Claude  
**Status:** Draft — Under Review  
**Project:** HOS (Holland Operations System)  
**Related Documents:** HOS MCP Architecture Document, HOS PRD, Salesforce MCP Server PRD

---

## 1. Executive Summary

### 1.1 Problem Statement

Holland Nameplate's quoting process relies heavily on Logik.io, a CPQ (Configure, Price, Quote) product configurator built on the Salesforce platform. Today, managing Logik — creating and updating Blueprints, Fields, Rules, Managed Tables, and Configurable Products — requires manual navigation of the Logik Admin Console. Sales and engineering teams have no AI-assisted way to interact with product configurations, retrieve BOM (Bill of Materials) data, or automate repetitive configuration management tasks.

### 1.2 Proposed Solution

Build a custom MCP (Model Context Protocol) server that wraps the Logik.io REST API, enabling AI agents (Claude, Cursor, OpenClaw, and the future HOS AI Chat interface) to interact with Logik.io through natural language. The server will expose both Runtime APIs (configuration and BOM operations) and Admin APIs (Blueprint, Field, Rule, and Managed Table management) with role-based access controls aligned to the existing HOS security model.

### 1.3 Success Metrics

- AI agents can start, update, and save product configurations via natural language within 30 days of launch
- 50% reduction in time spent on routine Logik admin tasks (field updates, rule changes, managed table imports)
- Zero unauthorized write operations (enforced by the MCP operation firewall)
- Admin API operations (bulk imports, rule cloning, blueprint deployment) accessible to developers via AI agents

---

## 2. Background & Context

### 2.1 What is Logik.io?

Logik.io is an advanced CPQ configuration engine built on the Salesforce platform. It powers Holland's product quoting process by managing complex product rules, guided selling workflows, and bill of materials generation. Logik was founded by the creators of BigMachines (now Oracle CPQ) and Steelbrick (now Salesforce CPQ), and is designed as a high-performance rules engine that separates sales and manufacturing BOMs.

Key concepts in Logik:

- **Blueprints** — Define the configuration structure for a product family. Contain fields, rules, sets, and product pickers.
- **Fields** — Individual configuration attributes (number, boolean, text, picklist). Can include extension data and picklist options.
- **Rules** — Business logic that governs field behavior, validation, and automation within a blueprint.
- **Configurable Products** — Products that can be configured using blueprints.
- **Sets** — Groups of related line items within a configuration (e.g., accessory bundles).
- **Product Pickers** — Selection interfaces for adding products to a configuration, with options, aggregates, and bulk actions.
- **Managed Tables** — Lookup tables used by rules for pricing, compatibility, and other data-driven logic.
- **Configurations** — Runtime instances of a blueprint being configured by a user or API client.
- **BOM (Bill of Materials)** — Output of a configuration, available as Sales BOM, Manufacturing BOM, or Custom BOM.

### 2.2 How Holland Uses Logik Today

Holland's Logik instance is connected to Salesforce via the `LGK__ConfigurationLineItem__c` custom object and a Salesforce Flow called "Logik Configuration Line Items to Quote and Quote Line Items." When a sales rep configures a product in Logik, the resulting line items flow into Salesforce Quotes and Quote Line Items. The Logik Admin Console is used by a small group of administrators to manage blueprints, rules, and product configuration logic.

### 2.3 Logik.io API Overview

Logik's API is divided into two categories, each with its own authentication mechanism:

**Runtime APIs** (Runtime Bearer Token + Origin header):

- Configuration CRUD — Start, get, update, and save configurations
- BOM retrieval — Sales BOM, Manufacturing BOM, Custom BOM
- Set management — Retrieve sets within a configuration
- Layout retrieval — Get blueprint layout JSON

Runtime APIs are versioned via Content-Type headers:
- `application/json` (v1) — standard field types
- `application/vnd.logik.cfg-v2+json` (v2) — all field types including Product Pickers

**Admin APIs** (Admin Bearer Token):

- Blueprints — List, get, update, delete, deploy, export; manage related fields, rules, sets, product pickers, layouts, and enrichment scripts
- Fields — Full CRUD, bulk delete, picklist extension data and options management
- Rules — Full CRUD, clone, bulk delete; view related fields, blueprints, and products
- Sets — CRUD for set fields and aggregate fields
- Product Pickers — Full CRUD including options, aggregates, and bulk import/export
- Configurable Products — List, get, update
- Managed Tables — Full CRUD for tables, metadata, and rows; CSV import/export
- Matrix Loader — Import files and managed tables
- Jobs — Admin job status tracking and bulk export downloads

**Authentication:**

- **Runtime Token** — Created in Logik Admin under Runtime Clients. Requires a configured Origin header. Cannot access Admin APIs.
- **Admin API Token** — Created in Logik Admin under Utilities > Admin API Keys. Cannot access Runtime APIs.
- **Base URL format:** `https://{tenant}.{sector}.logik.io/api`

### 2.4 Existing MCP Server Landscape

No official or community-built Logik.io MCP server exists. This will be a custom build. Holland already operates a Salesforce MCP server (HOS Salesforce MCP at `mcp.holland1916.com`) and has established patterns for MCP server development, authentication, and deployment.

---

## 3. User Personas & Use Cases

### 3.1 Personas

**Developer / Admin (Sam, Engineering Team)**
- Full access to both Runtime and Admin APIs
- Manages blueprints, fields, rules, and managed tables
- Deploys blueprint changes, imports/exports data
- Automates repetitive configuration management tasks

**Sales Engineer**
- Access to Runtime APIs only
- Starts and updates product configurations via AI
- Retrieves BOM data for quotes
- Cannot modify blueprints, rules, or admin-level settings

**AI Agent (OpenClaw, HOS Chat)**
- Programmatic access based on the authenticated user's role
- Executes configuration operations on behalf of users
- Provides natural language interface to Logik data

### 3.2 Use Cases

**Runtime Use Cases (Sales & Engineering):**

1. "Start a new configuration for the HIS Touch Screen blueprint" — Creates a new configuration session with the specified blueprint
2. "Update the configuration to set brightness to 1000 nits and add conformal coating" — Patches field values on an active configuration
3. "Save this configuration and link it to Quote Q-12345" — Finalizes and persists the configuration
4. "Get the manufacturing BOM for configuration {uuid}" — Retrieves the manufacturing bill of materials
5. "Show me the current state of configuration {uuid}" — Reads all field values and sets

**Admin Use Cases (Developers Only):**

6. "List all blueprints in the system" — Retrieves blueprint inventory
7. "Show me the rules on the HIS Nameplate blueprint" — Gets related rules for a specific blueprint
8. "Clone the 'Material Compatibility' rule and rename it for the new product line" — Duplicates business logic
9. "Import this CSV into the Pricing Lookup managed table" — Bulk data import
10. "Deploy the updated blueprint to production" — Pushes configuration changes live
11. "Export all product picker options for the Accessories picker" — Bulk data export
12. "Add a new picklist option 'Titanium' to the Material field" — Field management
13. "Update the enrichment script on the Nameplate blueprint" — Script management
14. "Show me which blueprints and products use the 'Thickness' field" — Impact analysis before making changes

---

## 4. Functional Requirements

### 4.1 Runtime Tools (Priority: Must Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `start_configuration` | POST | Initialize a new configuration or reconfigure an existing one. Accepts blueprint ID, optional session context, partner data, quote info, and initial field values. |
| `get_configuration` | GET | Retrieve the current state of a configuration by UUID, including all field values and validation state. |
| `update_configuration` | PATCH | Update field values on an active configuration. Supports both v1 and v2 content types. |
| `save_configuration` | PATCH | Save/finalize a configuration (pass `save=true`). Persists to Logik and triggers downstream Salesforce flows. |
| `get_set` | GET | Retrieve a specific set within a configuration. |
| `get_bom` | GET | Get the full BOM for a configuration. |
| `get_sales_bom` | GET | Get the sales-facing BOM (customer-visible line items only). |
| `get_manufacturing_bom` | GET | Get the manufacturing BOM (internal production line items). |
| `get_custom_bom` | GET | Get a custom BOM view. |
| `get_layout` | GET | Get the layout JSON for a blueprint, useful for understanding the configurator UI structure. |

### 4.2 Admin Tools — Blueprints (Priority: Must Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_blueprints` | GET | List all blueprints with pagination. |
| `get_blueprint` | GET | Get a specific blueprint by ID. |
| `update_blueprint` | PUT | Update blueprint properties. |
| `delete_blueprint` | DELETE | Delete a blueprint. |
| `deploy_blueprint` | POST | Deploy a blueprint (push changes live). |
| `export_blueprints` | GET | Export blueprint definitions. |
| `get_blueprint_fields` | GET | Get available fields for a blueprint. |
| `get_blueprint_rules` | GET | Get rules associated with a blueprint. |
| `get_blueprint_sets` | GET | Get sets within a blueprint. |
| `get_blueprint_product_pickers` | GET | Get product pickers in a blueprint. |
| `get_blueprint_layouts` | GET | Get layouts for a blueprint. |
| `get_blueprint_deployment_history` | GET | Get deployment history. |
| `get_blueprint_enrichment_scripts` | GET | Get enrichment scripts. |
| `create_blueprint_enrichment_script` | POST | Create a new enrichment script. |

### 4.3 Admin Tools — Fields (Priority: Must Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_fields` | GET | List all fields with pagination. |
| `create_field` | POST | Create a new field. |
| `get_field` | GET | Get field details by ID. |
| `update_field` | PUT | Update a field. |
| `bulk_delete_fields` | DELETE | Delete multiple fields. |
| `create_picklist_extension_data` | POST | Add extension data to a picklist field. |
| `get_picklist_options` | GET | Get options for a picklist field. |
| `create_picklist_option` | POST | Add an option to a picklist field. |
| `get_field_related_rules` | GET | Get rules that reference this field. |
| `get_field_related_blueprints` | GET | Get blueprints that use this field. |
| `get_field_related_products` | GET | Get configurable products that use this field. |

### 4.4 Admin Tools — Rules (Priority: Must Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_rules` | GET | List all rules with pagination. |
| `create_rule` | POST | Create a new rule. |
| `get_rule` | GET | Get rule details by ID. |
| `update_rule` | PUT | Update a rule. |
| `clone_rule` | POST | Clone an existing rule. |
| `bulk_delete_rules` | DELETE | Delete multiple rules. |
| `get_rule_related_fields` | GET | Get fields referenced by this rule. |
| `get_rule_related_blueprints` | GET | Get blueprints that use this rule. |

### 4.5 Admin Tools — Managed Tables (Priority: Must Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_managed_tables` | GET | List all managed tables. |
| `create_managed_table` | POST | Create a new managed table. |
| `get_managed_table` | GET | Get table details. |
| `delete_managed_table` | DELETE | Delete a managed table. |
| `get_table_metadata` | GET | Get column/schema metadata. |
| `update_table_metadata` | PUT | Update table metadata. |
| `get_table_rows` | GET | Read rows from a managed table. |
| `create_table_row` | POST | Insert a row. |
| `update_table_row` | PUT | Update a row. |
| `delete_table_row` | DELETE | Delete a row. |
| `import_table_csv` | POST | Upload a CSV file to import into a table. |
| `replace_table_data` | POST | Replace all table data with an import. |
| `export_table_data` | GET | Export table data. |

### 4.6 Admin Tools — Product Pickers (Priority: Should Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_product_pickers` | GET | List all product pickers. |
| `create_product_picker` | POST | Create a new product picker. |
| `get_product_picker` | GET | Get product picker details. |
| `update_product_picker` | PUT | Update a product picker. |
| `delete_product_picker` | DELETE | Delete a product picker. |
| `get_picker_options` | GET | Get options for a product picker. |
| `create_picker_option` | POST | Add an option. |
| `get_picker_aggregates` | GET | Get aggregate fields. |
| `create_picker_aggregate` | POST | Create an aggregate field. |
| `import_picker_bulk` | POST | Bulk import product picker data. |
| `export_picker_bulk` | GET | Bulk export product picker data. |

### 4.7 Admin Tools — Configurable Products & Sets (Priority: Should Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `list_configurable_products` | GET | List all configurable products. |
| `get_configurable_product` | GET | Get product details. |
| `update_configurable_product` | PUT | Update product properties. |
| `list_set_fields` | GET | List fields in a set. |
| `create_set_field` | POST | Add a field to a set. |
| `get_set_associated_fields` | GET | Get fields associated with a set. |
| `get_set_aggregates` | GET | Get aggregate fields for a set. |
| `create_set_aggregate` | POST | Create an aggregate field. |

### 4.8 Admin Tools — Jobs & Matrix (Priority: Nice to Have)

| Tool Name | Operation | Description |
|-----------|-----------|-------------|
| `get_admin_job_status` | GET | Check status of an async admin job. |
| `download_bulk_export` | GET | Download the result of a bulk export job. |
| `import_matrix_file` | POST | Import a matrix loader file. |
| `import_matrix_managed_table` | POST | Import matrix data into a managed table. |

---

## 5. Security & Access Control

### 5.1 Authentication Architecture

The Logik MCP server will manage two separate API tokens:

- **Runtime Token** — Stored securely in the MCP server's environment. Used for all configuration and BOM operations. Requires a configured Origin header matching the MCP server's deployment domain.
- **Admin API Token** — Stored securely in the MCP server's environment. Used for all blueprint, field, rule, managed table, and product management operations.

Both tokens are created in the Logik Admin Console and managed by Holland's engineering team. The MCP server acts as a proxy, authenticating to Logik on behalf of users.

### 5.2 Role-Based Tool Access (Operation Firewall)

Aligned with the existing HOS MCP security model, the Logik MCP server enforces a tool-level firewall based on the authenticated user's role:

| Role | Runtime Tools | Admin Read Tools | Admin Write Tools |
|------|---------------|------------------|-------------------|
| **Developer** | All | All | All |
| **Sales Engineer** | All | Read-only (list/get) | None |
| **Sales Rep** | Read-only (get config, get BOM) | None | None |
| **Accounting** | None | None | None |

### 5.3 Sensitive Operation Safeguards

The following operations require confirmation prompts from the AI agent before execution:

- `deploy_blueprint` — Pushes changes to production; irreversible
- `delete_blueprint` / `bulk_delete_fields` / `bulk_delete_rules` — Destructive operations
- `replace_table_data` — Overwrites all existing table data
- `save_configuration` — Finalizes and triggers downstream Salesforce flows

### 5.4 Audit Logging

All MCP tool invocations will be logged to the shared HOS `mcp_audit_log` table, capturing:

- Timestamp, user ID, user role
- Tool name, parameters (sanitized)
- Target Logik resource (blueprint name, field ID, table name, etc.)
- Request and response payloads
- Outcome (success/failure)

---

## 6. Technical Architecture

### 6.1 Technology Stack

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Language | TypeScript | Consistent with HOS MCP server codebase |
| MCP SDK | `@modelcontextprotocol/sdk` | Official MCP SDK |
| HTTP Client | `fetch` or `axios` | For Logik REST API calls |
| Transport | HTTP/SSE | Compatible with Claude Connectors |
| Deployment | Railway (Phase 1) → Azure (Phase 2+) | Aligned with HOS infrastructure |
| Auth | Shared HOS Auth0 integration | User identity from HOS platform |

### 6.2 Repository Structure

The Logik MCP server will live in the HOS monorepo alongside the Salesforce MCP server:

```
hos/
├── apps/
│   ├── mcp-server-salesforce/     # Existing Salesforce MCP server
│   ├── mcp-server-logik/          # NEW: Logik MCP server
│   │   ├── src/
│   │   │   ├── tools/
│   │   │   │   ├── runtime/       # Configuration, BOM, Set, Layout tools
│   │   │   │   └── admin/         # Blueprint, Field, Rule, Table, Picker tools
│   │   │   ├── client/            # Logik API HTTP client wrapper
│   │   │   ├── firewall/          # Role-based tool access enforcement
│   │   │   ├── audit/             # Audit logging
│   │   │   └── index.ts           # Server entry point
│   │   ├── config/
│   │   │   └── policies.yaml      # Role → tool access mappings
│   │   └── package.json
│   └── web/                       # HOS web application
├── packages/
│   └── shared/                    # Shared types, constants
└── ...
```

### 6.3 Logik API Client

A typed HTTP client will wrap all Logik API endpoints, handling:

- Token management (Runtime vs Admin, automatic header injection)
- Content-Type versioning (v1 vs v2 for Product Picker support)
- Origin header injection for Runtime API calls
- Pagination for list endpoints
- Error handling and retry logic
- Rate limiting (if applicable)

### 6.4 Integration with Salesforce MCP Server

The Logik and Salesforce MCP servers are complementary. Common workflows will span both:

- "Configure a product and create a quote" → Logik MCP (start + save config) → Salesforce MCP (query resulting Quote record)
- "Which quotes used the Nameplate blueprint?" → Salesforce MCP (query `LGK__ConfigurationLineItem__c` records) → Logik MCP (get blueprint details)

These cross-server workflows will be orchestrated by the AI agent, not by server-to-server communication.

---

## 7. Implementation Phases

### Phase 1: Runtime Core (Weeks 1–2)

**Goal:** AI agents can create, read, update, and save product configurations and retrieve BOMs.

Deliverables:
- MCP server scaffold in HOS monorepo
- Logik API client with Runtime Token authentication
- All Runtime tools (Section 4.1) implemented
- Role-based firewall (sales engineers get full runtime, sales reps get read-only)
- Audit logging for all tool calls
- Deployment to Railway
- Connection as Claude Connector for internal testing

### Phase 2: Admin Read Operations (Weeks 3–4)

**Goal:** AI agents can query and explore all Logik admin resources.

Deliverables:
- Admin API Token authentication added to client
- All admin read/list tools for Blueprints, Fields, Rules, Managed Tables, Product Pickers, Configurable Products, and Sets
- Impact analysis queries ("which blueprints use this field?")
- Pagination support for large result sets

### Phase 3: Admin Write Operations (Weeks 5–6)

**Goal:** Developers can manage Logik resources through AI agents.

Deliverables:
- All admin create/update/delete tools
- Blueprint deployment with confirmation prompt
- Rule cloning
- Managed table CSV import/export
- Product picker bulk import/export
- Destructive operation safeguards (confirmation prompts)

### Phase 4: Advanced Workflows (Weeks 7–8)

**Goal:** Complex, multi-step operations work reliably.

Deliverables:
- Matrix loader import tools
- Async job status polling and export download
- Enrichment script management
- Cross-server workflow documentation (Logik + Salesforce MCP)
- Performance optimization (response caching for frequently-accessed blueprints and fields)

---

## 8. Non-Functional Requirements

### 8.1 Performance

- Tool response time under 3 seconds for single-resource operations
- List/search operations with pagination should return first page within 5 seconds
- BOM retrieval should complete within 5 seconds for typical configurations

### 8.2 Reliability

- Graceful handling of Logik API errors with meaningful error messages
- Token expiration detection and clear error messaging (tokens are long-lived but can be revoked)
- Connection timeout handling for Logik API calls

### 8.3 Security

- Tokens stored in environment variables, never in code or logs
- Request/response payloads logged with configurable sensitivity filtering
- All destructive operations require explicit confirmation
- No direct exposure of Logik tokens to end users or AI agents

### 8.4 Observability

- Structured logging for all API calls (request method, endpoint, response status, duration)
- Integration with Sentry for error tracking (aligned with HOS observability decision)
- Audit log entries viewable in the HOS MCP Admin UI

---

## 9. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Logik API rate limiting | Medium | High | Implement request queuing and backoff; cache read responses |
| Token revocation without notice | Low | High | Health check endpoint that validates tokens on startup; alerting on auth failures |
| Large BOM responses exceeding MCP context limits | Medium | Medium | Truncate/summarize large BOMs; offer paginated access |
| Logik API breaking changes | Low | Medium | Pin to known API versions via Content-Type headers; monitor Logik release notes |
| Accidental production deployment via AI | Medium | High | Confirmation prompts; deploy tool requires explicit "confirm" step |
| v1 vs v2 Content-Type confusion | Medium | Low | Default to v2 for all requests; document clearly in tool descriptions |

---

## 10. Out of Scope

- Custom Logik UI / configurator frontend (Logik provides its own)
- Direct Salesforce ↔ Logik database synchronization (handled by existing Salesforce Flow)
- Logik user management (handled in Logik Admin Console)
- Pricing engine operations (pricing is managed within Salesforce CPQ, not Logik)
- Logik.io infrastructure management (hosting, scaling — managed by Logik.io)

---

## 11. Dependencies

- Logik.io Runtime Client token (created in Logik Admin → Runtime Clients)
- Logik.io Admin API key (created in Logik Admin → Utilities → Admin API Keys)
- Holland's Logik tenant URL (`{tenant}.{sector}.logik.io`)
- HOS MCP server infrastructure (Railway deployment, shared database for audit logs)
- HOS Auth0 integration (for user identity and role resolution)
- Existing Salesforce Flow "Logik Configuration Line Items to Quote and Quote Line Items" (for save_configuration downstream effects)

---

## 12. Open Questions

1. **Runtime Client Origin** — What Origin value should be configured for the MCP server's Runtime Client? This depends on the deployment domain (e.g., `https://logik-mcp.up.railway.app` or a custom domain).

2. **Token rotation policy** — How often should the Runtime and Admin tokens be rotated? Is there an automated rotation mechanism, or is it manual via the Logik Admin Console?

3. **Rate limits** — Does Holland's Logik plan have API rate limits? If so, what are the thresholds and how should the MCP server handle throttling?

4. **Multi-environment support** — Should the MCP server support connecting to both a Logik sandbox/test environment and production? If so, should this be a tool parameter or a server configuration switch?

5. **BOM size limits** — What is the typical and maximum BOM size for Holland's product configurations? This affects whether BOMs need to be paginated or summarized in MCP responses.

6. **Enrichment script execution** — Can enrichment scripts be executed via the Admin API, or only created/updated? This affects whether the MCP server can test scripts.

7. **Concurrent configuration sessions** — Are there limits on concurrent active configuration sessions? If an AI agent starts many configurations without saving, could this exhaust session capacity?

8. **Salesforce Flow trigger behavior** — When `save_configuration` is called via API, does the "Logik Configuration Line Items to Quote and Quote Line Items" flow trigger automatically, or does it require additional setup for API-initiated saves?

---

## 13. References

| Resource | URL |
|----------|-----|
| Logik.io API Documentation | https://api-docs.logik.io/ |
| Logik.io API GitHub Repo | https://github.com/logikioopensource/API-Documentation |
| Logik.io Website | https://www.logik.io |
| Logik.io Salesforce Cheat Sheet | https://www.logik.io/logik.io-salesforce-cheat-sheet |
| MCP Specification | https://modelcontextprotocol.io |
| HOS Salesforce MCP Server | https://mcp.holland1916.com |

---

## 14. Approval

| Role | Name | Date |
|------|------|------|
| Product Owner | | |
| Engineering Lead | | |
| Security Review | | |

---

*Last updated: March 4, 2026*  
*Status: Draft — Under Review*
