# Chapter 2: Proposed System

## 2.1 Proposed System

CloudCanvas-TF is architected as a **single-page Angular application** that runs entirely within the user's web browser. The system follows a layered architecture with clear separation of concerns: a UI layer for user interaction, a core layer for state management and business logic, an infrastructure layer for plugin management and code generation, and a storage layer for persistence and export.

### 2.1.1 System Architecture Overview

The architecture is built around four key design pillars:

**1. Plugin Architecture**

Every GCP resource in CloudCanvas-TF is encapsulated as a self-contained plugin that implements the `ResourcePlugin` interface. This interface defines a strict contract that each plugin must fulfill:

```typescript
interface ResourcePlugin {
  kind: string;              // Terraform resource type (e.g., 'google_compute_instance')
  category: string;          // Service category (e.g., 'Compute')
  name: string;              // Human-readable name (e.g., 'VM Instance')
  icon: string;              // SVG icon identifier
  schema: PropertySchema[];  // Property definitions with types, defaults, and validation rules
  defaults(): ResourceProperties;       // Factory function for default property values
  validate(node: GraphNode, edges: GraphEdge[]): Diagnostic[];  // Validation logic
  toTerraform(node: GraphNode, edges: GraphEdge[]): string;     // HCL code generation
  suggestEdges(node: GraphNode): EdgeSuggestion[];               // Suggested connections
}
```

This design ensures that adding a new GCP resource to the system requires only creating a new plugin file — no changes to the core application, canvas, or code generator are necessary. Each plugin owns its schema definition, default values, validation rules, Terraform generation logic, and edge suggestions, making the system highly modular and extensible.

**2. Graph State Management**

The central nervous system of CloudCanvas-TF is the `GraphStateService`, which maintains the complete application state as a directed graph using Angular signals. The state consists of:

- **Nodes:** An array of `GraphNode` objects, each representing a GCP resource on the canvas with its kind, position (x, y), dimensions, user-configured properties, and a unique identifier.
- **Edges:** An array of `GraphEdge` objects, each representing a dependency between two resources with source and target node IDs, source and target port identifiers, and path data for rendering.
- **Metadata:** Project-level information including project name, GCP project ID, default region, and provider version.

Angular signals provide fine-grained reactivity: when a node's property changes, only the components that depend on that specific piece of state re-render. This is critical for canvas performance — moving one node should not trigger re-rendering of 99 other nodes. The `GraphStateService` exposes computed signals for derived state such as selected nodes, filtered diagnostics, and generated Terraform output.

**3. Terraform Engine**

The Terraform code generation engine operates in three stages:

1. **Graph Analysis:** The `GraphEngine` performs topological sorting on the dependency graph to determine the correct declaration order for resources. It also runs cycle detection to identify and report circular dependencies that would cause Terraform to fail.

2. **Per-Node Code Generation:** For each node in topological order, the engine invokes the node's plugin `toTerraform()` method, passing the node's properties and its connected edges. The plugin generates the HCL resource block, inserting proper reference expressions for edge-connected resources (e.g., `network = google_compute_network.${ref}.id`).

3. **Assembly:** The engine assembles the complete Terraform configuration by combining the `terraform {}` version constraint block, the `provider "google" {}` block, and all resource blocks in dependency order. The result is a syntactically valid, properly-ordered HCL file.

**4. Validation Pipeline**

The validation engine runs continuously as the user designs, providing real-time feedback on configuration correctness:

- **Per-Node Validation:** Each plugin's `validate()` method checks its own node's properties against its schema — required fields, value constraints, format patterns, and valid enum values.
- **Cross-Reference Validation:** The validation engine checks edges for compatibility — ensuring that a subnet's network edge actually points to a VPC resource, not a storage bucket.
- **Graph-Level Validation:** Global checks verify that the dependency graph is acyclic, that the provider configuration is complete, and that resource names are unique within their type.
- **Diagnostic Output:** Validation results are emitted as `Diagnostic` objects with a severity level (`error` or `warning`), the affected node ID, a human-readable message, and an optional property path pointing to the specific field.

### 2.1.2 Architecture Diagram

The following diagram illustrates the system's layered architecture and the relationships between its components:

```mermaid
graph TB
    subgraph UI Layer
        Canvas[SVG Canvas]
        Palette[Resource Palette]
        Inspector[Property Inspector]
        CodePreview[Code Preview]
        Diagnostics[Diagnostics Panel]
    end
    subgraph Core
        GraphState[Graph State Service]
        History[History Service]
        Validation[Validation Engine]
    end
    subgraph Infrastructure
        PluginRegistry[Plugin Registry]
        Plugins[66 Resource Plugins]
        TFGenerator[Terraform Generator]
        GraphEngine[Graph Engine]
    end
    subgraph Storage
        LocalStorage[LocalStorage]
        Export[Export Service]
    end
    Canvas --> GraphState
    Palette --> GraphState
    Inspector --> GraphState
    GraphState --> Validation
    GraphState --> TFGenerator
    GraphState --> History
    TFGenerator --> PluginRegistry
    Validation --> PluginRegistry
    PluginRegistry --> Plugins
    TFGenerator --> GraphEngine
    GraphState --> LocalStorage
    GraphState --> Export
    CodePreview --> TFGenerator
    Diagnostics --> Validation
```

**Data Flow Description:**

1. **User Interaction → State:** When a user drags a resource from the **Palette**, drops it on the **Canvas**, or edits properties in the **Inspector**, the action is dispatched to the **Graph State Service**, which updates the reactive signal-based state.

2. **State → History:** Every state mutation is captured by the **History Service**, pushing a snapshot onto the undo stack and clearing the redo stack.

3. **State → Validation:** On every state change, the **Validation Engine** queries the **Plugin Registry** to retrieve the relevant plugin for each node, invokes its `validate()` method, and emits diagnostics to the **Diagnostics Panel**.

4. **State → Code Generation:** Simultaneously, the **Terraform Generator** queries the **Plugin Registry** for each node's plugin, uses the **Graph Engine** to topologically sort the dependency graph, invokes each plugin's `toTerraform()` method in order, and assembles the complete HCL output displayed in the **Code Preview** panel.

5. **State → Persistence:** The state is serialized and persisted to **LocalStorage** on every change (debounced). The **Export Service** handles JSON project export/import and Terraform ZIP generation on user request.

---

## 2.2 Objectives of the System

CloudCanvas-TF is designed to achieve the following objectives:

### Objective 1: Eliminate Manual Terraform Coding Errors Through Visual Design

By providing a visual drag-and-drop interface, the system removes the need for users to write HCL syntax by hand. Resource properties are configured through structured form inputs with type checking, dropdowns for enum values, and required field indicators — eliminating typos, syntax errors, and malformed expressions that are common in manual Terraform coding.

### Objective 2: Support All Major GCP Services with Comprehensive Resource Coverage

The system provides 66 resource plugins spanning 13 GCP service categories — from core infrastructure (Compute, Network, Storage) to advanced services (AI/ML, Analytics, Serverless). This breadth ensures that users can design complete, real-world GCP architectures without leaving the tool or hand-writing supplementary Terraform code.

### Objective 3: Generate Production-Ready, Properly-Referenced Terraform HCL

The generated Terraform code is not a rough draft — it is production-ready HCL with correct resource attribute names, proper inter-resource reference expressions (e.g., `google_compute_subnetwork.main.network = google_compute_network.vpc.id`), Terraform version constraints, and Google provider configuration. Users can download and run `terraform init && terraform apply` directly.

### Objective 4: Validate Configurations in Real-Time with Actionable Diagnostics

Unlike manual Terraform development where errors surface only at `terraform plan` or `terraform apply` time, CloudCanvas-TF validates configurations continuously as the user designs. Diagnostics appear instantly in a dedicated panel, with error/warning severity, the affected resource name, and a clear description of what needs to be fixed.

### Objective 5: Manage Resource Dependencies Automatically via Graph Topology

The system models infrastructure as a directed acyclic graph and automatically manages dependencies. When a user draws an edge from a subnet to a VPC, the system generates the correct Terraform reference expression and ensures the VPC is declared before the subnet in the output. Circular dependencies are detected and reported immediately.

### Objective 6: Provide Instant Visual Feedback on Infrastructure Design

Every action on the canvas produces immediate visual feedback — nodes appear where dropped, edges curve smoothly between connection ports, selected nodes highlight, and diagnostics update in real-time. The code preview panel refreshes instantly, showing the user exactly what Terraform code their visual design produces. This tight feedback loop accelerates learning and design iteration.

### Objective 7: Enable Project Persistence and Portability

Projects are automatically saved to the browser's LocalStorage, surviving tab closures and browser restarts. For portability, projects can be exported as JSON files — enabling version control (commit to Git), sharing with team members, and backup. The JSON format captures the complete graph state: nodes, edges, positions, properties, and metadata.

### Objective 8: Run Entirely in the Browser — No Backend, No Accounts, No Cost

CloudCanvas-TF requires no server infrastructure, no user accounts, no API keys, and no subscription fees. The entire application — including code generation, validation, graph analysis, and persistence — runs within the browser's JavaScript runtime. This eliminates hosting costs for the developer, removes authentication friction for users, ensures that sensitive infrastructure designs never leave the user's machine, and enables fully offline usage after initial page load.

### Objective 9: Support Undo/Redo for Iterative Design

Infrastructure design is an iterative process. Users frequently experiment with different architectures, add and remove resources, and restructure dependencies. The full undo/redo system (accessible via `Ctrl+Z` / `Ctrl+Shift+Z` or toolbar buttons) allows users to freely experiment, knowing they can instantly revert any change without manually reconstructing prior states.

### Objective 10: Provide an Extensible Plugin Architecture for Future Growth

The plugin-based architecture ensures that the system can grow with GCP. When Google releases new services or resource types, a new plugin can be added by implementing the `ResourcePlugin` interface — no changes to the core application, canvas rendering, or code generation engine are required. This separation of concerns makes the system maintainable and future-proof.

---

## 2.3 User Requirements

### 2.3.1 Functional Requirements

The following functional requirements define what the system must do from the user's perspective:

| ID | Requirement | Description |
|---|---|---|
| **FR-01** | Drag and Drop Resources | Users shall be able to drag GCP resource types from a categorized palette panel and drop them onto the SVG canvas to create new resource nodes at the desired position. |
| **FR-02** | Configure Resource Properties | Users shall be able to select a resource node on the canvas and configure its properties through a structured inspector panel with appropriate input controls (text fields, dropdowns, checkboxes, number inputs) based on the resource's schema. |
| **FR-03** | Draw Dependency Edges | Users shall be able to draw directed edges between resource nodes by clicking on a source node's output port and dragging to a target node's input port, establishing a Terraform dependency relationship. |
| **FR-04** | View Generated Terraform Code | Users shall be able to view the complete generated Terraform HCL configuration in a real-time code preview panel that updates automatically as the canvas design changes. |
| **FR-05** | Validate Configurations | Users shall be able to see real-time validation diagnostics (errors and warnings) in a dedicated diagnostics panel, with each diagnostic identifying the affected resource, the specific issue, and its severity. |
| **FR-06** | Save and Load Projects | Users shall be able to save their current project to the browser's LocalStorage and load previously saved projects. The system shall auto-save after every modification. |
| **FR-07** | Export Project as JSON | Users shall be able to export the current project as a `.json` file for backup, sharing, or version control. |
| **FR-08** | Import Project from JSON | Users shall be able to import a previously exported `.json` project file, restoring the complete canvas state including nodes, edges, positions, and properties. |
| **FR-09** | Export Terraform as ZIP | Users shall be able to download the generated Terraform configuration as a `.zip` archive containing properly structured `.tf` files ready for `terraform init`. |
| **FR-10** | Undo/Redo Operations | Users shall be able to undo the most recent operation (`Ctrl+Z`) and redo a previously undone operation (`Ctrl+Shift+Z`). All canvas operations — adding, removing, moving, connecting, and editing — shall be undoable. |
| **FR-11** | Search Resources in Palette | Users shall be able to search for GCP resource types by name in the palette panel using a text search field, filtering the displayed resources in real-time. |
| **FR-12** | Copy and Paste Resource Nodes | Users shall be able to copy selected resource nodes (`Ctrl+C`) and paste them (`Ctrl+V`) onto the canvas, creating duplicate nodes with the same configuration at an offset position. |
| **FR-13** | Delete Resources and Edges | Users shall be able to delete selected resource nodes and edges from the canvas using the `Delete` key or a context menu action. Deleting a node shall also remove all connected edges. |
| **FR-14** | Pan and Zoom Canvas | Users shall be able to pan the canvas by clicking and dragging on empty space, and zoom in/out using the mouse scroll wheel or pinch gestures, to navigate large infrastructure designs. |
| **FR-15** | Select Multiple Resources | Users shall be able to select multiple resource nodes by holding `Shift` and clicking, or by drawing a selection rectangle, to perform bulk operations (move, delete, copy). |

### 2.3.2 Non-Functional Requirements

The following non-functional requirements define the quality attributes and constraints of the system:

| ID | Requirement | Description | Metric / Target |
|---|---|---|---|
| **NFR-01** | Performance — Response Time | All user interactions (node drag, property edit, edge draw, undo/redo) shall produce visible feedback within a sub-second timeframe. | < 100ms for UI feedback; < 500ms for code regeneration |
| **NFR-02** | Performance — Scalability | The canvas shall support at least 100 resource nodes with connected edges without noticeable performance degradation (frame drops, input lag, or delayed code generation). | ≥ 100 nodes at 60fps canvas interaction |
| **NFR-03** | Availability — Offline Operation | After the initial page load, the application shall function fully without an internet connection. All features — canvas interaction, code generation, validation, save/load, and export — shall work offline. | 100% feature availability offline |
| **NFR-04** | Usability — Dark Theme | The application shall use a dark color scheme optimized for extended working sessions in low-light environments, reducing eye strain and improving focus during long design sessions. | WCAG AA contrast ratio (≥ 4.5:1) for all text |
| **NFR-05** | Usability — Responsive Layout | The application layout shall adapt to viewport widths of 1024 pixels and above, with resizable panels and a responsive toolbar. The canvas shall occupy the maximum available space. | Functional at 1024 × 768; optimized for 1920 × 1080+ |
| **NFR-06** | Usability — Keyboard Accessibility | Core operations shall be accessible via keyboard shortcuts: `Ctrl+Z` (undo), `Ctrl+Shift+Z` (redo), `Ctrl+C` (copy), `Ctrl+V` (paste), `Delete` (remove), `Ctrl+S` (save), `Ctrl+A` (select all). | All listed shortcuts functional |
| **NFR-07** | Reliability — Data Persistence | Project data shall be automatically persisted to LocalStorage after every modification, ensuring that no work is lost due to accidental tab closure, browser crash, or navigation away from the page. | Auto-save within 1 second of last change |
| **NFR-08** | Security — Client-Side Only | No user data — including project designs, resource configurations, and generated Terraform code — shall be transmitted to any external server. All processing and storage shall occur exclusively within the browser. | Zero network requests for application logic |
| **NFR-09** | Maintainability — Plugin Isolation | Adding a new GCP resource plugin shall require creating only a single new file implementing the `ResourcePlugin` interface, with no modifications to core application code, canvas rendering, or the Terraform generation engine. | Single-file plugin addition |
| **NFR-10** | Portability — Cross-Browser | The application shall function correctly on the latest two major versions of Google Chrome, Mozilla Firefox, Microsoft Edge, and Safari. | Tested on 4 browsers, latest 2 versions each |
| **NFR-11** | Compatibility — Terraform Output | The generated Terraform HCL shall be compatible with Terraform CLI version 1.x and Google provider version ~6.0, producing valid configurations that pass `terraform validate` without errors. | `terraform validate` passes on generated output |

---

*End of Chapter 2*
