<div align="center">

# ☁️ CloudCanvas-TF

### Visual GCP Infrastructure Designer → Production-Ready Terraform

<br/>

<p align="center">
  <img src="docs/hero-banner.jpg" alt="CloudCanvas-TF Interface" width="900" />
</p>

<br/>

[![Angular](https://img.shields.io/badge/Angular-21.1.4-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Terraform](https://img.shields.io/badge/Terraform-~%3E%201.0-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)](https://www.terraform.io)
[![GCP](https://img.shields.io/badge/Google_Cloud-Provider%206.x-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)](https://cloud.google.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

<br/>

**Design cloud infrastructure visually. Export clean Terraform. Ship faster.**

CloudCanvas-TF bridges the gap between whiteboard architecture and production-ready Infrastructure as Code —
no cloud credentials required, zero paid dependencies, 100% client-side.

<br/>

[Getting Started](#-quick-start) •
[Features](#-features) •
[Supported Resources](#-supported-gcp-resources-66) •
[Architecture](#-architecture) •
[Keyboard Shortcuts](#-keyboard-shortcuts) •
[Contributing](#-contributing)

</div>

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🎨 Visual Canvas Designer
Drag-and-drop GCP resources onto an infinite SVG canvas with pan, zoom, and smooth bezier edge connections. Multi-select, copy-paste, and nudge nodes with pixel precision.

### 🔌 66 GCP Resource Plugins
Full coverage across 13 cloud categories — from Compute & Networking to AI/ML and Monitoring. Every resource is powered by a schema-driven plugin with intelligent defaults and edge suggestions.

### ⚡ Real-Time Terraform Generation
Watch your infrastructure come alive as HCL code — generated instantly via an AST-first engine with deterministic topological ordering. No string templates, no formatting bugs.

</td>
<td width="50%">

### 🛡️ 3-Tier Validation Engine
Schema checks, graph topology analysis (DFS cycle detection), and cloud best-practice policy advisories — all in real-time with click-to-navigate diagnostics.

### 📦 One-Click Export
Download production-ready Terraform packages as ZIP files, project JSON for round-trip editing, or full bundles — all generated in-browser with a pure TypeScript PKZIP serializer.

### 💾 Auto-Save & Undo/Redo
IndexedDB persistence with debounced auto-save, 50-step undo/redo history, and `beforeunload` dirty-state guards so you never lose work.

</td>
</tr>
</table>

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| **Node.js** | `>= 24.13.1` |
| **Angular CLI** | `21.1.4` |

### Installation

```bash
# Clone the repository
git clone https://github.com/ankitkumar131/CloudCanvas-TF.git
cd CloudCanvas-TF

# Install dependencies
npm install

# Start the development server
npm start
```

Open **http://localhost:4200** and start designing your cloud infrastructure.

### Other Commands

```bash
npm run build      # Production build → dist/cloudcanvas-tf/
npm run test       # Run unit tests with Vitest
npm run watch      # Development build with live reload
```

---

## 🏗️ Architecture

```mermaid
graph LR
    A["📋 Resource Palette"] -->|Drag / Click| B["🎨 SVG Canvas"]
    B -->|Selection| C["🔧 Property Inspector"]
    B -->|Graph Signal| D["🛡️ Validation Engine"]
    B -->|Graph Signal| E["⚙️ Terraform Generator"]
    D -->|Diagnostics| F["📊 Diagnostics Panel"]
    E -->|Generated Files| G["💻 Code Preview"]
    E -->|Export| H["📦 ZIP Download"]

    style A fill:#1e1e3f,stroke:#6366f1,color:#fff
    style B fill:#1e1e3f,stroke:#6366f1,color:#fff
    style C fill:#1e1e3f,stroke:#6366f1,color:#fff
    style D fill:#1e1e3f,stroke:#f59e0b,color:#fff
    style E fill:#1e1e3f,stroke:#10b981,color:#fff
    style F fill:#1e1e3f,stroke:#f59e0b,color:#fff
    style G fill:#1e1e3f,stroke:#10b981,color:#fff
    style H fill:#1e1e3f,stroke:#10b981,color:#fff
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Angular 21 (Standalone components, Signals) |
| **Language** | TypeScript 5.9 (Strict mode) |
| **State Management** | Angular Signals (`signal`, `computed`, `effect`) |
| **Canvas** | Native SVG with CSS filters & glassmorphism |
| **Styling** | SCSS + CSS Custom Properties (Dark theme) |
| **Persistence** | Browser IndexedDB (native) |
| **Code Highlighting** | Custom HCL syntax highlighter pipe |
| **ZIP Generation** | Pure TypeScript PKZIP binary serializer |
| **Testing** | Vitest + JSDOM + V8 Coverage |
| **Build** | Angular Application Builder (Vite/esbuild) |

### Project Structure

```
src/app/
├── core/                 # Data models (InfraGraph, InfraNode, InfraEdge) & central state service
├── layout/               # App shell — 3-column CSS Grid + top bar
├── palette/              # Searchable categorized resource catalog (13 categories)
├── canvas/               # SVG graph surface — pan/zoom, drag, edge drawing
├── inspector/            # Schema-driven dynamic form panel
├── code-preview/         # Tabbed Terraform file viewer with HCL highlighting
├── diagnostics/          # Real-time issue list with click-to-navigate
├── graph-engine/         # DFS cycle detection + Kahn's topological sort
├── terraform-engine/     # AST-first Terraform serializer (5 output files)
├── validation/           # 3-layer validation (Schema → Graph → Policy)
├── storage/              # IndexedDB persistence + PKZIP export engine
├── infra/                # Plugin registry + 66 resource plugin implementations
│   └── plugins/
│       ├── compute/          # 7 plugins
│       ├── network/          # 12 plugins
│       ├── load-balancing/   # 11 plugins
│       ├── storage/          # 2 plugins
│       ├── kubernetes/       # 2 plugins
│       ├── database/         # 7 plugins
│       ├── serverless/       # 4 plugins
│       ├── messaging/        # 3 plugins
│       ├── analytics/        # 5 plugins
│       ├── ai-ml/            # 2 plugins
│       ├── security/         # 5 plugins
│       ├── devops/           # 2 plugins
│       └── monitoring/       # 4 plugins
├── shared/               # Design tokens, constants, utility helpers
└── workers/              # Web Worker architecture (roadmap)
```

---

## ☁️ Supported GCP Resources (66)

<details>
<summary><b>🖥️ Compute</b> — 7 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| VM Instance | `google_compute_instance` |
| Persistent Disk | `google_compute_disk` |
| Disk Snapshot | `google_compute_snapshot` |
| Machine Image | `google_compute_image` |
| Instance Template | `google_compute_instance_template` |
| Managed Instance Group | `google_compute_instance_group_manager` |
| Autoscaler | `google_compute_autoscaler` |

</details>

<details>
<summary><b>🌐 Network</b> — 12 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| VPC Network | `google_compute_network` |
| Subnet | `google_compute_subnetwork` |
| Firewall Rule | `google_compute_firewall` |
| Static IP Address | `google_compute_address` |
| Cloud Router | `google_compute_router` |
| Cloud NAT | `google_compute_router_nat` |
| VPN Gateway | `google_compute_vpn_gateway` |
| VPN Tunnel | `google_compute_vpn_tunnel` |
| Interconnect Attachment | `google_compute_interconnect_attachment` |
| DNS Managed Zone | `google_dns_managed_zone` |
| DNS Record Set | `google_dns_record_set` |
| VPC Access Connector | `google_vpc_access_connector` |

</details>

<details>
<summary><b>⚖️ Load Balancing</b> — 11 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Global IP Address | `google_compute_global_address` |
| Forwarding Rule | `google_compute_forwarding_rule` |
| Global Forwarding Rule | `google_compute_global_forwarding_rule` |
| Target Pool | `google_compute_target_pool` |
| Health Check | `google_compute_health_check` |
| Backend Service | `google_compute_backend_service` |
| Backend Bucket | `google_compute_backend_bucket` |
| URL Map | `google_compute_url_map` |
| HTTP Proxy | `google_compute_target_http_proxy` |
| HTTPS Proxy | `google_compute_target_https_proxy` |
| SSL Certificate | `google_compute_ssl_certificate` |

</details>

<details>
<summary><b>🪣 Storage</b> — 2 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Cloud Storage Bucket | `google_storage_bucket` |
| Filestore Instance | `google_filestore_instance` |

</details>

<details>
<summary><b>☸️ Kubernetes</b> — 2 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| GKE Cluster | `google_container_cluster` |
| GKE Node Pool | `google_container_node_pool` |

</details>

<details>
<summary><b>🗃️ Database</b> — 7 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Cloud SQL Instance | `google_sql_database_instance` |
| Cloud SQL Database | `google_sql_database` |
| Spanner Instance | `google_spanner_instance` |
| Spanner Database | `google_spanner_database` |
| Bigtable Instance | `google_bigtable_instance` |
| Memorystore Redis | `google_redis_instance` |
| Firestore Database | `google_firestore_database` |

</details>

<details>
<summary><b>🏃 Serverless</b> — 4 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Cloud Run Service | `google_cloud_run_v2_service` |
| Cloud Run Job | `google_cloud_run_v2_job` |
| Cloud Functions (2nd gen) | `google_cloudfunctions2_function` |
| App Engine Application | `google_app_engine_application` |

</details>

<details>
<summary><b>📨 Messaging</b> — 3 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Pub/Sub Topic | `google_pubsub_topic` |
| Pub/Sub Subscription | `google_pubsub_subscription` |
| Cloud Tasks Queue | `google_cloud_tasks_queue` |

</details>

<details>
<summary><b>📊 Analytics</b> — 5 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| BigQuery Dataset | `google_bigquery_dataset` |
| BigQuery Table | `google_bigquery_table` |
| Dataflow Job | `google_dataflow_job` |
| Dataproc Cluster | `google_dataproc_cluster` |
| Cloud Composer | `google_composer_environment` |

</details>

<details>
<summary><b>🤖 AI / ML</b> — 2 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Vertex AI Endpoint | `google_vertex_ai_endpoint` |
| Vertex AI Dataset | `google_vertex_ai_dataset` |

</details>

<details>
<summary><b>🔐 Security & IAM</b> — 5 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Service Account | `google_service_account` |
| IAM Member | `google_project_iam_member` |
| KMS Key Ring | `google_kms_key_ring` |
| KMS Crypto Key | `google_kms_crypto_key` |
| Secret Manager Secret | `google_secret_manager_secret` |

</details>

<details>
<summary><b>🔨 DevOps & CI/CD</b> — 2 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Cloud Build Trigger | `google_cloudbuild_trigger` |
| Artifact Registry | `google_artifact_registry_repository` |

</details>

<details>
<summary><b>🚨 Monitoring</b> — 4 resources</summary>

| Resource | Terraform Type |
|----------|---------------|
| Alert Policy | `google_monitoring_alert_policy` |
| Notification Channel | `google_monitoring_notification_channel` |
| Uptime Check | `google_monitoring_uptime_check_config` |
| Logging Metric | `google_logging_metric` |

</details>

---

## 📂 Export Formats

CloudCanvas-TF generates three export types, all packaged in-browser:

### Terraform ZIP (`project-terraform.zip`)
```
cloudcanvas-project/
├── providers.tf          # Pinned Google provider ~> 6.0
├── main.tf               # Resource blocks in topological order
├── variables.tf          # Configurable project_id & region inputs
├── outputs.tf            # Resource ID outputs for every component
└── README.generated.md   # Setup instructions & resource overview
```

### Project JSON (`project.json`)
Full architecture state including graph, node positions, properties, and metadata — perfect for version control or sharing with teammates.

### Full Bundle (`project-bundle.zip`)
```
cloudcanvas-project-bundle/
├── terraform/
│   ├── providers.tf
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
└── project.json
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + S` | Save project |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` | Redo |
| `Ctrl + A` | Select all nodes |
| `Ctrl + C` | Copy selected nodes |
| `Ctrl + V` | Paste nodes |
| `Ctrl + D` | Duplicate selection |
| `Ctrl + F` | Focus search in palette |
| `Delete` | Remove selected nodes |
| `Escape` | Deselect all / cancel edge |
| `Arrow Keys` | Nudge selected nodes (5px) |
| `Shift + Arrow` | Nudge selected nodes (20px) |
| `Shift / Ctrl + Click` | Multi-select nodes |
| `Mouse Wheel` | Zoom canvas |
| `Click + Drag (canvas)` | Pan canvas |

---

## 🔒 Security & Privacy

- **Zero credentials stored** — no GCP keys, OAuth tokens, or secrets are ever collected
- **100% client-side** — all data stays in your browser's sandbox (IndexedDB + memory)
- **Strict CSP** — Content Security Policy headers restrict all sources to `'self'`
- **Input sanitization** — resource names and file paths are cleaned before export
- **No telemetry** — no data leaves your machine, ever

---

## 🎨 Design Philosophy

CloudCanvas-TF is built on these core principles:

- **Plugin-first extensibility** — each GCP resource is an isolated plugin implementing a standard contract; adding new resources requires zero changes to core code
- **AST-first generation** — Terraform output is built via Abstract Syntax Tree, not string templates, ensuring correct quoting, canonical ordering, and zero formatting bugs
- **Deterministic output** — Kahn's topological sort with lexical tie-breaking guarantees identical output for identical input, making diffs clean and reviewable
- **Signals-driven reactivity** — Angular 21 Signals power the entire data flow from graph mutations through validation to code generation, with zero zone.js overhead
- **Offline-first, zero-dependency** — no paid UI libraries, no external APIs, no backend — just the browser

---

## 🗺️ Roadmap

- [ ] Web Worker offloading for validation & generation
- [ ] `for_each` and dynamic block support
- [ ] Multi-cloud providers (AWS, Azure)
- [ ] Real-time collaborative editing
- [ ] In-browser `terraform plan` preview
- [ ] Team RBAC and workspace sharing
- [ ] Import from existing `.tf` files

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Adding a New GCP Resource Plugin

1. Create a new file in `src/app/infra/plugins/<category>/`
2. Implement the `ResourcePlugin` interface:
   ```typescript
   export const myResourcePlugin: ResourcePlugin = {
     kind: 'google_my_resource',
     category: 'Compute',
     displayName: 'My Resource',
     description: 'Description of the resource',
     icon: '🔧',
     schema: { /* JSON Schema */ },
     defaults: () => ({ /* sensible defaults */ }),
     validate: (node, ctx) => [ /* diagnostics */ ],
     toTerraform: (node, ctx) => [ /* TerraformBlock[] */ ],
   };
   ```
3. Register it in `plugin-registry.service.ts`
4. Add the `ResourceKind` type to `infra-graph.model.ts`

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Built with ❤️ using Angular 21, TypeScript 5.9, and zero paid dependencies**

<br/>

⭐ **Star this repo** if CloudCanvas-TF helps you design better infrastructure!

</div>
