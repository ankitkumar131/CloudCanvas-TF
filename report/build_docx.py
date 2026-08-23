"""
Build a single Word document from the CloudCanvas-TF report chapters.
Draws diagrams as figures using python-docx shapes/tables.
"""

import re
import os
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_ORIENT
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml

REPORT_DIR = os.path.dirname(os.path.abspath(__file__))

# ── Helpers ──────────────────────────────────────────────────────────────

def set_cell_shading(cell, color_hex):
    """Set cell background color."""
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}" w:val="clear"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def add_formatted_table(doc, headers, rows, col_widths=None):
    """Add a styled table."""
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    # Header row
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = h
        for p in cell.paragraphs:
            for run in p.runs:
                run.bold = True
                run.font.size = Pt(9)
                run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_shading(cell, "2D3748")
    # Data rows
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = str(val)
            for p in cell.paragraphs:
                for run in p.runs:
                    run.font.size = Pt(9)
            if ri % 2 == 1:
                set_cell_shading(cell, "F7FAFC")
    if col_widths:
        for i, w in enumerate(col_widths):
            for row in table.rows:
                row.cells[i].width = Inches(w)
    return table

def add_code_block(doc, code, lang="hcl"):
    """Add a formatted code block."""
    p = doc.add_paragraph()
    p.style = doc.styles['No Spacing'] if 'No Spacing' in [s.name for s in doc.styles] else None
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(code)
    run.font.name = 'Consolas'
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x1A, 0x1A, 0x2E)
    # Add border via XML
    pPr = p._p.get_or_add_pPr()
    borders = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        '<w:top w:val="single" w:sz="4" w:space="4" w:color="CBD5E0"/>'
        '<w:left w:val="single" w:sz="4" w:space="8" w:color="CBD5E0"/>'
        '<w:bottom w:val="single" w:sz="4" w:space="4" w:color="CBD5E0"/>'
        '<w:right w:val="single" w:sz="4" w:space="8" w:color="CBD5E0"/>'
        '</w:pBdr>'
    )
    pPr.append(borders)
    # Background shading
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F7FAFC" w:val="clear"/>')
    pPr.append(shd)

def add_figure_caption(doc, caption, fig_num):
    """Add a centered figure caption."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"Figure {fig_num}: {caption}")
    run.bold = True
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

def add_heading(doc, text, level=1):
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
    return h

def draw_box_diagram(doc, title, boxes, connections=None, caption="", fig_num=1):
    """Draw a diagram using a table-based layout with boxes and labels."""
    add_heading(doc, title, level=3)
    
    # Create a table to represent the diagram
    n_cols = min(len(boxes), 4)
    n_rows = (len(boxes) + n_cols - 1) // n_cols
    
    table = doc.add_table(rows=n_rows, cols=n_cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for i, box in enumerate(boxes):
        r, c = divmod(i, n_cols)
        cell = table.rows[r].cells[c]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        # Box name
        run = p.add_run(box.get('name', ''))
        run.bold = True
        run.font.size = Pt(9)
        run.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
        
        # Box details
        if box.get('details'):
            p2 = cell.add_paragraph()
            p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run2 = p2.add_run(box['details'])
            run2.font.size = Pt(7)
            run2.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        color = box.get('color', 'EBF4FF')
        set_cell_shading(cell, color)
    
    if caption:
        add_figure_caption(doc, caption, fig_num)
    
    doc.add_paragraph()
    return table


def draw_erd_diagram(doc, fig_num):
    """Draw Entity Relationship Diagram as a structured table."""
    add_heading(doc, "Entity Relationship Diagram", level=3)
    
    entities = [
        ("PROJECT_DATA", ["schemaVersion: number", "metadata: object"]),
        ("INFRA_GRAPH", ["nodes: InfraNode[]", "edges: InfraEdge[]"]),
        ("INFRA_NODE", ["id: string", "kind: ResourceKind", "name: string", "properties: Record", "tags: string[]", "version: number", "position: {x, y}"]),
        ("INFRA_EDGE", ["id: string", "from: string", "to: string", "relationship: EdgeRelationship"]),
        ("RESOURCE_PLUGIN", ["kind: ResourceKind", "category: string", "displayName: string", "schema: JsonSchema", "defaults()", "validate()", "toTerraform()"]),
        ("TERRAFORM_BLOCK", ["blockType: string", "resourceType: string", "name: string", "attributes: Record", "nestedBlocks: TerraformBlock[]"]),
        ("DIAGNOSTIC", ["severity: error|warning|info", "code: string", "nodeId: string", "field: string", "message: string", "remediation: string"]),
        ("GENERATED_FILE", ["filename: string", "content: string"]),
    ]
    
    # Draw entities as a 2-column table
    table = doc.add_table(rows=len(entities), cols=2)
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for i, (name, attrs) in enumerate(entities):
        cell_name = table.rows[i].cells[0]
        cell_attrs = table.rows[i].cells[1]
        
        p = cell_name.paragraphs[0]
        run = p.add_run(name)
        run.bold = True
        run.font.size = Pt(9)
        run.font.name = 'Consolas'
        set_cell_shading(cell_name, "2D3748")
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        
        for j, attr in enumerate(attrs):
            if j == 0:
                p2 = cell_attrs.paragraphs[0]
            else:
                p2 = cell_attrs.add_paragraph()
            run2 = p2.add_run(attr)
            run2.font.size = Pt(8)
            run2.font.name = 'Consolas'
    
    doc.add_paragraph()
    
    # Relationships table
    relationships = [
        ("PROJECT_DATA", "1", "contains", "1", "INFRA_GRAPH"),
        ("INFRA_GRAPH", "1", "has many", "0..*", "INFRA_NODE"),
        ("INFRA_GRAPH", "1", "has many", "0..*", "INFRA_EDGE"),
        ("INFRA_EDGE", "*", "from", "1", "INFRA_NODE"),
        ("INFRA_EDGE", "*", "to", "1", "INFRA_NODE"),
        ("RESOURCE_PLUGIN", "1", "generates", "0..*", "TERRAFORM_BLOCK"),
        ("RESOURCE_PLUGIN", "1", "produces", "0..*", "DIAGNOSTIC"),
        ("RESOURCE_PLUGIN", "1", "outputs as", "0..*", "GENERATED_FILE"),
        ("TERRAFORM_BLOCK", "1", "nests", "0..*", "TERRAFORM_BLOCK"),
    ]
    
    add_formatted_table(doc, 
        ["Entity A", "Card.", "Relationship", "Card.", "Entity B"],
        relationships,
        [1.5, 0.5, 1.2, 0.5, 1.5]
    )
    
    add_figure_caption(doc, "Entity Relationship Diagram — CloudCanvas-TF Data Model", fig_num)
    doc.add_paragraph()


def draw_module_hierarchy(doc, fig_num):
    """Draw Module Hierarchy as a layered table."""
    add_heading(doc, "Module Hierarchy Diagram", level=3)
    
    layers = [
        ("UI Components Layer", [
            "AppComponent (Shell)", "TopBarComponent", "CanvasComponent",
            "PaletteComponent", "InspectorComponent", "DiagnosticsComponent", "CodePreviewComponent"
        ], "E8F0FE"),
        ("Core Services Layer", [
            "GraphStateService", "HistoryService", "ValidationService",
            "TerraformGeneratorService", "GraphEngineService"
        ], "FCE4EC"),
        ("Infrastructure Layer", [
            "PluginRegistryService", "StorageService", "ExportService"
        ], "FFF3E0"),
        ("Plugin Layer (66 Plugins)", [
            "Compute (7)", "Network (12)", "Load Balancing (11)", "Storage (2)",
            "Kubernetes (2)", "Database (7)", "Serverless (4)", "Messaging (3)",
            "Analytics (5)", "AI/ML (2)", "Security (5)", "DevOps (2)", "Monitoring (4)"
        ], "E8F5E9"),
    ]
    
    for layer_name, items, color in layers:
        # Layer header
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f"▼  {layer_name}  ▼")
        run.bold = True
        run.font.size = Pt(10)
        set_cell_shading(cell, "2D3748")
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        
        # Items in grid
        cols = min(len(items), 4)
        rows_needed = (len(items) + cols - 1) // cols
        t2 = doc.add_table(rows=rows_needed, cols=cols)
        t2.style = 'Table Grid'
        t2.alignment = WD_TABLE_ALIGNMENT.CENTER
        
        for i, item in enumerate(items):
            r, c = divmod(i, cols)
            cell = t2.rows[r].cells[c]
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run(item)
            run.font.size = Pt(8)
            run.bold = True
            set_cell_shading(cell, color)
        
        # Arrow between layers
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run("│")
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
    
    add_figure_caption(doc, "Module Hierarchy — Layered Architecture", fig_num)
    doc.add_paragraph()


def draw_use_case_diagram(doc, fig_num):
    """Draw Use Case Diagram as a structured table."""
    add_heading(doc, "Use Case Diagram", level=3)
    
    # System boundary with actor
    t = doc.add_table(rows=1, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    # Actor
    actor_cell = t.rows[0].cells[0]
    actor_cell.width = Inches(1.5)
    p = actor_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("\n👤\nUser\n(Infrastructure\nDesigner)")
    run.font.size = Pt(10)
    run.bold = True
    
    # Use cases
    uc_cell = t.rows[0].cells[1]
    set_cell_shading(uc_cell, "F0F4FF")
    
    p = uc_cell.paragraphs[0]
    run = p.add_run("CloudCanvas-TF System Boundary")
    run.bold = True
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    
    use_cases = [
        ("UC-01", "Add Resource (Drag & Drop)"),
        ("UC-02", "Configure Properties"),
        ("UC-03", "Connect Resources (Draw Edge)"),
        ("UC-04", "Delete Resource / Edge"),
        ("UC-05", "Generate Terraform Code"),
        ("UC-06", "Validate Design"),
        ("UC-07", "Export Project (JSON / ZIP)"),
        ("UC-08", "Import Project"),
        ("UC-09", "Undo / Redo"),
        ("UC-10", "Search Resources"),
        ("UC-11", "Copy / Paste Nodes"),
        ("UC-12", "Pan / Zoom Canvas"),
        ("UC-13", "Save Project"),
        ("UC-14", "View Diagnostics"),
        ("UC-15", "Multi-Select Nodes"),
    ]
    
    for uc_id, uc_name in use_cases:
        p = uc_cell.add_paragraph()
        run = p.add_run(f"  ⬭ {uc_id}: {uc_name}")
        run.font.size = Pt(9)
    
    p = uc_cell.add_paragraph()
    run = p.add_run("\nRelationships:")
    run.bold = True
    run.font.size = Pt(8)
    for rel in [
        "UC-01 ──triggers──▶ UC-06 (Validate)",
        "UC-02 ──triggers──▶ UC-06 (Validate)",
        "UC-03 ──triggers──▶ UC-06 (Validate)",
        "UC-06 ──auto──▶ UC-05 (Generate Terraform)",
    ]:
        p = uc_cell.add_paragraph()
        run = p.add_run(f"    {rel}")
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
    
    add_figure_caption(doc, "Use Case Diagram — User Interactions with CloudCanvas-TF", fig_num)
    doc.add_paragraph()


def draw_class_diagram(doc, fig_num):
    """Draw Class Diagram as tables."""
    add_heading(doc, "Class Diagram", level=3)
    
    classes = [
        ("InfraNode", "Interface", 
         ["+ id: string", "+ kind: ResourceKind", "+ name: string", 
          "+ properties: Record<string, unknown>", "+ tags: string[]",
          "+ version: number", "+ position: {x, y}"], []),
        ("InfraEdge", "Interface",
         ["+ id: string", "+ from: string", "+ to: string",
          "+ relationship: EdgeRelationship"], []),
        ("ResourcePlugin", "Interface",
         ["+ kind: ResourceKind", "+ category: ResourceCategory",
          "+ displayName: string", "+ icon: string", "+ schema: JsonSchema"],
         ["+ defaults(): Record", "+ validate(node, ctx): Diagnostic[]",
          "+ toTerraform(node, ctx): TerraformBlock[]", "+ suggestEdges?(node, graph): EdgeSuggestion[]"]),
        ("GraphStateService", "Service",
         ["+ graph: Signal<InfraGraph>", "+ selectedNodeId: Signal<string>",
          "+ diagnostics: Signal<Diagnostic[]>", "+ isDirty: Signal<boolean>"],
         ["+ addNode(kind, pos): string", "+ removeNode(id): void",
          "+ updateNodeProperties(id, props): void", "+ addEdge(from, to, rel): string",
          "+ undo(): void", "+ redo(): void", "+ copySelected(): void", "+ paste(): string[]"]),
        ("TerraformGeneratorService", "Service",
         [],
         ["+ generate(graph, projectId, region): GeneratedFile[]",
          "- serializeBlock(block): string", "- buildHCL(blocks): string"]),
        ("GraphEngineService", "Service",
         [],
         ["+ buildAdjacencyMap(graph): Map", "+ detectCycle(graph): boolean",
          "+ topologicalSort(graph): TopologicalResult", "+ getConnectedNodes(graph, id): InfraNode[]"]),
        ("PluginRegistryService", "Service",
         ["- plugins: Map<ResourceKind, ResourcePlugin>"],
         ["+ register(plugin): void", "+ getPlugin(kind): ResourcePlugin",
          "+ getAllPlugins(): ResourcePlugin[]", "+ getPluginsByCategory(cat): ResourcePlugin[]"]),
    ]
    
    for cls_name, cls_type, attrs, methods in classes:
        t = doc.add_table(rows=1 + (1 if attrs else 0) + (1 if methods else 0), cols=1)
        t.style = 'Table Grid'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        
        # Header
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f"«{cls_type}»\n{cls_name}")
        run.bold = True
        run.font.size = Pt(9)
        run.font.name = 'Consolas'
        set_cell_shading(cell, "2D3748")
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        
        row_idx = 1
        if attrs:
            cell = t.rows[row_idx].cells[0]
            for i, attr in enumerate(attrs):
                if i == 0:
                    p = cell.paragraphs[0]
                else:
                    p = cell.add_paragraph()
                run = p.add_run(attr)
                run.font.size = Pt(8)
                run.font.name = 'Consolas'
            set_cell_shading(cell, "F7FAFC")
            row_idx += 1
        
        if methods:
            cell = t.rows[row_idx].cells[0]
            for i, method in enumerate(methods):
                if i == 0:
                    p = cell.paragraphs[0]
                else:
                    p = cell.add_paragraph()
                run = p.add_run(method)
                run.font.size = Pt(8)
                run.font.name = 'Consolas'
                run.font.color.rgb = RGBColor(0x27, 0x5E, 0xB5)
            set_cell_shading(cell, "FFFDE7")
        
        doc.add_paragraph()  # spacing between classes
    
    # Relationships
    p = doc.add_paragraph()
    run = p.add_run("Class Relationships:")
    run.bold = True
    run.font.size = Pt(10)
    
    rels = [
        "InfraGraph ◆── InfraNode (composition: nodes[])",
        "InfraGraph ◆── InfraEdge (composition: edges[])",
        "InfraEdge ──▶ InfraNode (from / to references)",
        "GraphStateService ──▶ HistoryService (uses)",
        "GraphStateService ──▶ ValidationService (triggers)",
        "GraphStateService ──▶ TerraformGeneratorService (triggers)",
        "GraphStateService ──▶ StorageService (persists via)",
        "TerraformGeneratorService ──▶ GraphEngineService (topological sort)",
        "TerraformGeneratorService ──▶ PluginRegistryService (gets plugins)",
        "ValidationService ──▶ PluginRegistryService (gets plugins)",
        "PluginRegistryService ◇── ResourcePlugin (manages 66 plugins)",
        "ResourcePlugin ···▶ TerraformBlock (generates)",
        "ResourcePlugin ···▶ Diagnostic (produces)",
    ]
    
    for rel in rels:
        p = doc.add_paragraph(f"    {rel}")
        for run in p.runs:
            run.font.size = Pt(9)
            run.font.name = 'Consolas'
    
    add_figure_caption(doc, "Class Diagram — Core Classes and Relationships", fig_num)
    doc.add_paragraph()


def draw_object_diagram(doc, fig_num):
    """Draw Object Diagram showing a concrete example."""
    add_heading(doc, "Object Diagram", level=3)
    
    p = doc.add_paragraph("Concrete instance: VPC network → Subnet → Firewall → VM Instance")
    p.runs[0].italic = True
    
    objects = [
        ("production-vpc : InfraNode", [
            "id = 'node-vpc-1'", "kind = 'google_compute_network'",
            "name = 'production-vpc'", "autoCreateSubnetworks = false",
            "routingMode = 'REGIONAL'", "position = {x:200, y:100}"
        ], "E8F0FE"),
        ("app-subnet : InfraNode", [
            "id = 'node-subnet-1'", "kind = 'google_compute_subnetwork'",
            "name = 'app-subnet'", "ipCidrRange = '10.0.1.0/24'",
            "region = 'us-central1'", "position = {x:200, y:250}"
        ], "E8F5E9"),
        ("allow-http : InfraNode", [
            "id = 'node-fw-1'", "kind = 'google_compute_firewall'",
            "name = 'allow-http'", "direction = 'INGRESS'",
            "sourceRanges = ['0.0.0.0/0']", "allowed = tcp:80,443",
            "position = {x:500, y:100}"
        ], "FFF3E0"),
        ("web-server : InfraNode", [
            "id = 'node-vm-1'", "kind = 'google_compute_instance'",
            "name = 'web-server-1'", "machineType = 'e2-medium'",
            "zone = 'us-central1-a'", "bootDiskImage = 'debian-12'",
            "position = {x:500, y:250}"
        ], "FCE4EC"),
    ]
    
    for obj_name, attrs, color in objects:
        t = doc.add_table(rows=2, cols=1)
        t.style = 'Table Grid'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        
        # Header
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(obj_name)
        run.bold = True
        run.underline = True
        run.font.size = Pt(9)
        run.font.name = 'Consolas'
        set_cell_shading(cell, "2D3748")
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        
        # Attributes
        cell = t.rows[1].cells[0]
        set_cell_shading(cell, color)
        for i, attr in enumerate(attrs):
            if i == 0:
                p = cell.paragraphs[0]
            else:
                p = cell.add_paragraph()
            run = p.add_run(attr)
            run.font.size = Pt(8)
            run.font.name = 'Consolas'
        
        doc.add_paragraph()
    
    # Edge instances
    p = doc.add_paragraph()
    run = p.add_run("Edge Instances:")
    run.bold = True
    
    edges = [
        "edge-1: app-subnet ──network_attachment──▶ production-vpc",
        "edge-2: allow-http ──network_attachment──▶ production-vpc",
        "edge-3: web-server ──network_attachment──▶ app-subnet",
    ]
    for e in edges:
        p = doc.add_paragraph(f"    {e}")
        for run in p.runs:
            run.font.size = Pt(9)
            run.font.name = 'Consolas'
    
    add_figure_caption(doc, "Object Diagram — VPC + Subnet + Firewall + VM Instance", fig_num)
    doc.add_paragraph()


def draw_sequence_diagram(doc, fig_num):
    """Draw Sequence Diagram as a formatted table."""
    add_heading(doc, "Sequence Diagram", level=3)
    
    p = doc.add_paragraph("Scenario: User drags a Compute Instance from Palette onto Canvas")
    p.runs[0].italic = True
    doc.add_paragraph()
    
    steps = [
        ("1", "User → Palette", "Drag 'Compute Instance' onto Canvas", "User Action"),
        ("2", "Palette → GraphStateService", "addNode('google_compute_instance', {x:300, y:200})", "Method Call"),
        ("3", "GraphStateService → PluginRegistryService", "getPlugin('google_compute_instance')", "Lookup"),
        ("4", "PluginRegistryService → GraphStateService", "Return: plugin (schema, defaults)", "Response"),
        ("5", "GraphStateService → GraphStateService", "Create InfraNode with plugin.defaults()", "Internal"),
        ("6", "GraphStateService → HistoryService", "pushState(currentGraph, 'Add Node')", "Snapshot"),
        ("7", "GraphStateService → graph signal", "Update signal (add node to nodes[])", "Signal Update"),
        ("8", "graph signal → CanvasComponent", "Signal triggers re-render", "Reactive"),
        ("9", "CanvasComponent → SVG DOM", "Render new node rectangle with icon + name", "DOM Update"),
        ("10", "GraphStateService → ValidationService", "validateAll(graph)", "Trigger"),
        ("11", "ValidationService → PluginRegistryService", "getPlugin(node.kind) per node", "Lookup"),
        ("12", "ValidationService → plugin.validate()", "Run per-node validation", "Execution"),
        ("13", "ValidationService → GraphStateService", "Return: Diagnostic[] results", "Response"),
        ("14", "GraphStateService → diagnostics signal", "Update diagnostics signal", "Signal Update"),
        ("15", "diagnostics signal → DiagnosticsComponent", "Re-render diagnostic list", "Reactive"),
        ("16", "GraphStateService → TerraformGeneratorService", "generate(graph, projectId, region)", "Trigger"),
        ("17", "TerraformGeneratorService → GraphEngineService", "topologicalSort(graph)", "Sort"),
        ("18", "TerraformGeneratorService → plugin.toTerraform()", "Generate TerraformBlock[] per node", "Execution"),
        ("19", "TerraformGeneratorService → GraphStateService", "Return: GeneratedFile[]", "Response"),
        ("20", "generatedFiles signal → CodePreviewComponent", "Re-render tabbed HCL view", "Reactive"),
        ("21", "GraphStateService → StorageService", "save(projectData) to LocalStorage", "Persist"),
    ]
    
    add_formatted_table(doc,
        ["Step", "From → To", "Action", "Type"],
        steps,
        [0.4, 2.2, 2.5, 0.8]
    )
    
    add_figure_caption(doc, "Sequence Diagram — Add Resource and Generate Terraform", fig_num)
    doc.add_paragraph()


def draw_activity_diagram(doc, fig_num):
    """Draw Activity Diagram as a flowchart table."""
    add_heading(doc, "Activity Diagram", level=3)
    
    steps = [
        ("●", "START", "2D3748"),
        ("▼", "", "FFFFFF"),
        ("▭", "Open CloudCanvas-TF in Browser", "E8F0FE"),
        ("▼", "", "FFFFFF"),
        ("◇", "Existing Project?", "FFF3E0"),
        ("├─ Yes →", "Import / Load from LocalStorage", "E8F5E9"),
        ("└─ No  →", "Start with Empty Canvas", "E8F5E9"),
        ("▼", "", "FFFFFF"),
        ("▭", "DESIGN PHASE (Loop)", "E8F0FE"),
        ("  ▭", "① Drag Resource from Palette to Canvas", "F0F4FF"),
        ("  ▭", "② Configure Properties in Inspector", "F0F4FF"),
        ("  ◇", "Connect to Other Resources?", "FFF3E0"),
        ("  ├─ Yes →", "Draw Edge & Select Relationship Type", "E8F5E9"),
        ("  └─ No  →", "(continue)", "FFFFFF"),
        ("  ◇", "Add More Resources?", "FFF3E0"),
        ("  ├─ Yes →", "↑ Loop back to Step ①", "FFF3E0"),
        ("  └─ No  →", "(continue to validation)", "FFFFFF"),
        ("▼", "", "FFFFFF"),
        ("▭", "Auto-Validation Runs", "FCE4EC"),
        ("◇", "Errors Found?", "FFF3E0"),
        ("├─ Yes →", "Review Diagnostics & Fix → ↑ Loop", "FCE4EC"),
        ("└─ No  →", "(continue)", "FFFFFF"),
        ("▼", "", "FFFFFF"),
        ("▭", "Terraform Code Generated Automatically", "E8F5E9"),
        ("▭", "Review Code in Code Preview Panel", "E8F5E9"),
        ("◇", "Satisfied with Design?", "FFF3E0"),
        ("├─ No  →", "↑ Return to Design Phase", "FFF3E0"),
        ("└─ Yes →", "(continue to export)", "FFFFFF"),
        ("▼", "", "FFFFFF"),
        ("▭", "Export as ZIP or JSON", "E8F0FE"),
        ("▼", "", "FFFFFF"),
        ("◉", "END", "2D3748"),
    ]
    
    t = doc.add_table(rows=len(steps), cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for i, (symbol, text, color) in enumerate(steps):
        cell_sym = t.rows[i].cells[0]
        cell_txt = t.rows[i].cells[1]
        cell_sym.width = Inches(1)
        
        p = cell_sym.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        run = p.add_run(symbol)
        run.font.size = Pt(10)
        run.bold = True
        
        p = cell_txt.paragraphs[0]
        run = p.add_run(text)
        run.font.size = Pt(9)
        if color != "FFFFFF":
            set_cell_shading(cell_txt, color)
    
    add_figure_caption(doc, "Activity Diagram — Infrastructure Design Workflow", fig_num)
    doc.add_paragraph()


def draw_component_diagram(doc, fig_num):
    """Draw Component Diagram."""
    add_heading(doc, "Component Diagram", level=3)
    
    layers = [
        ("UI Components", [
            ("AppComponent", "Shell layout, panel orchestration"),
            ("TopBarComponent", "Project name, undo/redo, export"),
            ("CanvasComponent", "SVG canvas, pan/zoom, drag-drop"),
            ("PaletteComponent", "Resource catalog, search, categories"),
            ("InspectorComponent", "Dynamic property forms"),
            ("DiagnosticsComponent", "Error/warning display"),
            ("CodePreviewComponent", "Terraform HCL viewer"),
        ], "E8F0FE"),
        ("Services", [
            ("GraphStateService", "Central reactive state (signals)"),
            ("HistoryService", "Undo/redo stack management"),
            ("PluginRegistryService", "Plugin lookup & registration"),
            ("TerraformGeneratorService", "HCL code generation"),
            ("GraphEngineService", "Graph algorithms (sort, cycle)"),
            ("ValidationService", "Configuration validation"),
            ("StorageService", "LocalStorage persistence"),
            ("ExportService", "JSON/ZIP file export"),
        ], "FCE4EC"),
        ("Plugin Layer", [
            ("66 ResourcePlugin files", "13 categories × 2-12 plugins each"),
        ], "E8F5E9"),
        ("Persistence", [
            ("Browser LocalStorage", "Client-side project storage"),
            ("File Download API", "Export to user's filesystem"),
        ], "FFF3E0"),
    ]
    
    for layer_name, components, color in layers:
        # Layer header
        p = doc.add_paragraph()
        run = p.add_run(f"┌─ {layer_name} ─────────────────────────────────────────┐")
        run.font.name = 'Consolas'
        run.font.size = Pt(9)
        run.bold = True
        
        t = doc.add_table(rows=len(components), cols=2)
        t.style = 'Table Grid'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        
        for i, (comp, desc) in enumerate(components):
            cell_name = t.rows[i].cells[0]
            cell_desc = t.rows[i].cells[1]
            
            p = cell_name.paragraphs[0]
            run = p.add_run(f"⬡ {comp}")
            run.bold = True
            run.font.size = Pt(8)
            set_cell_shading(cell_name, color)
            
            p = cell_desc.paragraphs[0]
            run = p.add_run(desc)
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        p = doc.add_paragraph()
        run = p.add_run(f"└──────────────────────────────────────────────────────┘")
        run.font.name = 'Consolas'
        run.font.size = Pt(9)
    
    add_figure_caption(doc, "Component Diagram — Angular Components, Services, and Dependencies", fig_num)
    doc.add_paragraph()


def draw_deployment_diagram(doc, fig_num):
    """Draw Deployment Diagram."""
    add_heading(doc, "Deployment Diagram", level=3)
    
    stages = [
        ("🖥️ Developer Machine", "Node.js 24.13.1 + Angular CLI 21\nTypeScript 5.9 Compiler\nnpm package manager", "E8F0FE"),
        ("    ──── ng build ────▶", "", "FFFFFF"),
        ("📦 Build Output", "dist/cloudcanvas-tf/\n├── index.html\n├── main.*.js (420 KB → 91 KB gzip)\n├── styles.*.css (19 KB → 1.6 KB gzip)\n└── Total: 440 KB → 93 KB gzip", "FFF3E0"),
        ("    ──── deploy ────▶", "", "FFFFFF"),
        ("☁️ Static Host / CDN", "Firebase Hosting / Netlify /\nGCS Bucket / GitHub Pages /\nAny HTTP server", "E8F5E9"),
        ("    ──── serves ────▶", "", "FFFFFF"),
        ("🌐 User's Browser", "Chrome / Firefox / Edge / Safari\n──────────────────────\nAngular Runtime (client-side)\nAll logic runs in browser\nLocalStorage for persistence\n✅ No backend API required\n✅ No database required\n✅ No authentication required", "FCE4EC"),
    ]
    
    for title, details, color in stages:
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        run = p.add_run(title)
        run.bold = True
        run.font.size = Pt(10)
        
        if details:
            p2 = cell.add_paragraph()
            p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run2 = p2.add_run(details)
            run2.font.size = Pt(8)
            run2.font.name = 'Consolas'
        
        if color != "FFFFFF":
            set_cell_shading(cell, color)
    
    add_figure_caption(doc, "Deployment Diagram — Fully Client-Side Architecture", fig_num)
    doc.add_paragraph()


def draw_ui_layout(doc, fig_num):
    """Draw UI Layout Diagram."""
    add_heading(doc, "User Interface Layout", level=3)
    
    layout_ascii = """┌──────────────────────────────────────────────────────────────────────────┐
│  🧊 CloudCanvas-TF  │  📁 Project Name  │  🔍 Search  │ ↩ ↪ │ Export ▼ │
├──────────┬───────────────────────────────────────┬───────────────────────┤
│          │                                       │                       │
│ PALETTE  │            SVG CANVAS                 │     INSPECTOR         │
│          │                                       │                       │
│ ▸Compute │    ┌─────┐        ┌─────┐             │  Node: web-server-1   │
│  · VM    │    │ VPC │───────▶│ Sub │             │  Kind: compute-inst   │
│  · Disk  │    └─────┘        └──┬──┘             │                       │
│ ▸Network │                     │                 │  ┌─────────────────┐  │
│  · VPC   │               ┌────┴────┐            │  │ Machine Type    │  │
│  · Sub   │               │  VM    │            │  │ [e2-medium   ▼] │  │
│ ▸Storage │               └─────────┘            │  │ Zone            │  │
│  · GCS   │                                       │  │ [us-central1-a] │  │
│          │         ← Pan    Zoom →               │  └─────────────────┘  │
│ [Search] │                                       │                       │
├──────────┴──────────────────┬────────────────────┴───────────────────────┤
│ DIAGNOSTICS                 │  CODE PREVIEW                              │
│ ⛔ Missing boot disk image  │  [main.tf] [variables.tf] [providers.tf]   │
│ ⚠ Wide source range         │  resource "google_compute_instance" {      │
│ ℹ 3 resources, 2 edges     │    name = "web-server-1"                   │
└─────────────────────────────┴────────────────────────────────────────────┘"""
    
    add_code_block(doc, layout_ascii)
    add_figure_caption(doc, "User Interface Layout — Main Application View", fig_num)
    doc.add_paragraph()


# ── Main Document Builder ────────────────────────────────────────────────

def read_md(filename):
    path = os.path.join(REPORT_DIR, filename)
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

def parse_markdown_to_doc(doc, md_text, skip_mermaid=True):
    """Parse markdown and add to document. Skip mermaid blocks (handled separately)."""
    lines = md_text.split('\n')
    in_code_block = False
    code_lang = ""
    code_lines = []
    in_table = False
    table_rows = []
    table_headers = []
    
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # Code blocks
        if line.strip().startswith('```'):
            if in_code_block:
                # End code block
                if code_lang != 'mermaid':
                    add_code_block(doc, '\n'.join(code_lines), code_lang)
                in_code_block = False
                code_lines = []
                code_lang = ""
            else:
                # Start code block
                in_code_block = True
                code_lang = line.strip().replace('```', '').strip()
                code_lines = []
            i += 1
            continue
        
        if in_code_block:
            code_lines.append(line)
            i += 1
            continue
        
        # Tables
        if '|' in line and line.strip().startswith('|'):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            if cells and all(c.replace('-', '').replace(':', '').strip() == '' for c in cells):
                # Separator row, skip
                i += 1
                continue
            if not in_table:
                in_table = True
                table_headers = cells
                table_rows = []
            else:
                table_rows.append(cells)
            i += 1
            # Check if next line is NOT a table row
            if i >= len(lines) or '|' not in lines[i] or not lines[i].strip().startswith('|'):
                # Flush table
                if table_headers and table_rows:
                    add_formatted_table(doc, table_headers, table_rows)
                    doc.add_paragraph()
                in_table = False
                table_headers = []
                table_rows = []
            continue
        
        # Headings
        if line.startswith('# '):
            add_heading(doc, line[2:].strip(), level=1)
            i += 1
            continue
        if line.startswith('## '):
            add_heading(doc, line[3:].strip(), level=2)
            i += 1
            continue
        if line.startswith('### '):
            add_heading(doc, line[4:].strip(), level=3)
            i += 1
            continue
        if line.startswith('#### '):
            add_heading(doc, line[5:].strip(), level=4)
            i += 1
            continue
        
        # Horizontal rule
        if line.strip() in ('---', '***', '___'):
            # Add a thin horizontal line
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            pPr = p._p.get_or_add_pPr()
            borders = parse_xml(
                f'<w:pBdr {nsdecls("w")}>'
                '<w:bottom w:val="single" w:sz="4" w:space="1" w:color="CBD5E0"/>'
                '</w:pBdr>'
            )
            pPr.append(borders)
            i += 1
            continue
        
        # Empty line
        if line.strip() == '':
            i += 1
            continue
        
        # Bullet points
        if line.strip().startswith('- ') or line.strip().startswith('* '):
            indent = len(line) - len(line.lstrip())
            text = line.strip()[2:]
            p = doc.add_paragraph(style='List Bullet')
            # Handle bold within bullets
            add_formatted_run(p, text)
            i += 1
            continue
        
        # Numbered lists
        m = re.match(r'^(\d+)\.\s+(.+)', line.strip())
        if m:
            text = m.group(2)
            p = doc.add_paragraph(style='List Number')
            add_formatted_run(p, text)
            i += 1
            continue
        
        # Regular paragraph
        p = doc.add_paragraph()
        add_formatted_run(p, line)
        i += 1


def add_formatted_run(p, text):
    """Parse inline markdown formatting (bold, italic, code) and add runs."""
    # Simple inline parser
    parts = re.split(r'(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)', text)
    for part in parts:
        if part.startswith('**') and part.endswith('**'):
            run = p.add_run(part[2:-2])
            run.bold = True
            run.font.size = Pt(10)
        elif part.startswith('`') and part.endswith('`'):
            run = p.add_run(part[1:-1])
            run.font.name = 'Consolas'
            run.font.size = Pt(9)
            run.font.color.rgb = RGBColor(0x6B, 0x21, 0xA8)
        elif part.startswith('_') and part.endswith('_') and len(part) > 2:
            run = p.add_run(part[1:-1])
            run.italic = True
            run.font.size = Pt(10)
        else:
            run = p.add_run(part)
            run.font.size = Pt(10)


def build_document():
    doc = Document()
    
    # ── Page setup ──
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    
    # ── Default font ──
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Calibri'
    font.size = Pt(10)
    font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
    
    # ── Title Page ──
    for _ in range(6):
        doc.add_paragraph()
    
    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("CloudCanvas-TF")
    run.font.size = Pt(36)
    run.bold = True
    run.font.color.rgb = RGBColor(0x63, 0x66, 0xF1)
    
    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run("Visual GCP Infrastructure Designer\nwith Terraform Code Generation")
    run.font.size = Pt(16)
    run.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)
    
    doc.add_paragraph()
    
    detail = doc.add_paragraph()
    detail.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = detail.add_run("Project Report")
    run.font.size = Pt(14)
    run.bold = True
    
    doc.add_paragraph()
    
    tech = doc.add_paragraph()
    tech.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = tech.add_run("Angular 21  ·  TypeScript 5.9  ·  SVG Canvas  ·  66 GCP Resource Plugins")
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
    
    doc.add_paragraph()
    date_p = doc.add_paragraph()
    date_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = date_p.add_run("March 2026")
    run.font.size = Pt(12)
    
    doc.add_page_break()
    
    # ── Table of Contents ──
    add_heading(doc, "INDEX", level=1)
    
    toc_entries = [
        ("1", "Chapter 1: Introduction", ""),
        ("1.1", "Company Profile", ""),
        ("1.2", "Existing System and Need for System", ""),
        ("1.3", "Scope of Work", ""),
        ("1.4", "Operating Environment — Hardware and Software", ""),
        ("1.5", "Detailed Description of Technology Used", ""),
        ("2", "Chapter 2: Proposed System", ""),
        ("2.1", "Proposed System", ""),
        ("2.2", "Objective of System", ""),
        ("2.3", "User Requirement", ""),
        ("3", "Chapter 3: Analysis and Design", ""),
        ("3.1", "Entity Relationship Diagram (ERD)", ""),
        ("3.2", "Module Hierarchy Diagram", ""),
        ("3.3", "Use Case Diagram", ""),
        ("3.4", "Class Diagram", ""),
        ("3.5", "Object Diagram", ""),
        ("3.6", "Sequence Diagram", ""),
        ("3.7", "Activity Diagram", ""),
        ("3.8", "Component Diagram", ""),
        ("3.9", "Deployment Diagram", ""),
        ("3.10", "Module Specification", ""),
        ("3.11", "User Interface Diagram", ""),
        ("3.12", "Table Specification", ""),
        ("3.13", "Test Procedure and Implementation", ""),
        ("4", "Chapter 4: User Manual", ""),
        ("5", "Chapter 5: Drawbacks and Limitations", ""),
        ("6", "Chapter 6: Proposed Enhancements", ""),
        ("7", "Chapter 7: Conclusion", ""),
        ("8", "Chapter 8: Bibliography", ""),
        ("9", "Annexure 1: User Interface Screens", ""),
        ("10", "Annexure 2: Output Reports with Data", ""),
        ("11", "Annexure 3: Sample Program Code", ""),
    ]
    
    add_formatted_table(doc,
        ["Sr. No", "Contents", ""],
        [(e[0], e[1], "") for e in toc_entries],
        [0.7, 4.5, 0.3]
    )
    
    doc.add_page_break()
    
    # ── Chapter 1 ──
    md = read_md("chapter-1-introduction.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Chapter 2 ──
    md = read_md("chapter-2-proposed-system.md")
    # Split at mermaid diagram and insert custom diagram
    parts = md.split('```mermaid')
    parse_markdown_to_doc(doc, parts[0])
    
    # Draw architecture diagram
    fig_num = 1
    add_heading(doc, "System Architecture Diagram", level=3)
    draw_module_hierarchy(doc, fig_num)
    fig_num += 1
    
    # Continue after mermaid block
    if len(parts) > 1:
        after_mermaid = parts[1].split('```', 1)
        if len(after_mermaid) > 1:
            parse_markdown_to_doc(doc, after_mermaid[1])
    
    doc.add_page_break()
    
    # ── Chapter 3 — with all diagrams ──
    add_heading(doc, "Chapter 3: Analysis and Design", level=1)
    doc.add_paragraph()
    
    # 3.1 ERD
    draw_erd_diagram(doc, fig_num)
    fig_num += 1
    
    # Read ch3 for entity descriptions table and other text
    md = read_md("chapter-3-analysis-and-design.md")
    
    # Extract entity descriptions table
    entity_desc_match = re.search(r'### Entity Descriptions\n\n(\|.+?\n\n)', md, re.DOTALL)
    if entity_desc_match:
        parse_markdown_to_doc(doc, "### Entity Descriptions\n\n" + entity_desc_match.group(1))
    
    doc.add_page_break()
    
    # 3.2 Module Hierarchy
    draw_module_hierarchy(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.3 Use Case
    draw_use_case_diagram(doc, fig_num)
    fig_num += 1
    
    # Use case descriptions table
    uc_desc_match = re.search(r'### Use Case Descriptions\n\n(\|.+?\n\n---)', md, re.DOTALL)
    if uc_desc_match:
        text = uc_desc_match.group(0).replace('\n\n---', '')
        parse_markdown_to_doc(doc, text)
    
    doc.add_page_break()
    
    # 3.4 Class Diagram
    draw_class_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.5 Object Diagram
    draw_object_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.6 Sequence Diagram
    draw_sequence_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.7 Activity Diagram
    draw_activity_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.8 Component Diagram
    draw_component_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.9 Deployment Diagram
    draw_deployment_diagram(doc, fig_num)
    fig_num += 1
    
    doc.add_page_break()
    
    # 3.10 Module Specification
    mod_spec_match = re.search(r'## 3\.10 Module Specification\n(.+?)## 3\.11', md, re.DOTALL)
    if mod_spec_match:
        parse_markdown_to_doc(doc, "## 3.10 Module Specification\n" + mod_spec_match.group(1))
    
    doc.add_page_break()
    
    # 3.11 UI Diagram
    draw_ui_layout(doc, fig_num)
    fig_num += 1
    
    # Panel descriptions
    panel_match = re.search(r'### Panel Descriptions\n(.+?)## 3\.12', md, re.DOTALL)
    if panel_match:
        parse_markdown_to_doc(doc, "### Panel Descriptions\n" + panel_match.group(1))
    
    doc.add_page_break()
    
    # 3.12 Table Specification
    table_spec_match = re.search(r'## 3\.12 Table Specification\n(.+?)## 3\.13', md, re.DOTALL)
    if table_spec_match:
        parse_markdown_to_doc(doc, "## 3.12 Table Specification\n" + table_spec_match.group(1))
    
    doc.add_page_break()
    
    # 3.13 Test Procedure
    test_match = re.search(r'## 3\.13 Test Procedure.+', md, re.DOTALL)
    if test_match:
        parse_markdown_to_doc(doc, test_match.group(0))
    
    doc.add_page_break()
    
    # ── Chapter 4 ──
    md = read_md("chapter-4-user-manual.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Chapter 5 ──
    md = read_md("chapter-5-drawbacks-and-limitations.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Chapter 6 ──
    md = read_md("chapter-6-proposed-enhancements.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Chapter 7 ──
    md = read_md("chapter-7-conclusion.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Chapter 8 ──
    md = read_md("chapter-8-bibliography.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    # ── Annexures ──
    md = read_md("annexure-1-ui-screens.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    md = read_md("annexure-2-output-reports.md")
    parse_markdown_to_doc(doc, md)
    doc.add_page_break()
    
    md = read_md("annexure-3-sample-code.md")
    parse_markdown_to_doc(doc, md)
    
    # ── Save ──
    output_path = os.path.join(REPORT_DIR, "CloudCanvas-TF_Project_Report.docx")
    doc.save(output_path)
    print(f"Report saved to: {output_path}")
    print(f"Figures drawn: {fig_num - 1}")
    return output_path


if __name__ == '__main__':
    build_document()
