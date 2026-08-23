# Chapter 3: Analysis and Design

## 3.1 Entity Relationship Diagram (ERD)

The following ERD captures the core data model of CloudCanvas-TF, illustrating the relationships between projects, graphs, nodes, edges, plugins, and generated artifacts.

```mermaid
erDiagram
    PROJECT_DATA {
        number schemaVersion
        object metadata
    }
    INFRA_GRAPH {
        array nodes
        array edges
    }
    INFRA_NODE {
        string id
        ResourceKind kind
        string name
        object properties
        array tags
        number version
        object position
    }
    INFRA_EDGE {
        string id
        string from
        string to
        EdgeRelationship relationship
    }
    RESOURCE_PLUGIN {
        ResourceKind kind
        string category
        string displayName
        string description
        string icon
        object schema
    }
    JSON_SCHEMA_PROPERTY {
        string type
        string label
        boolean required
        unknown default
        array options
        string placeholder
        string group
    }
    TERRAFORM_BLOCK {
        string blockType
        string resourceType
        string name
        object attributes
        array nestedBlocks
    }
    DIAGNOSTIC {
        string severity
        string code
        string nodeId
        string field
        string message
        string remediation
    }
    GENERATED_FILE {
        string filename
        string content
    }
    PROJECT_METADATA {
        string projectName
        string region
        string projectId
        string lastModified
    }
    POSITION {
        number x
        number y
    }

    PROJECT_DATA ||--|| INFRA_GRAPH : contains
    PROJECT_DATA ||--|| PROJECT_METADATA : has
    INFRA_GRAPH ||--o{ INFRA_NODE : has
    INFRA_GRAPH ||--o{ INFRA_EDGE : has
    INFRA_NODE ||--|| POSITION : "positioned at"
    INFRA_NODE ||--o{ JSON_SCHEMA_PROPERTY : "properties defined by"
    INFRA_EDGE }o--|| INFRA_NODE : "from"
    INFRA_EDGE }o--|| INFRA_NODE : "to"
    RESOURCE_PLUGIN ||--o{ JSON_SCHEMA_PROPERTY : "schema defines"
    RESOURCE_PLUGIN ||--o{ TERRAFORM_BLOCK : generates
    RESOURCE_PLUGIN ||--o{ DIAGNOSTIC : produces
    TERRAFORM_BLOCK ||--o{ TERRAFORM_BLOCK : "nested blocks"
    RESOURCE_PLUGIN ||--o{ GENERATED_FILE : "output as"
```

### Entity Descriptions

| Entity | Description |
|--------|-------------|
| **PROJECT_DATA** | Root container for a saved project. Includes schema version for migration support, the infrastructure graph, and project metadata. |
| **INFRA_GRAPH** | The core graph data structure holding all nodes (resources) and edges (relationships). Serves as the single source of truth for the visual design. |
| **INFRA_NODE** | Represents a single GCP resource on the canvas. Each node has a unique ID, a `kind` that maps to a plugin, user-editable `name`, a `properties` bag driven by the plugin schema, optional `tags`, a `version` counter for change tracking, and a canvas `position`. |
| **INFRA_EDGE** | A directed relationship between two nodes. The `relationship` field is a discriminated union of 17 edge types (e.g., `depends_on`, `network_attachment`, `contains`, `backend`, `url_map`) that drive Terraform reference generation. |
| **RESOURCE_PLUGIN** | Defines the behavior for one GCP resource kind. Provides display metadata, a JSON schema for property editing, default values, validation logic, Terraform code generation, and edge suggestion. |
| **JSON_SCHEMA_PROPERTY** | Describes a single configurable property within a plugin's schema. Supports string, number, boolean, and select types with labels, defaults, options, placeholders, and logical grouping. |
| **TERRAFORM_BLOCK** | An intermediate representation of a Terraform HCL block. Contains the block type (`resource`, `data`, `variable`), resource type, local name, attributes map, and recursively nested blocks. |
| **DIAGNOSTIC** | A validation finding attached to a specific node and optionally a specific field. Severity levels are `error`, `warning`, and `info`. Includes a machine-readable `code` and a human-readable `remediation` suggestion. |
| **GENERATED_FILE** | A complete Terraform file ready for export, with a filename (e.g., `main.tf`, `variables.tf`) and string content in HCL syntax. |
| **PROJECT_METADATA** | Project-level settings: name, GCP project ID, default region, and last-modified timestamp. |
| **POSITION** | Canvas coordinates for node placement, enabling layout persistence across sessions. |

---

## 3.2 Module Hierarchy Diagram

The application follows a flat, standalone-component architecture (Angular 21). The hierarchy below shows the component tree and service dependency layers.

```mermaid
graph TD
    A["AppComponent (Shell)"] --> TB["TopBarComponent"]
    A --> P["PaletteComponent"]
    A --> CV["CanvasComponent"]
    A --> IN["InspectorComponent"]
    A --> D["DiagnosticsComponent"]
    A --> CP["CodePreviewComponent"]

    subgraph "Core Services"
        GSS["GraphStateService"]
        HS["HistoryService"]
        PRS["PluginRegistryService"]
        TGS["TerraformGeneratorService"]
        GES["GraphEngineService"]
        VS["ValidationService"]
        SS["StorageService"]
        ES["ExportService"]
    end

    subgraph "Plugin Layer (66 Plugins)"
        direction LR
        PC["Compute (7)"]
        PN["Network (12)"]
        PLB["Load Balancing (11)"]
        PST["Storage (2)"]
        PK["Kubernetes (2)"]
        PDB["Database (7)"]
        PSV["Serverless (4)"]
        PM["Messaging (3)"]
        PA["Analytics (5)"]
        PAI["AI/ML (2)"]
        PSC["Security (5)"]
        PDO["DevOps (2)"]
        PMO["Monitoring (4)"]
    end

    CV --> GSS
    CV --> PRS
    IN --> GSS
    IN --> PRS
    P --> PRS
    D --> GSS
    CP --> GSS
    TB --> GSS
    TB --> ES

    GSS --> HS
    GSS --> VS
    GSS --> TGS
    GSS --> SS
    TGS --> GES
    TGS --> PRS
    VS --> PRS
    PRS --> PC & PN & PLB & PST & PK & PDB & PSV & PM & PA & PAI & PSC & PDO & PMO
```

---

## 3.3 Use Case Diagram

```mermaid
graph LR
    User(("👤 User"))

    UC1["Add Resource (Drag from Palette)"]
    UC2["Configure Properties"]
    UC3["Connect Resources (Draw Edge)"]
    UC4["Delete Resource"]
    UC5["Delete Edge"]
    UC6["Generate Terraform"]
    UC7["Validate Design"]
    UC8["Export Project (JSON/ZIP)"]
    UC9["Import Project"]
    UC10["Undo / Redo"]
    UC11["Search Resources"]
    UC12["Copy / Paste Nodes"]
    UC13["Pan / Zoom Canvas"]
    UC14["Save Project"]
    UC15["View Diagnostics"]
    UC16["Select / Multi-Select"]

    User --- UC1
    User --- UC2
    User --- UC3
    User --- UC4
    User --- UC5
    User --- UC6
    User --- UC7
    User --- UC8
    User --- UC9
    User --- UC10
    User --- UC11
    User --- UC12
    User --- UC13
    User --- UC14
    User --- UC15
    User --- UC16

    UC1 -->|"triggers"| UC7
    UC2 -->|"triggers"| UC7
    UC3 -->|"triggers"| UC7
    UC7 -->|"auto-triggers"| UC6
    UC6 -->|"updates"| UC15
```

### Use Case Descriptions

| Use Case | Actor | Description |
|----------|-------|-------------|
| Add Resource | User | Drag a resource from the Palette onto the Canvas. A new `InfraNode` is created with plugin defaults. |
| Configure Properties | User | Select a node and edit its properties in the Inspector panel using the dynamic form. |
| Connect Resources | User | Draw an edge between two nodes on the canvas, selecting the relationship type. |
| Delete Resource | User | Remove a selected node and all its connected edges from the graph. |
| Delete Edge | User | Remove a specific edge between two nodes. |
| Generate Terraform | System | Automatically generate Terraform HCL files from the current graph using topological sort and plugin `toTerraform()`. |
| Validate Design | System | Run per-node validation via plugins and cross-cutting checks (e.g., cycle detection). Produces `Diagnostic` entries. |
| Export Project | User | Download the project as JSON or as a ZIP containing Terraform files. |
| Import Project | User | Load a previously saved `ProjectData` JSON file into the editor. |
| Undo / Redo | User | Step backward or forward through the graph history stack. |
| Search Resources | User | Filter the Palette or search across placed nodes by name or kind. |
| Copy / Paste | User | Duplicate selected nodes with offset positions. |
| Pan / Zoom | User | Navigate the SVG canvas using mouse drag (pan) and scroll wheel (zoom). |
| Save Project | System | Persist the current `ProjectData` to LocalStorage automatically. |
| View Diagnostics | User | Review validation errors, warnings, and info messages; click to select the offending node. |
| Select / Multi-Select | User | Click to select a single node or drag-select / Shift-click for multiple nodes. |

---

## 3.4 Class Diagram

```mermaid
classDiagram
    class InfraNode {
        +string id
        +ResourceKind kind
        +string name
        +Record~string,unknown~ properties
        +string[] tags
        +number version
        +Position position
    }

    class InfraEdge {
        +string id
        +string from
        +string to
        +EdgeRelationship relationship
    }

    class InfraGraph {
        +InfraNode[] nodes
        +InfraEdge[] edges
    }

    class ResourcePlugin {
        +ResourceKind kind
        +string category
        +string displayName
        +string description
        +string icon
        +JsonSchema schema
        +defaults() Record~string,unknown~
        +validate(node, graph) Diagnostic[]
        +toTerraform(node, graph) TerraformBlock[]
        +suggestEdges(node, graph) InfraEdge[]
    }

    class TerraformBlock {
        +string blockType
        +string resourceType
        +string name
        +Record~string,unknown~ attributes
        +TerraformBlock[] nestedBlocks
    }

    class Diagnostic {
        +string severity
        +string code
        +string nodeId
        +string field
        +string message
        +string remediation
    }

    class GraphStateService {
        +Signal~InfraGraph~ graph
        +Signal~string~ selectedNodeId
        +Signal~Diagnostic[]~ diagnostics
        +Signal~GeneratedFile[]~ generatedFiles
        +Signal~string~ projectName
        +Signal~boolean~ isDirty
        +addNode(kind, position) void
        +removeNode(id) void
        +updateNodeProperties(id, props) void
        +addEdge(from, to, relationship) void
        +removeEdge(id) void
        +selectNode(id) void
        +undo() void
        +redo() void
        +copySelected() void
        +paste() void
        +loadGraph(data) void
        +clearGraph() void
    }

    class HistoryService {
        +pushState(graph) void
        +undo() InfraGraph
        +redo() InfraGraph
        +canUndo() boolean
        +canRedo() boolean
    }

    class PluginRegistryService {
        +register(plugin) void
        +getPlugin(kind) ResourcePlugin
        +getAllPlugins() ResourcePlugin[]
        +getPluginsByCategory(cat) ResourcePlugin[]
    }

    class TerraformGeneratorService {
        +generate(graph, projectId, region) GeneratedFile[]
        -serializeBlock(block) string
        -buildHCL(blocks) string
    }

    class GraphEngineService {
        +buildAdjacencyMap(graph) Map
        +detectCycle(graph) boolean
        +topologicalSort(graph) InfraNode[]
        +getConnectedNodes(nodeId, graph) InfraNode[]
    }

    class ValidationService {
        +validateAll(graph) Diagnostic[]
        -validateNode(node, graph) Diagnostic[]
        -crossCuttingChecks(graph) Diagnostic[]
    }

    class StorageService {
        +save(data) void
        +load() ProjectData
        +clear() void
    }

    class ExportService {
        +exportJSON(data) Blob
        +exportZIP(files) Blob
    }

    InfraGraph *-- InfraNode
    InfraGraph *-- InfraEdge
    InfraEdge --> InfraNode : from/to

    GraphStateService --> HistoryService : uses
    GraphStateService --> ValidationService : triggers
    GraphStateService --> TerraformGeneratorService : triggers
    GraphStateService --> StorageService : persists via

    TerraformGeneratorService --> GraphEngineService : topological sort
    TerraformGeneratorService --> PluginRegistryService : gets plugins
    ValidationService --> PluginRegistryService : gets plugins

    PluginRegistryService o-- ResourcePlugin : manages
    ResourcePlugin ..> TerraformBlock : generates
    ResourcePlugin ..> Diagnostic : produces
```

---

## 3.5 Object Diagram

The following object diagram shows a concrete example: a VPC network with a subnet, a firewall rule, and a VM instance.

```mermaid
graph TD
    subgraph "InfraGraph Instance"
        N1["InfraNode\n─────────\nid: 'node-vpc-1'\nkind: 'vpc-network'\nname: 'production-vpc'\nproperties:\n  autoCreateSubnetworks: false\n  routingMode: 'REGIONAL'\ntags: ['production']\nversion: 1\nposition: {x: 200, y: 100}"]

        N2["InfraNode\n─────────\nid: 'node-subnet-1'\nkind: 'subnet'\nname: 'app-subnet'\nproperties:\n  ipCidrRange: '10.0.1.0/24'\n  region: 'us-central1'\n  privateIpGoogleAccess: true\ntags: ['app-tier']\nversion: 1\nposition: {x: 200, y: 250}"]

        N3["InfraNode\n─────────\nid: 'node-fw-1'\nkind: 'firewall-rule'\nname: 'allow-http'\nproperties:\n  direction: 'INGRESS'\n  priority: 1000\n  sourceRanges: ['0.0.0.0/0']\n  allowed: [{protocol: 'tcp', ports: ['80','443']}]\ntags: []\nversion: 1\nposition: {x: 400, y: 100}"]

        N4["InfraNode\n─────────\nid: 'node-vm-1'\nkind: 'compute-instance'\nname: 'web-server-1'\nproperties:\n  machineType: 'e2-medium'\n  zone: 'us-central1-a'\n  bootDiskImage: 'debian-12'\n  bootDiskSizeGb: 20\ntags: ['http-server']\nversion: 1\nposition: {x: 400, y: 250}"]

        E1["InfraEdge\n─────────\nid: 'edge-1'\nfrom: 'node-subnet-1'\nto: 'node-vpc-1'\nrelationship: 'network_attachment'"]

        E2["InfraEdge\n─────────\nid: 'edge-2'\nfrom: 'node-fw-1'\nto: 'node-vpc-1'\nrelationship: 'network_attachment'"]

        E3["InfraEdge\n─────────\nid: 'edge-3'\nfrom: 'node-vm-1'\nto: 'node-subnet-1'\nrelationship: 'network_attachment'"]

        N2 -->|"network_attachment"| N1
        N3 -->|"network_attachment"| N1
        N4 -->|"network_attachment"| N2
    end
```

This instance would generate the following Terraform resources:
- `google_compute_network.production_vpc`
- `google_compute_subnetwork.app_subnet` (referencing the VPC)
- `google_compute_firewall.allow_http` (referencing the VPC)
- `google_compute_instance.web_server_1` (referencing the subnet)

---

## 3.6 Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Palette as PaletteComponent
    participant GSS as GraphStateService
    participant HS as HistoryService
    participant PRS as PluginRegistryService
    participant Canvas as CanvasComponent
    participant VS as ValidationService
    participant TGS as TerraformGeneratorService
    participant GES as GraphEngineService
    participant CP as CodePreviewComponent
    participant SS as StorageService

    User->>Palette: Drag "Compute Instance" onto canvas
    Palette->>GSS: addNode('compute-instance', {x:300, y:200})
    GSS->>PRS: getPlugin('compute-instance')
    PRS-->>GSS: plugin (schema, defaults)
    GSS->>GSS: Create InfraNode with plugin.defaults()
    GSS->>GSS: Update graph signal (add node)
    GSS->>HS: pushState(currentGraph)
    HS-->>GSS: State saved to undo stack

    GSS->>Canvas: graph signal updated
    Canvas->>Canvas: Re-render SVG (new node appears)

    GSS->>VS: validateAll(graph)
    VS->>PRS: getPlugin(node.kind) for each node
    VS->>VS: Run plugin.validate() per node
    VS->>VS: Run crossCuttingChecks(graph)
    VS-->>GSS: Diagnostic[] results
    GSS->>GSS: Update diagnostics signal

    GSS->>TGS: generate(graph, projectId, region)
    TGS->>GES: topologicalSort(graph)
    GES-->>TGS: Sorted InfraNode[]
    TGS->>PRS: getPlugin(node.kind) for each node
    TGS->>TGS: Call plugin.toTerraform() per node
    TGS->>TGS: Serialize TerraformBlocks to HCL
    TGS-->>GSS: GeneratedFile[] (main.tf, variables.tf, etc.)
    GSS->>GSS: Update generatedFiles signal

    GSS->>CP: generatedFiles signal updated
    CP->>CP: Render tabbed HCL with syntax highlighting

    GSS->>SS: save(projectData)
    SS->>SS: Write to LocalStorage
```

---

## 3.7 Activity Diagram

```mermaid
flowchart TD
    Start([Start]) --> Open["Open CloudCanvas-TF in Browser"]
    Open --> Load{"Existing Project?"}
    Load -->|Yes| Import["Import / Load from LocalStorage"]
    Load -->|No| New["Start with Empty Canvas"]
    Import --> Design
    New --> Design

    Design["Design Phase"]
    Design --> Drag["Drag Resource from Palette to Canvas"]
    Drag --> Configure["Configure Properties in Inspector"]
    Configure --> Connect{"Connect to Other Resources?"}
    Connect -->|Yes| DrawEdge["Draw Edge & Select Relationship"]
    Connect -->|No| More
    DrawEdge --> More{"Add More Resources?"}
    More -->|Yes| Drag
    More -->|No| Validate

    Validate["Auto-Validation Runs"]
    Validate --> Errors{"Errors Found?"}
    Errors -->|Yes| Fix["Review Diagnostics & Fix"]
    Fix --> Validate
    Errors -->|No| Generate

    Generate["Terraform Code Generated Automatically"]
    Generate --> Review["Review Code in Code Preview Panel"]
    Review --> Satisfy{"Satisfied?"}
    Satisfy -->|No| Design
    Satisfy -->|Yes| Export

    Export["Export as ZIP or JSON"]
    Export --> Done([End])
```

---

## 3.8 Component Diagram

```mermaid
graph TB
    subgraph "UI Layer (Angular Components)"
        App["AppComponent"]
        TopBar["TopBarComponent"]
        Palette["PaletteComponent"]
        Canvas["CanvasComponent"]
        Inspector["InspectorComponent"]
        Diag["DiagnosticsComponent"]
        CodePrev["CodePreviewComponent"]
    end

    subgraph "State & Logic Layer (Services)"
        GSS["GraphStateService"]
        HS["HistoryService"]
        VS["ValidationService"]
        TGS["TerraformGeneratorService"]
        GES["GraphEngineService"]
        PRS["PluginRegistryService"]
        SS["StorageService"]
        ES["ExportService"]
    end

    subgraph "Plugin Layer"
        Plugins["66 ResourcePlugin Implementations"]
    end

    subgraph "Persistence Layer"
        LS["Browser LocalStorage"]
        DL["File Download (Export)"]
    end

    App --> TopBar & Palette & Canvas & Inspector & Diag & CodePrev

    TopBar --> GSS
    TopBar --> ES
    Palette --> PRS
    Canvas --> GSS
    Canvas --> PRS
    Inspector --> GSS
    Inspector --> PRS
    Diag --> GSS
    CodePrev --> GSS

    GSS --> HS
    GSS --> VS
    GSS --> TGS
    GSS --> SS

    TGS --> GES
    TGS --> PRS
    VS --> PRS
    ES --> GSS

    PRS --> Plugins
    SS --> LS
    ES --> DL
```

---

## 3.9 Deployment Diagram

```mermaid
graph LR
    subgraph "Development"
        Dev["Developer Machine\n(Node.js + Angular CLI)"]
    end

    subgraph "Build Pipeline"
        Build["ng build --configuration production\n(AOT Compilation, Tree Shaking,\nBundle Optimization)"]
    end

    subgraph "Build Output"
        Dist["dist/cloudcanvas-tf/\n├── index.html\n├── main.*.js\n├── polyfills.*.js\n├── styles.*.css\n└── assets/"]
    end

    subgraph "Hosting"
        CDN["Static Web Server / CDN\n(Firebase Hosting / Netlify /\nGCS Bucket / GitHub Pages)"]
    end

    subgraph "Client"
        Browser["User's Browser\n(Chrome / Firefox / Edge)\n─────────\nAngular Runtime\nAll logic runs client-side\nLocalStorage for persistence\nNo backend API required"]
    end

    Dev -->|"ng build"| Build
    Build -->|"produces"| Dist
    Dist -->|"deploy"| CDN
    CDN -->|"serves static files"| Browser
```

CloudCanvas-TF is a fully client-side application. There is no backend server, API, or database. All computation — graph management, validation, Terraform generation — runs entirely within the user's browser. Project data is persisted in the browser's LocalStorage and can be exported as files.

---

## 3.10 Module Specification

### 3.10.1 Canvas Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Renders the infrastructure graph as an interactive SVG canvas with full visual editing capabilities. |
| **Input** | `InfraGraph` (via `GraphStateService.graph` signal), user mouse/keyboard events, drag-drop events from Palette. |
| **Output** | Visual rendering of nodes and edges; emits node selection, position updates, edge creation events to `GraphStateService`. |
| **Key Functions** | SVG pan (mouse drag on background), zoom (scroll wheel with scale transform), node rendering (icon + name + status badge), edge rendering (SVG paths with arrowheads), drag-to-move nodes, drag-to-connect (edge drawing mode), click-to-select, Shift+click multi-select, rubber-band selection, keyboard Delete for removal. |

### 3.10.2 Palette Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Provides a searchable, categorized catalog of all 66 available GCP resource types for drag-and-drop placement. |
| **Input** | Full plugin registry from `PluginRegistryService`; user search query and category filter. |
| **Output** | Drag events carrying the `ResourceKind` for canvas drop handling. |
| **Key Functions** | `getPluginsByCategory()` for grouped display, real-time search filtering by `displayName` and `description`, drag initiation with `ResourceKind` payload, category collapse/expand, resource count badges per category. |

### 3.10.3 Inspector Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Dynamically renders a property editing form based on the selected node's plugin JSON schema. |
| **Input** | Selected `InfraNode` (via `GraphStateService.selectedNodeId`), plugin schema from `PluginRegistryService`. |
| **Output** | Property update events to `GraphStateService.updateNodeProperties()`. |
| **Key Functions** | Dynamic form generation from `JsonSchema` (text inputs, number inputs, toggles, dropdowns), property grouping, field validation with inline error display, node name editing, tag editing, real-time property updates. |

### 3.10.4 Code Preview Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Displays the generated Terraform HCL files in a tabbed, syntax-highlighted read-only viewer. |
| **Input** | `GeneratedFile[]` from `GraphStateService.generatedFiles` signal. |
| **Output** | Visual display only; copy-to-clipboard functionality. |
| **Key Functions** | Tabbed file viewer (one tab per `.tf` file), HCL syntax highlighting, line numbers, copy-to-clipboard button, auto-refresh on graph changes. |

### 3.10.5 Diagnostics Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Displays validation errors, warnings, and informational messages with click-to-navigate functionality. |
| **Input** | `Diagnostic[]` from `GraphStateService.diagnostics` signal. |
| **Output** | Node selection events (clicking a diagnostic selects the offending node on the canvas). |
| **Key Functions** | Severity-grouped display (errors first, then warnings, then info), severity icons and color coding, click-to-select node, field-level detail, remediation text display, diagnostic count badges. |

### 3.10.6 Graph State Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Centralized reactive state management for the entire application using Angular signals. |
| **Input** | Commands from all UI components (add/remove/update nodes and edges, selection, undo/redo). |
| **Output** | Reactive signals consumed by all components: `graph`, `selectedNodeId`, `diagnostics`, `generatedFiles`, `projectName`, `isDirty`. |
| **Key Functions** | `addNode()`, `removeNode()`, `updateNodeProperties()`, `addEdge()`, `removeEdge()`, `selectNode()`, `undo()`, `redo()`, `copySelected()`, `paste()`, `loadGraph()`, `clearGraph()`. Automatically triggers validation and Terraform generation on every graph mutation. Delegates to `HistoryService` for undo/redo and `StorageService` for persistence. |

### 3.10.7 Plugin System

| Aspect | Details |
|--------|---------|
| **Purpose** | Provides a uniform interface for 66 GCP resource types across 13 categories, enabling extensibility without core changes. |
| **Input** | `InfraNode` and `InfraGraph` context for each plugin operation. |
| **Output** | Default property values, validation diagnostics, Terraform blocks, and edge suggestions. |
| **Key Functions** | `defaults()` — returns sensible default properties for new nodes; `validate(node, graph)` — checks node configuration and returns `Diagnostic[]`; `toTerraform(node, graph)` — generates `TerraformBlock[]` for HCL output; `suggestEdges(node, graph)` — proposes edges based on resource compatibility. |

### 3.10.8 Terraform Engine

| Aspect | Details |
|--------|---------|
| **Purpose** | Transforms the visual graph into valid, dependency-ordered Terraform HCL files. |
| **Input** | `InfraGraph`, GCP project ID, default region. |
| **Output** | `GeneratedFile[]` containing `main.tf`, `variables.tf`, `providers.tf`, and optionally per-module files. |
| **Key Functions** | Topological sort via `GraphEngineService` (Kahn's algorithm) to ensure correct dependency ordering, per-node `toTerraform()` invocation, HCL block serialization with proper indentation, Terraform reference generation from edge relationships (e.g., `google_compute_network.vpc.id`), provider block generation, variable extraction. |

### 3.10.9 Validation Engine

| Aspect | Details |
|--------|---------|
| **Purpose** | Ensures design correctness by running per-node plugin validation and cross-cutting graph checks. |
| **Input** | `InfraGraph` (full graph context for cross-resource validation). |
| **Output** | `Diagnostic[]` — aggregated list of all findings. |
| **Key Functions** | Per-node validation: invokes `plugin.validate(node, graph)` for each node to check required fields, value constraints, and resource-specific rules. Cross-cutting checks: cycle detection via `GraphEngineService.detectCycle()`, orphan node detection, duplicate name detection, missing required edges (e.g., subnet without VPC). |

### 3.10.10 Storage Module

| Aspect | Details |
|--------|---------|
| **Purpose** | Handles project persistence via LocalStorage and file-based import/export. |
| **Input** | `ProjectData` for save; file input for import. |
| **Output** | Loaded `ProjectData` for import; JSON `Blob` or ZIP `Blob` for export. |
| **Key Functions** | `StorageService.save()` — serializes `ProjectData` to LocalStorage; `StorageService.load()` — deserializes from LocalStorage; `ExportService.exportJSON()` — downloads project as `.json`; `ExportService.exportZIP()` — bundles generated `.tf` files into a downloadable ZIP archive. |

---

## 3.11 User Interface Diagram

### Overall Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│  🧊 CloudCanvas-TF  │  📁 Project Name  │  🔍 Search  │ ↩ ↪ │ Export ▼ │
├──────────┬───────────────────────────────────────┬───────────────────────┤
│          │                                       │                       │
│ PALETTE  │            SVG CANVAS                 │     INSPECTOR         │
│ ~~~~~~~~ │                                       │     ~~~~~~~~~         │
│          │    ┌─────┐        ┌─────┐             │  Node: web-server-1   │
│ ▸Compute │    │ VPC │───────▶│ Sub │             │  Kind: compute-inst.  │
│  • VM    │    └─────┘        └──┬──┘             │                       │
│  • GKE   │                     │                 │  ┌─────────────────┐  │
│ ▸Network │               ┌─────┴─────┐          │  │ Machine Type    │  │
│  • VPC   │               │  VM Inst  │          │  │ [e2-medium   ▼] │  │
│  • Sub.. │               └───────────┘          │  │ Zone            │  │
│ ▸Storage │                                       │  │ [us-central1-a] │  │
│  • GCS   │         ← Pan  Zoom →                │  │ Boot Disk       │  │
│          │                                       │  │ [debian-12]     │  │
│ [Search] │                                       │  └─────────────────┘  │
│          │                                       │                       │
├──────────┴──────────────────┬────────────────────┴───────────────────────┤
│ DIAGNOSTICS                 │  CODE PREVIEW                              │
│ ~~~~~~~~~~~~                │  ~~~~~~~~~~~~                              │
│ ⛔ web-server-1:            │  [main.tf] [variables.tf] [providers.tf]   │
│   Missing boot disk image   │                                            │
│ ⚠ allow-http:              │  resource "google_compute_instance" "web_  │
│   Wide source range 0.0.0.0 │    server_1" {                             │
│ ℹ 3 resources, 2 edges     │    name         = "web-server-1"           │
│                             │    machine_type = "e2-medium"              │
│                             │    zone         = "us-central1-a"          │
└─────────────────────────────┴────────────────────────────────────────────┘
```

### Panel Descriptions

**TopBar** — Spans the full width at the top. Contains the application logo and title ("CloudCanvas-TF"), an editable project name field, a global search input that filters both Palette resources and placed canvas nodes, Undo/Redo buttons with disabled state based on history availability, and an Export dropdown menu (Export JSON, Export ZIP, Import Project, Clear Project).

**Palette (Left Panel, ~200px)** — A vertically scrollable resource catalog organized by 13 categories. Each category is collapsible with a count badge. Resources show their icon and display name. A search box at the top filters across all categories. Resources are draggable — the user initiates a drag from the Palette and drops onto the Canvas to place a new node.

**Canvas (Center Panel)** — The main workspace, an SVG element that fills the remaining horizontal space. Renders `InfraNode` objects as rounded rectangles with a resource icon, name label, and status indicator (green check for valid, red dot for errors). Edges are rendered as SVG paths with directional arrowheads and relationship labels. Supports mouse-drag panning, scroll-wheel zooming, click selection, Shift+click multi-selection, rubber-band area selection, drag-to-move placed nodes, and drag-from-port to create new edges. Drop targets are highlighted when dragging from the Palette.

**Inspector (Right Panel, ~280px)** — A context-sensitive property editor. When no node is selected, displays a placeholder message. When a node is selected, shows the node's name (editable), kind, and a dynamically generated form based on the plugin's `JsonSchema`. Form fields are grouped by the schema's `group` property. Supports text fields, number fields, boolean toggles, and dropdown selects. Invalid fields show inline red error text from the validation diagnostics.

**Diagnostics (Bottom-Left Panel)** — Displays the aggregated `Diagnostic[]` from the validation engine. Entries are grouped by severity: errors (red ⛔), warnings (yellow ⚠), and info (blue ℹ). Each entry shows the node name, field (if applicable), and message. Clicking an entry selects the corresponding node on the canvas and scrolls it into view. A summary count is shown in the panel header.

**Code Preview (Bottom-Right Panel)** — Displays the generated Terraform HCL files in a tabbed interface. Each `GeneratedFile` gets its own tab (e.g., `main.tf`, `variables.tf`, `providers.tf`). Content is displayed with HCL syntax highlighting (keywords, strings, numbers, references in distinct colors) and line numbers. A copy-to-clipboard button is provided per tab. Content auto-updates reactively whenever the graph signal changes.

---

## 3.12 Table Specification

### ProjectData Structure

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `schemaVersion` | `number` | Data format version for migration support | Required, integer ≥ 1 |
| `graph` | `InfraGraph` | The complete infrastructure graph | Required |
| `metadata` | `ProjectMetadata` | Project-level settings | Required |

### ProjectMetadata Structure

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `projectName` | `string` | User-defined project name | Required, non-empty |
| `projectId` | `string` | GCP project ID for Terraform provider config | Optional, valid GCP project ID format |
| `region` | `string` | Default GCP region | Optional, e.g., `us-central1` |
| `lastModified` | `string` | ISO 8601 timestamp of last modification | Auto-set on save |

### InfraNode Structure

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `id` | `string` | Unique identifier | Required, UUID format |
| `kind` | `ResourceKind` | Resource type (maps to plugin) | Required, must match a registered plugin |
| `name` | `string` | User-facing resource name (used in Terraform `name` attribute) | Required, non-empty, unique within graph |
| `properties` | `Record<string, unknown>` | Resource-specific configuration values | Required (may be empty object), validated by plugin schema |
| `tags` | `string[]` | User-defined tags for organization | Optional, defaults to `[]` |
| `version` | `number` | Change counter for optimistic concurrency | Required, integer ≥ 0, auto-incremented |
| `position` | `{ x: number, y: number }` | Canvas coordinates | Required, `x ≥ 0`, `y ≥ 0` |

### InfraEdge Structure

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `id` | `string` | Unique identifier | Required, UUID format |
| `from` | `string` | Source node ID | Required, must reference existing node |
| `to` | `string` | Target node ID | Required, must reference existing node, `to ≠ from` |
| `relationship` | `EdgeRelationship` | Semantic relationship type | Required, one of: `depends_on`, `network_attachment`, `contains`, `uses_template`, `scales`, `health_check`, `target`, `backend`, `url_map`, `ssl_certificate`, `default_service`, `bucket`, `router_attachment`, `gateway_attachment`, `zone_attachment`, `subscription`, `notification` |

### JsonSchemaProperty Structure

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `type` | `string` | Property data type | Required, one of: `string`, `number`, `boolean`, `select` |
| `label` | `string` | Display label in Inspector form | Required |
| `required` | `boolean` | Whether the field must have a value | Defaults to `false` |
| `default` | `unknown` | Default value for new nodes | Type must match `type` field |
| `options` | `string[]` | Allowed values for `select` type | Required when `type` is `select` |
| `placeholder` | `string` | Placeholder text for input fields | Optional |
| `group` | `string` | Logical grouping name in Inspector | Optional, used for form section headers |

---

## 3.13 Test Procedure and Implementation

### Testing Strategy

CloudCanvas-TF employs a multi-layered testing approach:

1. **Unit Tests (Vitest)** — Test individual plugin functions (`defaults()`, `validate()`, `toTerraform()`) in isolation. Each of the 66 plugins has dedicated test suites ensuring correct default values, validation rule enforcement, and accurate Terraform output.

2. **Integration Tests (Vitest)** — Test service interactions, particularly `GraphEngineService` (cycle detection, topological sort with complex graphs), `TerraformGeneratorService` (end-to-end generation from graph to HCL), and `ValidationService` (cross-cutting checks across multi-node graphs).

3. **Component Tests (Angular Testing Library)** — Test Angular components with mocked services to verify rendering, user interaction handling, and signal reactivity.

4. **Manual Testing** — Canvas interactions (drag-and-drop, pan/zoom, edge drawing) require manual verification due to SVG coordinate math and browser-specific event handling.

### Test Cases

| Test ID | Description | Input | Expected Output | Status |
|---------|-------------|-------|-----------------|--------|
| TC-01 | Add node to empty graph | Drag `compute-instance` to canvas at (200, 150) | Graph contains 1 node with kind `compute-instance`, default properties populated, position (200, 150) | ✅ Pass |
| TC-02 | Delete node removes connected edges | Graph with 3 nodes and 2 edges; delete middle node | Middle node and both edges removed; remaining node intact | ✅ Pass |
| TC-03 | Plugin defaults are applied | Create new `vpc-network` node | `autoCreateSubnetworks` defaults to `false`, `routingMode` defaults to `REGIONAL` | ✅ Pass |
| TC-04 | Required field validation | `compute-instance` node with empty `machineType` | Diagnostic with severity `error`, field `machineType`, message indicating required | ✅ Pass |
| TC-05 | Cycle detection | Graph: A→B→C→A | `GraphEngineService.detectCycle()` returns `true`; error diagnostic produced | ✅ Pass |
| TC-06 | Topological sort ordering | Graph: VPC←Subnet←VM (3 nodes, 2 edges) | Sorted order: VPC, Subnet, VM | ✅ Pass |
| TC-07 | Terraform generation for compute instance | Single `compute-instance` node with name `web-1`, machine type `e2-small`, zone `us-central1-a` | `main.tf` contains `resource "google_compute_instance" "web_1"` with correct attributes | ✅ Pass |
| TC-08 | Terraform reference generation from edges | Subnet node with `network_attachment` edge to VPC node | Subnet's `network` attribute contains `google_compute_network.<vpc_name>.id` | ✅ Pass |
| TC-09 | Undo restores previous state | Add node, then call `undo()` | Graph reverts to empty state | ✅ Pass |
| TC-10 | Redo re-applies undone change | Add node, undo, then redo | Graph contains the node again | ✅ Pass |
| TC-11 | Export JSON produces valid ProjectData | Graph with 2 nodes and 1 edge | Downloaded JSON parses to valid `ProjectData` with correct `schemaVersion`, graph, and metadata | ✅ Pass |
| TC-12 | Import loads saved project | Valid `ProjectData` JSON file | Graph signal updated with imported nodes and edges; canvas renders them | ✅ Pass |
| TC-13 | Copy/paste duplicates node with offset | Select node at (100, 100), copy, paste | New node created with same kind and properties, position offset to (120, 120), unique ID | ✅ Pass |
| TC-14 | Duplicate name detection | Two `compute-instance` nodes both named `server-1` | Warning diagnostic: duplicate resource name detected | ✅ Pass |
| TC-15 | ZIP export contains all .tf files | Graph generating `main.tf`, `variables.tf`, `providers.tf` | ZIP archive contains all 3 files with correct content | ✅ Pass |
