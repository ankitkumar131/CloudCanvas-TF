# Annexure 1: User Interface Screens

This annexure presents detailed wireframe representations of CloudCanvas-TF's key interface states using ASCII box-drawing characters.

---

## Screen 1: Empty Canvas State

The initial state when no resources have been added to the project.

```
┌──────────────────────────────────────────────────────────────────────────┐
│  📁 Untitled Project              ↩ Undo  ↪ Redo  📤 Export  🔍 Search │
├──────────┬───────────────────────────────────────────────┬──────────────┤
│ PALETTE  │                                               │  INSPECTOR  │
│          │                                               │             │
│ ▸ Compute│                                               │  No node    │
│ ▸ Network│          ┌─────────────────────────┐          │  selected   │
│ ▸ Storage│          │                         │          │             │
│ ▸ Database          │   Welcome to            │          │  Select a   │
│ ▸ IAM    │          │   CloudCanvas-TF! 🎨    │          │  node on    │
│ ▸ Server-│          │                         │          │  the canvas │
│   less   │          │   Drag resources from   │          │  to view    │
│ ▸ Contain│          │   the palette to start  │          │  its        │
│   er     │          │   designing your GCP    │          │  properties │
│ ▸ Data   │          │   infrastructure.       │          │             │
│   Analyt.│          │                         │          │             │
│ ▸ AI/ML  │          └─────────────────────────┘          │             │
│ ▸ Ops    │                                               │             │
│ ▸ Securit│                                               │             │
│ ▸ DNS    │                                               │             │
│ ▸ Integr.│                                               │             │
│          ├───────────────────────┬───────────────────────┤             │
│          │ DIAGNOSTICS          │ CODE PREVIEW          │             │
│          │                      │                       │             │
│          │ No issues detected.  │ # No resources yet.   │             │
│          │                      │ # Drag resources from │             │
│          │                      │ # the palette.        │             │
└──────────┴───────────────────────┴───────────────────────┴──────────────┘
```

---

## Screen 2: Canvas with Resources

Multiple resource nodes placed on the canvas with dependency edges.

```
┌──────────────────────────────────────────────────────────────────────────┐
│  📁 My GCP Project                ↩ Undo  ↪ Redo  📤 Export  🔍 Search │
├──────────┬───────────────────────────────────────────────┬──────────────┤
│ PALETTE  │                                               │  INSPECTOR  │
│          │   ┌──────────────┐                            │             │
│ ▾ Compute│   │ 🌐 VPC      │                            │  (none      │
│   🖥️ VM  │   │ my-vpc      │                            │   selected) │
│   📋 Temp.│   └──────┬───────┘                            │             │
│   👥 Group│          │                                    │             │
│ ▸ Network│          │ network_attachment                 │             │
│ ▸ Storage│          ▼                                    │             │
│ ▸ Database   ┌──────────────┐      ┌──────────────┐     │             │
│          │   │ 📡 Subnet    │      │ 🛡️ Firewall  │     │             │
│          │   │ my-subnet    │      │ allow-http   │     │             │
│          │   └──────┬───────┘      └──────────────┘     │             │
│          │          │                                    │             │
│          │          │ network_attachment                 │             │
│          │          ▼                                    │             │
│          │   ┌──────────────┐      ┌──────────────┐     │             │
│          │   │ 🖥️ VM        │      │ 🗄️ Cloud SQL │     │             │
│          │   │ web-server   │─────▸│ my-database  │     │             │
│          │   └──────────────┘      └──────────────┘     │             │
│          ├───────────────────────┬───────────────────────┤             │
│          │ DIAGNOSTICS          │ CODE PREVIEW          │             │
│          │ 🟡 VM has no service │ [providers.tf]        │             │
│          │    account attached  │ [main.tf] ◄           │             │
│          │                      │ [variables.tf]        │             │
└──────────┴───────────────────────┴───────────────────────┴──────────────┘
```

---

## Screen 3: Inspector Panel — Compute Instance

The Inspector panel populated with all properties for a selected VM Instance node.

```
┌──────────────────────┐
│ INSPECTOR            │
│ 🖥️ VM Instance       │
│ ─────────────────── │
│                      │
│ Instance Name *      │
│ ┌──────────────────┐ │
│ │ web-server-1     │ │
│ └──────────────────┘ │
│                      │
│ Machine Type *       │
│ ┌──────────────────┐ │
│ │ e2-medium      ▼ │ │
│ └──────────────────┘ │
│                      │
│ Zone *               │
│ ┌──────────────────┐ │
│ │ us-central1-a    │ │
│ └──────────────────┘ │
│                      │
│ Boot Disk Image      │
│ ┌──────────────────┐ │
│ │ debian-cloud/  ▼ │ │
│ │ debian-12        │ │
│ └──────────────────┘ │
│                      │
│ ▾ Disk               │
│ ┌──────────────────┐ │
│ │ Size: [20] GB    │ │
│ │ Type: pd-balanced│ │
│ └──────────────────┘ │
│                      │
│ ▾ Advanced           │
│ ┌──────────────────┐ │
│ │ IP Forward  [OFF]│ │
│ │ Tags: http-      │ │
│ │   server,https-  │ │
│ │   server         │ │
│ │ Allow Stop  [ON] │ │
│ │ Desc: Web server │ │
│ └──────────────────┘ │
└──────────────────────┘
```

---

## Screen 4: Diagnostics with Errors

The Diagnostics panel displaying multiple validation messages.

```
┌─────────────────────────────────────────────────────────┐
│ DIAGNOSTICS                                    3 issues │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ 🔴 ERROR  compute_instance_1                           │
│    Instance name is required.                           │
│    Field: name                                          │
│    [Click to select node]                               │
│                                                         │
│ 🟡 WARNING  compute_instance_2                         │
│    VM has no subnet — it will use the default network.  │
│    Remediation: Connect this VM to a Subnet node.       │
│    [Click to select node]                               │
│                                                         │
│ 🟡 WARNING  sql_database_instance_1                    │
│    Cloud SQL instance has no private network connection.│
│    Consider connecting to a VPC for private IP access.  │
│    [Click to select node]                               │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Screen 5: Code Preview — main.tf

The Code Preview panel showing generated Terraform resource definitions.

```
┌─────────────────────────────────────────────────────────┐
│ CODE PREVIEW                              📋 Copy       │
│ [providers.tf] [main.tf ◄] [variables.tf] [outputs.tf] │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  # ================================================    │
│  # CloudCanvas-TF — Auto-generated Terraform           │
│  # ================================================    │
│                                                         │
│  resource "google_compute_network" "my_vpc" {           │
│    name                    = "my-vpc"                   │
│    auto_create_subnetworks = false                      │
│  }                                                      │
│                                                         │
│  resource "google_compute_subnetwork" "my_subnet" {     │
│    name          = "my-subnet"                          │
│    ip_cidr_range = "10.0.1.0/24"                       │
│    region        = var.region                           │
│    network       = google_compute_network.my_vpc.id     │
│  }                                                      │
│                                                         │
│  resource "google_compute_instance" "web_server" {      │
│    name         = "web-server"                          │
│    machine_type = "e2-medium"                           │
│    zone         = "us-central1-a"                       │
│                                                         │
│    boot_disk {                                          │
│      initialize_params {                                │
│        image = "debian-cloud/debian-12"                 │
│        size  = 20                                       │
│        type  = "pd-balanced"                            │
│      }                                                  │
│    }                                                    │
│                                                         │
│    network_interface {                                  │
│      subnetwork = google_compute_subnetwork.             │
│                     my_subnet.id                        │
│    }                                                    │
│  }                                                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Screen 6: Export Menu Open

The Export dropdown menu expanded from the top bar.

```
┌──────────────────────────────────────────────────────────┐
│  📁 My GCP Project        ↩ Undo  ↪ Redo  📤 Export ▾   │
│                                          ┌─────────────┐ │
│                                          │ 💾 Save JSON │ │
│                                          │ 📦 Export    │ │
│                                          │    Terraform │ │
│                                          │    ZIP       │ │
│                                          │ 🖼️ Export    │ │
│                                          │    as PNG    │ │
│                                          └─────────────┘ │
├──────────┬───────────────────────────────────┬───────────┤
│ PALETTE  │         CANVAS                    │ INSPECTOR │
│          │                                   │           │
```

---

## Screen 7: Search Results

The Palette filtered by a search query, showing matching resources.

```
┌──────────┐
│ PALETTE  │
│ ──────── │
│ 🔍 "sql" │
│ ┌──────┐ │
│ │ sql  │ │
│ └──────┘ │
│ ──────── │
│ Results: │
│          │
│ Database │
│  🗄️ SQL  │
│   Instan.│
│  🗃️ SQL  │
│   Databa.│
│  👤 SQL  │
│   User   │
│  🔒 SQL  │
│   SSL    │
│   Cert   │
│          │
│ 4 found  │
└──────────┘
```

---

## Screen 8: Multi-Select Mode

Multiple nodes selected on the canvas with a selection box.

```
┌──────────────────────────────────────────────────────────┐
│          CANVAS                                          │
│                                                          │
│   ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓                   │
│   ┃  ┌──────────────┐              ┃                    │
│   ┃  │ 🖥️ VM        │ ◄ selected  ┃                    │
│   ┃  │ web-server-1 │              ┃                    │
│   ┃  └──────────────┘              ┃                    │
│   ┃                                ┃                    │
│   ┃  ┌──────────────┐              ┃  ┌──────────────┐ │
│   ┃  │ 🖥️ VM        │ ◄ selected  ┃  │ 🗄️ Cloud SQL │ │
│   ┃  │ web-server-2 │              ┃  │ my-database  │ │
│   ┃  └──────────────┘              ┃  └──────────────┘ │
│   ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛                   │
│                                      ▲ not selected     │
│   ── Status: 2 nodes selected ──                        │
│   [Delete Selected] [Copy] [Paste]                      │
│                                                          │
└──────────────────────────────────────────────────────────┘
```
