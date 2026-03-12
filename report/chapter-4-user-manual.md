# Chapter 4: User Manual

## 4.1 Getting Started

### 4.1.1 Prerequisites

Before installing CloudCanvas-TF, ensure the following software is available on your system:

| Requirement | Minimum Version | Purpose |
|-------------|----------------|---------|
| Node.js | 24.13.1 | JavaScript runtime |
| npm | 10.x | Package manager (bundled with Node.js) |
| Angular CLI | 21.x | Development server and build tooling |
| Modern Browser | Chrome 120+, Firefox 115+, Edge 120+ | ES2022 support required |

### 4.1.2 Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/cloudcanvas-tf/cloudcanvas-tf.git
   cd cloudcanvas-tf
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   ng serve
   ```

4. **Open the application:**
   Navigate to `http://localhost:4200` in your web browser.

The application loads entirely in the browser — no backend server, database, or cloud account is required.

---

## 4.2 Using the Application

### Step 1: Understanding the Interface

CloudCanvas-TF features a multi-panel layout designed for efficient infrastructure design:

```
┌──────────────────────────────────────────────────────────────────┐
│  📁 Project Name (editable)    ↩ Undo  ↪ Redo  📤 Export  🔍   │
├────────────┬───────────────────────────────────┬─────────────────┤
│            │                                   │                 │
│  PALETTE   │          CANVAS                   │   INSPECTOR     │
│            │                                   │                 │
│  ▸ Compute │    ┌──────┐      ┌──────┐        │  Instance Name  │
│  ▸ Network │    │ VM-1 │──────│ VPC  │        │  [my-vm      ]  │
│  ▸ Storage │    └──────┘      └──────┘        │                 │
│  ▸ Database│                                   │  Machine Type   │
│  ▸ IAM     │                                   │  [e2-medium  ▼] │
│  ...       │                                   │                 │
│            │                                   │  Zone           │
│            │                                   │  [us-central1-a]│
│            ├───────────────────┬───────────────┤                 │
│            │ ⚠ DIAGNOSTICS    │ </> CODE      │                 │
│            │ 🔴 1 error       │ providers.tf  │                 │
│            │ 🟡 2 warnings    │ main.tf       │                 │
└────────────┴───────────────────┴───────────────┴─────────────────┘
```

- **Top Bar:** Project name (click to edit), Undo/Redo buttons, Export menu, and Search bar.
- **Left Panel (Palette):** Browse and search 66 GCP resources organized across 13 categories including Compute, Networking, Storage, Database, IAM, Serverless, Container, Data Analytics, AI/ML, Operations, Security, DNS, and Integration.
- **Center (Canvas):** The visual design area where resources appear as node cards. Drag, drop, and connect resources to build your architecture.
- **Right Panel (Inspector):** When a resource node is selected, this panel displays all configurable properties with appropriate input controls.
- **Bottom-Left (Diagnostics):** Displays real-time validation errors, warnings, and informational messages.
- **Bottom-Right (Code Preview):** Shows the generated Terraform `.tf` files with syntax highlighting and tabbed navigation.

### Step 2: Adding Resources

1. **Browse categories:** Click a category name in the Palette (e.g., "Compute") to expand it and reveal available resources.
2. **Add to canvas:** Click a resource name (e.g., "VM Instance") or drag it directly onto the canvas.
3. **Placement:** The resource appears as a node card at the drop position (or at a default position if clicked). Each node displays its icon, resource type, and name.

A newly added node is automatically assigned a default name (e.g., `compute_instance_1`) and populated with sensible default property values.

### Step 3: Configuring Resources

1. **Select a node:** Click any node on the canvas to select it. A blue highlight border appears, and the Inspector panel updates to show that resource's properties.
2. **Edit properties:** The Inspector panel displays form controls tailored to each property:
   - **Text fields:** Type values directly. Required fields are marked with an asterisk (*).
   - **Dropdowns:** Select from predefined options (e.g., machine types: `e2-micro`, `e2-small`, `e2-medium`).
   - **Boolean toggles:** Switch on/off for boolean settings (e.g., "Allow Stopping for Update").
   - **Number inputs:** Enter numeric values (e.g., disk size in GB).
3. **Property groups:** Advanced or less common properties are organized into collapsible groups (e.g., "Disk", "Advanced").
4. **Live updates:** Changes are reflected immediately in the generated Terraform code.

### Step 4: Connecting Resources (Dependencies)

Resource connections represent Terraform dependencies and references:

1. **Reveal connector:** Hover over a node to reveal the connector bar at the bottom of the card.
2. **Draw an edge:** Click the connector bar and drag to another node on the canvas.
3. **Edge created:** A directed edge (line with arrow) is drawn between the two nodes, representing a dependency relationship.
4. **Automatic references:** The Terraform generator automatically creates proper resource references in the generated code.

**Example:** Connecting a Cloud SQL Database to a Cloud SQL Instance generates:
```hcl
resource "google_sql_database" "my_database" {
  name     = "my-database"
  instance = google_sql_database_instance.my_instance.name
}
```

The edge also triggers validation — for instance, a VM Instance without a Subnet connection generates a warning suggesting the attachment.

### Step 5: Viewing Generated Terraform

The Code Preview panel (bottom-right) displays the generated Terraform configuration files in real time:

| Tab | Description |
|-----|-------------|
| `providers.tf` | Google provider configuration with project and region variables |
| `main.tf` | All resource definitions in topologically sorted order |
| `variables.tf` | Input variables for project ID and region with defaults |
| `outputs.tf` | Output values exposing resource IDs |
| `README.generated.md` | Auto-generated documentation listing all resources |

- **Tab navigation:** Click any filename tab to view that file's content.
- **Copy to clipboard:** Click the "Copy" button to copy the currently viewed file's content.
- **Syntax highlighting:** Terraform HCL syntax is highlighted for readability.
- **Auto-update:** Code regenerates automatically whenever nodes, edges, or properties change.

### Step 6: Validating Configuration

The Diagnostics panel provides continuous, real-time validation feedback:

- 🔴 **Errors** — Critical issues that must be fixed. Examples:
  - Missing required fields (e.g., "Instance name is required")
  - Invalid configurations or type mismatches
- 🟡 **Warnings** — Non-blocking recommendations. Examples:
  - "VM has no subnet — it will use the default network"
  - Missing recommended connections or best-practice violations
- 🔵 **Info** — Helpful suggestions and tips for optimization

**Interactive navigation:** Click any diagnostic message to automatically select and scroll to the problematic node on the canvas. The Inspector panel updates to show the relevant properties, enabling quick fixes.

### Step 7: Saving and Exporting

**Auto-save:** Projects are automatically saved to the browser's LocalStorage as you make changes. The last-saved timestamp is displayed in the interface.

**Export options** (accessible via the Export menu in the top bar):

| Option | Description |
|--------|-------------|
| Save as JSON | Downloads the complete project as a `.json` file. This file can be reimported to restore the entire design. |
| Export Terraform ZIP | Downloads all generated `.tf` files bundled in a `.zip` archive, ready for `terraform init && terraform apply`. |
| Export as PNG | Captures and downloads a screenshot of the current canvas as a PNG image, suitable for documentation. |

### Step 8: Advanced Features

- **Undo/Redo:** Press `Ctrl+Z` to undo and `Ctrl+Shift+Z` to redo. All operations — adding nodes, removing edges, editing properties — are tracked in the undo history. Toolbar buttons are also available.
- **Multi-select:** Hold `Ctrl` and click multiple nodes, or click and drag on an empty canvas area to create a selection box. Multi-selected nodes can be moved, copied, or deleted together.
- **Copy/Paste:** Select one or more nodes, press `Ctrl+C` to copy, then `Ctrl+V` to paste. Pasted nodes are offset by 50px and assigned new unique names. Internal edges between copied nodes are preserved.
- **Pan:** Click and drag on an empty area of the canvas to pan the viewport.
- **Zoom:** Use the mouse wheel to zoom in and out, or use the zoom controls in the bottom-left corner.
- **Search:** Press `Ctrl+K` or click the search bar to search for resources by name or type. Matching resources in the palette are filtered instantly.
- **Delete:** Select a node and click the ✕ button on the node card, or press the `Delete` key. Connected edges are automatically removed.

---

## 4.3 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Z` | Undo last action |
| `Ctrl+Shift+Z` | Redo last undone action |
| `Ctrl+C` | Copy selected node(s) to clipboard |
| `Ctrl+V` | Paste node(s) from clipboard |
| `Delete` | Remove selected node(s) and connected edges |
| `Ctrl+K` | Focus the search bar |
| `Ctrl+S` | Save project to LocalStorage |
| `Mouse Wheel` | Zoom in/out on the canvas |
| `Click+Drag` (empty area) | Pan the canvas viewport |
| `Ctrl+Click` | Toggle node in multi-selection |

---

## 4.4 Workflow Summary

A typical workflow for designing GCP infrastructure with CloudCanvas-TF:

1. **Plan** — Identify the GCP resources needed for your architecture.
2. **Add** — Drag resources from the palette onto the canvas.
3. **Configure** — Select each node and fill in properties via the Inspector.
4. **Connect** — Draw edges between dependent resources (e.g., VM → Subnet → VPC).
5. **Validate** — Review the Diagnostics panel and resolve all errors.
6. **Review** — Examine the generated Terraform code in the Code Preview panel.
7. **Export** — Download the Terraform ZIP and apply it to your GCP project.

```bash
# After exporting the ZIP:
unzip cloudcanvas-tf-export.zip -d my-infra
cd my-infra
terraform init
terraform plan
terraform apply
```
