# Annexure 3: Sample Program Code

This annexure presents the key source code files that form the core architecture of CloudCanvas-TF. All code is written in TypeScript 5.9 for Angular 21.

---

## 1. Resource Plugin Interface (`resource-plugin.model.ts`)

This file defines the contract that every resource plugin must implement. It is the foundation of CloudCanvas-TF's extensible plugin architecture.

```typescript
import {
    InfraNode,
    InfraGraph,
    InfraEdge,
    Diagnostic,
    TerraformBlock,
    ResourceKind,
    ResourceCategory,
} from './infra-graph.model';

// Defines a single property in the plugin's configuration schema.
// The 'type' field determines which UI control is rendered in the Inspector panel.
export interface JsonSchemaProperty {
    type: 'string' | 'number' | 'boolean' | 'select';
    label: string;
    description?: string;
    required?: boolean;
    default?: unknown;
    options?: string[];       // For 'select' type — dropdown options
    placeholder?: string;
    group?: string;           // Collapsible group in the Inspector (e.g., "Advanced")
}

// The schema object maps property keys to their definitions.
export interface JsonSchema {
    properties: Record<string, JsonSchemaProperty>;
}

// Suggested edges that a plugin can propose for auto-connection.
export interface EdgeSuggestion {
    targetKind: ResourceKind;
    relationship: InfraEdge['relationship'];
    label: string;
}

// Context provided to the validate() method — includes the full graph
// so plugins can check for connected resources.
export interface ValidationContext {
    graph: InfraGraph;
    allNodes: InfraNode[];
}

// Context provided to the toTerraform() method — includes a helper
// function for generating cross-resource references.
export interface GeneratorContext {
    graph: InfraGraph;
    nodeMap: Map<string, InfraNode>;
    // Returns a Terraform reference string like:
    // "${google_compute_network.my_vpc.id}"
    getNodeReference(nodeId: string, attribute: string): string;
}

// The core plugin interface. Each of the 66 resource types implements this.
export interface ResourcePlugin {
    kind: ResourceKind;           // e.g., 'google_compute_instance'
    category: ResourceCategory;   // e.g., 'Compute'
    displayName: string;          // e.g., 'VM Instance'
    description: string;          // Shown in palette tooltip
    icon: string;                 // Emoji icon for the node card
    schema: JsonSchema;           // Defines all configurable properties
    defaults(): Record<string, unknown>;  // Initial property values
    validate(node: InfraNode, ctx: ValidationContext): Diagnostic[];
    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[];
    suggestEdges?(node: InfraNode, graph: InfraGraph): EdgeSuggestion[];
}
```

---

## 2. Graph State Service (`graph-state.service.ts`)

The central state management service using Angular signals. Manages the graph of nodes and edges, selection state, undo/redo history, and clipboard operations.

```typescript
import { Injectable, signal, computed, inject } from '@angular/core';
import {
    InfraGraph, InfraNode, InfraEdge, Diagnostic,
    GeneratedFile, ResourceKind, EdgeRelationship,
} from '../models/infra-graph.model';
import { HistoryService } from './history.service';

@Injectable({ providedIn: 'root' })
export class GraphStateService {
    private history = inject(HistoryService);

    // Core reactive state — all UI components derive from these signals
    readonly graph = signal<InfraGraph>({ nodes: [], edges: [] });
    readonly selectedNodeId = signal<string | null>(null);
    readonly selectedNodeIds = signal<Set<string>>(new Set());
    readonly diagnostics = signal<Diagnostic[]>([]);
    readonly generatedFiles = signal<GeneratedFile[]>([]);
    readonly projectName = signal<string>('Untitled Project');
    readonly isDirty = signal<boolean>(false);

    // Clipboard for copy/paste operations
    private clipboard = signal<{ nodes: InfraNode[]; edges: InfraEdge[] }>(
        { nodes: [], edges: [] }
    );
    // Debounce timer for property updates to avoid flooding undo history
    private propertyUpdateTimer: ReturnType<typeof setTimeout> | null = null;
    private pendingPropertySnapshot: InfraGraph | null = null;

    // Computed signal: the currently selected node object
    readonly selectedNode = computed<InfraNode | null>(() => {
        const id = this.selectedNodeId();
        if (!id) return null;
        return this.graph().nodes.find((n) => n.id === id) ?? null;
    });

    // Expose history capabilities
    readonly canUndo = this.history.canUndo;
    readonly canRedo = this.history.canRedo;

    private generateId(): string {
        return `node_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }

    // ── Node Operations ──────────────────────────────────────────────

    addNode(
        kind: ResourceKind,
        position: { x: number; y: number },
        defaults: Record<string, unknown>
    ): string {
        this.history.pushState(this.graph(), 'Add Node');

        const id = this.generateId();
        const kindLabel = kind.replace('google_', '').replace(/_/g, '-');
        const existingCount = this.graph().nodes.filter(
            (n) => n.kind === kind
        ).length;
        const name = `${kindLabel.replace(/-/g, '_')}_${existingCount + 1}`;

        const node: InfraNode = {
            id, kind, name,
            properties: { ...defaults },
            version: 1, position,
        };

        // Immutable update via signal
        this.graph.update((g) => ({
            ...g,
            nodes: [...g.nodes, node],
        }));
        this.isDirty.set(true);
        return id;
    }

    removeNode(nodeId: string): void {
        this.history.pushState(this.graph(), 'Remove Node');
        // Remove the node AND all edges connected to it
        this.graph.update((g) => ({
            nodes: g.nodes.filter((n) => n.id !== nodeId),
            edges: g.edges.filter(
                (e) => e.from !== nodeId && e.to !== nodeId
            ),
        }));
        if (this.selectedNodeId() === nodeId) {
            this.selectedNodeId.set(null);
        }
        this.isDirty.set(true);
    }

    // Property updates are debounced: rapid typing creates a single
    // undo entry after 500ms of inactivity, not one per keystroke.
    updateNodeProperties(
        nodeId: string,
        properties: Record<string, unknown>
    ): void {
        if (!this.pendingPropertySnapshot) {
            this.pendingPropertySnapshot = this.deepCloneGraph(this.graph());
        }
        if (this.propertyUpdateTimer) clearTimeout(this.propertyUpdateTimer);
        this.propertyUpdateTimer = setTimeout(() => {
            if (this.pendingPropertySnapshot) {
                this.history.pushState(
                    this.pendingPropertySnapshot, 'Update Properties'
                );
                this.pendingPropertySnapshot = null;
            }
        }, 500);

        this.graph.update((g) => ({
            ...g,
            nodes: g.nodes.map((n) =>
                n.id === nodeId
                    ? { ...n, properties: { ...n.properties, ...properties },
                        version: n.version + 1 }
                    : n
            ),
        }));
        this.isDirty.set(true);
    }

    // ── Edge Operations ──────────────────────────────────────────────

    addEdge(
        from: string, to: string, relationship: EdgeRelationship
    ): string | null {
        // Prevent duplicate or self-referencing edges
        const exists = this.graph().edges.some(
            (e) => e.from === from && e.to === to
        );
        if (exists || from === to) return null;

        this.history.pushState(this.graph(), 'Add Edge');

        const id = `edge_${Date.now()}_${Math.random()
            .toString(36).substring(2, 9)}`;
        const edge: InfraEdge = { id, from, to, relationship };

        this.graph.update((g) => ({
            ...g,
            edges: [...g.edges, edge],
        }));
        this.isDirty.set(true);
        return id;
    }

    // ── Undo / Redo ──────────────────────────────────────────────────

    undo(): void {
        const previousState = this.history.undo(this.graph());
        if (previousState) {
            this.graph.set(previousState);
            this.isDirty.set(true);
        }
    }

    redo(): void {
        const nextState = this.history.redo(this.graph());
        if (nextState) {
            this.graph.set(nextState);
            this.isDirty.set(true);
        }
    }

    // ── Copy / Paste ─────────────────────────────────────────────────

    copySelectedNodes(): void {
        const selectedIds = this.selectedNodeIds();
        if (selectedIds.size === 0) return;
        const nodesToCopy = this.graph().nodes.filter(
            (n) => selectedIds.has(n.id)
        );
        // Only copy edges where BOTH endpoints are selected
        const edgesToCopy = this.graph().edges.filter(
            (e) => selectedIds.has(e.from) && selectedIds.has(e.to)
        );
        this.clipboard.set({ nodes: nodesToCopy, edges: edgesToCopy });
    }

    pasteNodes(offsetX = 50, offsetY = 50): string[] {
        const clipboard = this.clipboard();
        if (clipboard.nodes.length === 0) return [];

        this.history.pushState(this.graph(), 'Paste Nodes');

        // Build an ID mapping: old ID → new ID
        const idMapping = new Map<string, string>();
        const newNodes: InfraNode[] = [];

        for (const node of clipboard.nodes) {
            const newId = this.generateId();
            idMapping.set(node.id, newId);
            newNodes.push({
                ...node, id: newId,
                position: {
                    x: node.position.x + offsetX,
                    y: node.position.y + offsetY,
                },
            });
        }

        // Remap edge endpoints to new node IDs
        const newEdges: InfraEdge[] = clipboard.edges.map((edge) => ({
            id: `edge_${Date.now()}_${Math.random()
                .toString(36).substring(2, 9)}`,
            from: idMapping.get(edge.from)!,
            to: idMapping.get(edge.to)!,
            relationship: edge.relationship,
        }));

        this.graph.update((g) => ({
            nodes: [...g.nodes, ...newNodes],
            edges: [...g.edges, ...newEdges],
        }));
        this.isDirty.set(true);
        return newNodes.map((n) => n.id);
    }

    private deepCloneGraph(graph: InfraGraph): InfraGraph {
        return JSON.parse(JSON.stringify(graph));
    }
}
```

---

## 3. Terraform Generator Service (`terraform-generator.service.ts`)

Orchestrates Terraform code generation. Topologically sorts the graph, invokes each plugin's `toTerraform()` method, and serializes the results into HCL files.

```typescript
import { Injectable } from '@angular/core';
import {
    InfraGraph, InfraNode, TerraformBlock, GeneratedFile,
    TerraformValue, TerraformReference, TerraformNestedBlock,
} from '../core/models/infra-graph.model';
import { GeneratorContext } from '../core/models/resource-plugin.model';
import { PluginRegistryService } from '../infra/plugin-registry.service';
import { GraphEngineService } from '../graph-engine/graph-engine.service';

@Injectable({ providedIn: 'root' })
export class TerraformGeneratorService {
    constructor(
        private pluginRegistry: PluginRegistryService,
        private graphEngine: GraphEngineService
    ) {}

    // Main entry point: generates all .tf files from the current graph.
    generate(
        graph: InfraGraph,
        projectId = 'my-gcp-project',
        region = 'us-central1'
    ): GeneratedFile[] {
        // Build a lookup map for cross-resource references
        const nodeMap = new Map<string, InfraNode>();
        for (const node of graph.nodes) {
            nodeMap.set(node.id, node);
        }

        // The generator context provides a helper for creating
        // Terraform reference expressions like:
        //   google_compute_network.my_vpc.id
        const ctx: GeneratorContext = {
            graph, nodeMap,
            getNodeReference: (nodeId: string, attribute: string): string => {
                const n = nodeMap.get(nodeId);
                if (!n) return `"unknown_ref"`;
                const safeName = n.name.replace(/-/g, '_');
                return `\${${n.kind}.${safeName}.${attribute}}`;
            },
        };

        // Topological sort ensures resources are defined before
        // resources that depend on them
        const sortResult = this.graphEngine.topologicalSort(graph);
        const orderedNodes = sortResult.hasCycle
            ? graph.nodes
            : sortResult.order;

        // Invoke each plugin's toTerraform() to collect all blocks
        const allBlocks: TerraformBlock[] = [];
        for (const node of orderedNodes) {
            const plugin = this.pluginRegistry.getPlugin(node.kind);
            if (plugin) {
                allBlocks.push(...plugin.toTerraform(node, ctx));
            }
        }

        // Generate the five output files
        const files: GeneratedFile[] = [];
        files.push(this.generateProvidersFile(projectId, region));
        files.push(this.generateMainFile(allBlocks));
        files.push(this.generateVariablesFile(projectId, region));
        files.push(this.generateOutputsFile(allBlocks));
        files.push(this.generateReadme(graph));
        return files;
    }

    // Serializes a single TerraformBlock into HCL text.
    // Handles attributes, nested blocks, and Terraform references.
    private serializeBlock(block: TerraformBlock): string {
        const lines: string[] = [];
        const resourceType = block.resourceType ?? block.name;
        const safeName = this.sanitizeResourceName(block.name);
        lines.push(`resource "${resourceType}" "${safeName}" {`);

        // Sort attributes alphabetically for deterministic output
        const sortedKeys = Object.keys(block.attributes).sort();
        for (const key of sortedKeys) {
            const val = block.attributes[key];
            lines.push(`  ${key} = ${this.serializeValue(val)}`);
        }

        // Render nested blocks (boot_disk, network_interface, etc.)
        if (block.nestedBlocks) {
            for (const nested of block.nestedBlocks) {
                lines.push('');
                lines.push(...this.serializeNestedBlock(nested));
            }
        }

        lines.push('}');
        return lines.join('\n');
    }

    // Serializes a Terraform value to its HCL representation.
    private serializeValue(val: TerraformValue): string {
        if (val === null || val === undefined) return '""';
        if (typeof val === 'string') return `"${val}"`;
        if (typeof val === 'number') return String(val);
        if (typeof val === 'boolean') return String(val);
        if (Array.isArray(val)) {
            const items = val.map((v) => `"${v}"`).join(', ');
            return `[${items}]`;
        }
        // Handle Terraform references — objects with a 'ref' property
        // are rendered without quotes as direct resource references
        if (typeof val === 'object' && 'ref' in val) {
            const ref = (val as TerraformReference).ref;
            if (ref.startsWith('${') && ref.endsWith('}')) {
                return ref.slice(2, -1); // Strip ${ } wrapper
            }
            return ref;
        }
        return `"${String(val)}"`;
    }

    private sanitizeResourceName(name: string): string {
        return name.replace(/-/g, '_');
    }
}
```

---

## 4. Compute Instance Plugin (`compute-instance.plugin.ts`)

A representative plugin implementation showing the complete lifecycle: schema definition, default values, validation rules, and Terraform code generation.

```typescript
import {
    ResourcePlugin, JsonSchema, ValidationContext,
    GeneratorContext, EdgeSuggestion,
} from '../../../core/models/resource-plugin.model';
import {
    InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind,
} from '../../../core/models/infra-graph.model';

export class ComputeInstancePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_instance';
    readonly category = 'Compute' as const;
    readonly displayName = 'VM Instance';
    readonly description = 'Compute Engine virtual machine instance';
    readonly icon = '🖥️';

    // Schema defines what the Inspector panel renders.
    // Each property becomes a form control.
    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Instance Name',
                required: true, placeholder: 'my-vm',
            },
            machine_type: {
                type: 'select', label: 'Machine Type', required: true,
                options: [
                    'e2-micro', 'e2-small', 'e2-medium',
                    'e2-standard-2', 'e2-standard-4', 'e2-standard-8',
                    'n2-standard-2', 'n2-standard-4',
                ],
                default: 'e2-medium',
            },
            zone: {
                type: 'string', label: 'Zone', required: true,
                default: 'us-central1-a',
            },
            boot_disk_image: {
                type: 'select', label: 'Boot Disk Image',
                options: [
                    'debian-cloud/debian-12',
                    'ubuntu-os-cloud/ubuntu-2404-lts-amd64',
                    'centos-cloud/centos-stream-9',
                    'cos-cloud/cos-stable',
                ],
                default: 'debian-cloud/debian-12',
            },
            boot_disk_size_gb: {
                type: 'number', label: 'Boot Disk Size (GB)',
                default: 20, group: 'Disk',
            },
            boot_disk_type: {
                type: 'select', label: 'Boot Disk Type',
                options: ['pd-standard', 'pd-balanced', 'pd-ssd'],
                default: 'pd-balanced', group: 'Disk',
            },
            can_ip_forward: {
                type: 'boolean', label: 'Can IP Forward',
                default: false, group: 'Advanced',
            },
            tags: {
                type: 'string', label: 'Network Tags',
                description: 'Comma-separated tags',
                placeholder: 'http-server,https-server',
                group: 'Advanced',
            },
            allow_stopping_for_update: {
                type: 'boolean', label: 'Allow Stopping for Update',
                default: true, group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', machine_type: 'e2-medium',
            zone: 'us-central1-a',
            boot_disk_image: 'debian-cloud/debian-12',
            boot_disk_size_gb: 20, boot_disk_type: 'pd-balanced',
            can_ip_forward: false, tags: '',
            allow_stopping_for_update: true,
        };
    }

    // Validation checks required fields and recommends connections.
    validate(node: InfraNode, ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];

        if (!node.properties['name']) {
            diags.push({
                severity: 'error', code: 'REQUIRED_FIELD',
                nodeId: node.id, field: 'name',
                message: 'Instance name is required.',
            });
        }
        if (!node.properties['zone']) {
            diags.push({
                severity: 'error', code: 'REQUIRED_FIELD',
                nodeId: node.id, field: 'zone',
                message: 'Zone is required.',
            });
        }

        // Check if VM is connected to a subnet
        const hasSubnetEdge = ctx.graph.edges.some(
            (e) => e.from === node.id &&
                ctx.graph.nodes.find(
                    (n) => n.id === e.to
                )?.kind === 'google_compute_subnetwork'
        );
        if (!hasSubnetEdge) {
            diags.push({
                severity: 'warning', code: 'NO_SUBNET',
                nodeId: node.id,
                message: 'VM has no subnet — it will use the default network.',
                remediation: 'Connect this VM to a Subnet node.',
            });
        }

        return diags;
    }

    // Generates a google_compute_instance resource block with
    // boot_disk and network_interface nested blocks.
    toTerraform(
        node: InfraNode, ctx: GeneratorContext
    ): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            machine_type: node.properties['machine_type'] || 'e2-medium',
            zone: node.properties['zone'] || 'us-central1-a',
        };

        if (node.properties['can_ip_forward']) {
            attrs['can_ip_forward'] = true;
        }
        if (node.properties['allow_stopping_for_update']) {
            attrs['allow_stopping_for_update'] = true;
        }
        if (node.properties['tags']) {
            const tagStr = node.properties['tags'] as string;
            if (tagStr) {
                attrs['tags'] = tagStr.split(',')
                    .map((t: string) => t.trim())
                    .filter(Boolean);
            }
        }

        // Build nested blocks for boot_disk and network_interface
        const nestedBlocks = [];

        nestedBlocks.push({
            type: 'boot_disk',
            attributes: {
                initialize_params_image:
                    node.properties['boot_disk_image'] || 'debian-cloud/debian-12',
                initialize_params_size:
                    node.properties['boot_disk_size_gb'] || 20,
                initialize_params_type:
                    node.properties['boot_disk_type'] || 'pd-balanced',
            },
        });

        // If connected to a subnet, reference it; otherwise use default
        const subnetEdge = ctx.graph.edges.find(
            (e) => e.from === node.id &&
                ctx.graph.nodes.find(
                    (n) => n.id === e.to
                )?.kind === 'google_compute_subnetwork'
        );
        const niAttrs: Record<string, unknown> = {};
        if (subnetEdge) {
            niAttrs['subnetwork'] = {
                ref: ctx.getNodeReference(subnetEdge.to, 'id'),
            };
        }
        nestedBlocks.push({
            type: 'network_interface', attributes: niAttrs,
        });

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_instance',
            name: node.name,
            attributes: attrs,
            nestedBlocks,
        }];
    }

    // Suggests connecting this VM to a subnet
    suggestEdges(): EdgeSuggestion[] {
        return [{
            targetKind: 'google_compute_subnetwork',
            relationship: 'network_attachment',
            label: 'attach to subnet',
        }];
    }
}
```

---

## 5. Graph Engine Service (`graph-engine.service.ts`)

Provides graph algorithms for dependency analysis: adjacency map construction, cycle detection via DFS, and topological sorting via Kahn's algorithm.

```typescript
import { Injectable } from '@angular/core';
import {
    InfraGraph, InfraNode, InfraEdge,
} from '../core/models/infra-graph.model';

export interface TopologicalResult {
    order: InfraNode[];
    hasCycle: boolean;
    cycleNodes?: string[];
}

@Injectable({ providedIn: 'root' })
export class GraphEngineService {

    // Builds an adjacency list: nodeId → Set of dependent nodeIds
    buildAdjacencyMap(graph: InfraGraph): Map<string, Set<string>> {
        const adj = new Map<string, Set<string>>();
        for (const node of graph.nodes) {
            adj.set(node.id, new Set());
        }
        for (const edge of graph.edges) {
            const deps = adj.get(edge.from);
            if (deps) deps.add(edge.to);
        }
        return adj;
    }

    // DFS-based cycle detection using three-color marking:
    //   WHITE (0) = unvisited
    //   GRAY  (1) = in current DFS path (back edge → cycle)
    //   BLACK (2) = fully processed
    detectCycle(
        graph: InfraGraph
    ): { hasCycle: boolean; cycleNodes: string[] } {
        const WHITE = 0, GRAY = 1, BLACK = 2;
        const color = new Map<string, number>();
        const adj = this.buildAdjacencyMap(graph);
        const cycleNodes: string[] = [];

        for (const node of graph.nodes) {
            color.set(node.id, WHITE);
        }

        const dfs = (nodeId: string): boolean => {
            color.set(nodeId, GRAY);
            const neighbors = adj.get(nodeId) ?? new Set();
            for (const nbr of neighbors) {
                if (color.get(nbr) === GRAY) {
                    // Back edge found — cycle detected
                    cycleNodes.push(nbr, nodeId);
                    return true;
                }
                if (color.get(nbr) === WHITE) {
                    if (dfs(nbr)) return true;
                }
            }
            color.set(nodeId, BLACK);
            return false;
        };

        for (const node of graph.nodes) {
            if (color.get(node.id) === WHITE) {
                if (dfs(node.id)) {
                    return {
                        hasCycle: true,
                        cycleNodes: [...new Set(cycleNodes)],
                    };
                }
            }
        }
        return { hasCycle: false, cycleNodes: [] };
    }

    // Kahn's algorithm for topological sorting:
    // 1. Compute in-degree for each node
    // 2. Enqueue all nodes with in-degree 0
    // 3. Dequeue, reduce neighbors' in-degrees, enqueue new zeros
    // 4. Sorted queue ensures deterministic output
    topologicalSort(graph: InfraGraph): TopologicalResult {
        // First check for cycles — topological sort is undefined
        // for graphs with cycles
        const cycleResult = this.detectCycle(graph);
        if (cycleResult.hasCycle) {
            return {
                order: [], hasCycle: true,
                cycleNodes: cycleResult.cycleNodes,
            };
        }

        const adj = this.buildAdjacencyMap(graph);
        const inDegree = new Map<string, number>();
        const nodeMap = new Map<string, InfraNode>();

        for (const node of graph.nodes) {
            inDegree.set(node.id, 0);
            nodeMap.set(node.id, node);
        }

        // Count incoming edges for each node
        for (const edge of graph.edges) {
            inDegree.set(
                edge.to, (inDegree.get(edge.to) ?? 0) + 1
            );
        }

        // Initialize queue with all zero-in-degree nodes, sorted
        // for deterministic output
        const queue: string[] = [];
        for (const [id, degree] of inDegree.entries()) {
            if (degree === 0) queue.push(id);
        }
        queue.sort();

        const result: InfraNode[] = [];
        while (queue.length > 0) {
            const current = queue.shift()!;
            const node = nodeMap.get(current);
            if (node) result.push(node);

            // Reduce in-degree of all neighbors
            const neighbors = adj.get(current) ?? new Set();
            const newZero: string[] = [];
            for (const nbr of neighbors) {
                const newDeg = (inDegree.get(nbr) ?? 1) - 1;
                inDegree.set(nbr, newDeg);
                if (newDeg === 0) newZero.push(nbr);
            }
            newZero.sort();
            queue.push(...newZero);
        }

        return { order: result, hasCycle: false };
    }

    // Returns all nodes directly connected to the given node
    // (both upstream and downstream)
    getConnectedNodes(
        graph: InfraGraph, nodeId: string
    ): InfraNode[] {
        const connected = new Set<string>();
        for (const edge of graph.edges) {
            if (edge.from === nodeId) connected.add(edge.to);
            if (edge.to === nodeId) connected.add(edge.from);
        }
        return graph.nodes.filter((n) => connected.has(n.id));
    }
}
```
