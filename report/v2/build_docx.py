"""
Build CloudCanvas-TF Project Report (v2) matching reference MCA report format.
Title page, Declaration, Certificate, Acknowledgement, Contents, Chapters, Annexures.
"""
import os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml

REPORT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

def read_md(filename):
    path = os.path.join(REPORT_DIR, filename)
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

# ── Styling helpers ──

def set_cell_shading(cell, color_hex):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}" w:val="clear"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def add_cell_borders(cell, color="000000", sz="4"):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)

def centered_bold(doc, text, size=18, color=None, space_after=6):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(0)
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    if color:
        run.font.color.rgb = color
    return p

def centered_normal(doc, text, size=14, space_after=4):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(0)
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    return p

def justified_text(doc, text, size=12, bold=False, space_after=6):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.5
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    run.bold = bold
    return p

def left_text(doc, text, size=12, bold=False, space_after=4):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    run.bold = bold
    return p

def add_heading_styled(doc, text, level=1, size=18):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(8)
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    if level == 1:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run.font.size = Pt(20)
    elif level == 2:
        run.font.size = Pt(16)
    elif level == 3:
        run.font.size = Pt(14)
    elif level == 4:
        run.font.size = Pt(12)
    return p

def add_bullet(doc, text, size=12, indent=0.5):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.left_indent = Inches(indent)
    run = p.add_run(f"\u2022 {text}")
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    return p

def add_numbered(doc, text, num, size=12):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.left_indent = Inches(0.5)
    run = p.add_run(f"{num}. {text}")
    run.font.size = Pt(size)
    run.font.name = 'Times New Roman'
    return p

def add_table_styled(doc, headers, rows, col_widths=None):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    # Header
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(h)
        run.bold = True
        run.font.size = Pt(11)
        run.font.name = 'Times New Roman'
        set_cell_shading(cell, "2D3748")
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    # Data
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            p = cell.paragraphs[0]
            run = p.add_run(str(val))
            run.font.size = Pt(10)
            run.font.name = 'Times New Roman'
            if ri % 2 == 1:
                set_cell_shading(cell, "F0F4FF")
    if col_widths:
        for i, w in enumerate(col_widths):
            for row in table.rows:
                row.cells[i].width = Inches(w)
    doc.add_paragraph()
    return table

def add_code_block(doc, code):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.left_indent = Inches(0.3)
    run = p.add_run(code)
    run.font.name = 'Consolas'
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x1A, 0x1A, 0x2E)
    # Border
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
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F7FAFC" w:val="clear"/>')
    pPr.append(shd)

def add_figure_caption(doc, num, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(12)
    run = p.add_run(f"Figure {num}: {caption}")
    run.bold = True
    run.font.size = Pt(10)
    run.font.name = 'Times New Roman'
    run.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

# ── Diagram Drawing Functions ──

def draw_erd(doc, fig_num):
    """Draw ERD as entity boxes with relationship table."""
    entities = [
        ("PROJECT_DATA", "schemaVersion: number\nmetadata: ProjectMetadata\ngraph: InfraGraph", "E8F0FE"),
        ("INFRA_GRAPH", "nodes: InfraNode[]\nedges: InfraEdge[]", "E8F5E9"),
        ("INFRA_NODE", "id: string\nkind: ResourceKind\nname: string\nproperties: Record<string, unknown>\ntags: string[]\nversion: number\nposition: {x: number, y: number}", "FFF3E0"),
        ("INFRA_EDGE", "id: string\nfrom: string (node ref)\nto: string (node ref)\nrelationship: EdgeRelationship", "FCE4EC"),
        ("RESOURCE_PLUGIN", "kind: ResourceKind\ncategory: ResourceCategory\ndisplayName: string\nicon: string\nschema: JsonSchema\ndefaults(): Record\nvalidate(): Diagnostic[]\ntoTerraform(): TerraformBlock[]", "E8F0FE"),
        ("TERRAFORM_BLOCK", "blockType: string\nresourceType: string\nname: string\nattributes: Record\nnestedBlocks: TerraformBlock[]", "E8F5E9"),
        ("DIAGNOSTIC", "severity: error|warning|info\ncode: string\nnodeId: string\nfield: string\nmessage: string\nremediation: string", "FFF3E0"),
        ("GENERATED_FILE", "filename: string\ncontent: string", "FCE4EC"),
    ]
    
    # Draw as 2-column grid of entity boxes
    table = doc.add_table(rows=4, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for idx, (name, attrs, color) in enumerate(entities):
        r, c = divmod(idx, 2)
        cell = table.rows[r].cells[c]
        
        # Entity name
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(name)
        run.bold = True
        run.font.size = Pt(10)
        run.font.name = 'Consolas'
        
        # Separator
        p2 = cell.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run2 = p2.add_run("─" * 30)
        run2.font.size = Pt(6)
        run2.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
        
        # Attributes
        for attr_line in attrs.split('\n'):
            p3 = cell.add_paragraph()
            run3 = p3.add_run(attr_line)
            run3.font.size = Pt(8)
            run3.font.name = 'Consolas'
        
        set_cell_shading(cell, color)
        add_cell_borders(cell, "718096", "6")
    
    doc.add_paragraph()
    
    # Relationships
    left_text(doc, "Entity Relationships:", size=12, bold=True)
    rels = [
        ("PROJECT_DATA", "1:1", "contains", "INFRA_GRAPH"),
        ("INFRA_GRAPH", "1:N", "has many", "INFRA_NODE"),
        ("INFRA_GRAPH", "1:N", "has many", "INFRA_EDGE"),
        ("INFRA_EDGE", "N:1", "references (from)", "INFRA_NODE"),
        ("INFRA_EDGE", "N:1", "references (to)", "INFRA_NODE"),
        ("RESOURCE_PLUGIN", "1:N", "generates", "TERRAFORM_BLOCK"),
        ("RESOURCE_PLUGIN", "1:N", "produces", "DIAGNOSTIC"),
        ("TERRAFORM_BLOCK", "1:N", "nests", "TERRAFORM_BLOCK"),
    ]
    add_table_styled(doc, ["Entity A", "Cardinality", "Relationship", "Entity B"], rels, [1.5, 0.9, 1.3, 1.5])
    add_figure_caption(doc, fig_num, "Entity Relationship Diagram - CloudCanvas-TF Data Model")
    return fig_num + 1

def draw_module_hierarchy(doc, fig_num):
    """Draw layered module hierarchy."""
    layers = [
        ("UI COMPONENTS LAYER", [
            "AppComponent", "TopBarComponent", "CanvasComponent",
            "PaletteComponent", "InspectorComponent", "DiagnosticsComponent", "CodePreviewComponent"
        ], "E8F0FE", "2B6CB0"),
        ("CORE SERVICES LAYER", [
            "GraphStateService", "HistoryService", "ValidationService",
            "TerraformGeneratorService", "GraphEngineService"
        ], "FED7D7", "C53030"),
        ("INFRASTRUCTURE LAYER", [
            "PluginRegistryService", "StorageService", "ExportService"
        ], "FEFCBF", "975A16"),
        ("PLUGIN LAYER (66 Plugins)", [
            "Compute (7)", "Network (12)", "Load Balancing (11)", "Storage (2)",
            "Kubernetes (2)", "Database (7)", "Serverless (4)", "Messaging (3)",
            "Analytics (5)", "AI/ML (2)", "Security (5)", "DevOps (2)", "Monitoring (4)"
        ], "C6F6D5", "276749"),
    ]
    
    for layer_name, items, bg_color, header_color in layers:
        # Layer header
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(layer_name)
        run.bold = True
        run.font.size = Pt(11)
        run.font.name = 'Times New Roman'
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_shading(cell, header_color)
        
        # Items grid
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
            run.font.size = Pt(9)
            run.font.name = 'Consolas'
            run.bold = True
            set_cell_shading(cell, bg_color)
        
        # Down arrow
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run("\u25BC")
        run.font.size = Pt(14)
        run.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
    
    add_figure_caption(doc, fig_num, "Module Hierarchy Diagram - Layered Architecture")
    return fig_num + 1

def draw_use_case(doc, fig_num):
    """Draw use case diagram."""
    # Actor + System boundary
    t = doc.add_table(rows=1, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    # Actor column
    actor = t.rows[0].cells[0]
    actor.width = Inches(1.2)
    p = actor.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("\n\n  O\n /|\\\n / \\\n\nUser\n(Infrastructure\nDesigner)")
    run.font.size = Pt(10)
    run.font.name = 'Consolas'
    run.bold = True
    set_cell_shading(actor, "F0FFF4")
    add_cell_borders(actor, "48BB78", "6")
    
    # System boundary
    sys_cell = t.rows[0].cells[1]
    p = sys_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("CloudCanvas-TF System")
    run.bold = True
    run.font.size = Pt(12)
    run.font.name = 'Times New Roman'
    set_cell_shading(sys_cell, "EBF8FF")
    add_cell_borders(sys_cell, "3182CE", "8")
    
    use_cases = [
        "UC-01: Add Resource (Drag & Drop)",
        "UC-02: Configure Resource Properties",
        "UC-03: Connect Resources (Draw Edge)",
        "UC-04: Delete Resource / Edge",
        "UC-05: Generate Terraform Code",
        "UC-06: Validate Configuration",
        "UC-07: Export Project (JSON/ZIP)",
        "UC-08: Import Project",
        "UC-09: Undo / Redo Operations",
        "UC-10: Search Resources",
        "UC-11: Copy / Paste Nodes",
        "UC-12: Pan / Zoom Canvas",
        "UC-13: Save Project (Auto)",
        "UC-14: View Diagnostics",
        "UC-15: Multi-Select Nodes",
    ]
    
    for uc in use_cases:
        p = sys_cell.add_paragraph()
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.left_indent = Inches(0.2)
        run = p.add_run(f"( {uc} )")
        run.font.size = Pt(9)
        run.font.name = 'Times New Roman'
    
    # Relationships
    p = sys_cell.add_paragraph()
    run = p.add_run("\nRelationships:")
    run.bold = True
    run.font.size = Pt(9)
    for rel in [
        "UC-01, UC-02, UC-03 --> triggers --> UC-06 (Validate)",
        "UC-06 --> auto-triggers --> UC-05 (Generate Terraform)",
        "UC-05 --> updates --> UC-14 (View Diagnostics)",
    ]:
        p = sys_cell.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.2)
        run = p.add_run(rel)
        run.font.size = Pt(8)
        run.font.name = 'Consolas'
        run.italic = True
    
    doc.add_paragraph()
    add_figure_caption(doc, fig_num, "Use Case Diagram - User Interactions")
    return fig_num + 1

def draw_class_diagram(doc, fig_num):
    """Draw class diagram as UML-style boxes."""
    classes = [
        ("<<Interface>>\nInfraNode",
         "id: string\nkind: ResourceKind\nname: string\nproperties: Record\ntags: string[]\nversion: number\nposition: {x, y}",
         "", "E8F0FE"),
        ("<<Interface>>\nInfraEdge",
         "id: string\nfrom: string\nto: string\nrelationship: EdgeRelationship",
         "", "E8F0FE"),
        ("<<Interface>>\nResourcePlugin",
         "kind: ResourceKind\ncategory: ResourceCategory\ndisplayName: string\nicon: string\nschema: JsonSchema",
         "defaults(): Record\nvalidate(node, ctx): Diagnostic[]\ntoTerraform(node, ctx): TerraformBlock[]\nsuggestEdges?(node, graph): EdgeSuggestion[]",
         "E8F0FE"),
        ("<<Service>>\nGraphStateService",
         "graph: Signal<InfraGraph>\nselectedNodeId: Signal<string|null>\ndiagnostics: Signal<Diagnostic[]>\nisDirty: Signal<boolean>",
         "addNode(kind, pos): string\nremoveNode(id): void\nupdateNodeProperties(id, props): void\naddEdge(from, to, rel): string\nundo(): void\nredo(): void\ncopySelected(): void\npaste(): string[]",
         "FED7D7"),
        ("<<Service>>\nTerraformGeneratorService",
         "",
         "generate(graph, projectId, region): GeneratedFile[]\nserializeBlock(block): string\nbuildHCL(blocks): string",
         "FED7D7"),
        ("<<Service>>\nGraphEngineService",
         "",
         "buildAdjacencyMap(graph): Map\ndetectCycle(graph): {hasCycle, cycleNodes}\ntopologicalSort(graph): TopologicalResult\ngetConnectedNodes(graph, id): InfraNode[]",
         "FED7D7"),
        ("<<Service>>\nPluginRegistryService",
         "plugins: Map<ResourceKind, ResourcePlugin>",
         "register(plugin): void\ngetPlugin(kind): ResourcePlugin\ngetAllPlugins(): ResourcePlugin[]\ngetPluginsByCategory(cat): ResourcePlugin[]",
         "FED7D7"),
        ("<<Service>>\nValidationService",
         "",
         "validateAll(graph): Diagnostic[]\nvalidateNode(node, graph): Diagnostic[]\ncrossCuttingChecks(graph): Diagnostic[]",
         "FED7D7"),
    ]
    
    for cls_header, attrs, methods, color in classes:
        t = doc.add_table(rows=3 if (attrs and methods) else 2, cols=1)
        t.style = 'Table Grid'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        
        # Header
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(cls_header)
        run.bold = True
        run.font.size = Pt(9)
        run.font.name = 'Consolas'
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_shading(cell, "2D3748")
        
        row_i = 1
        if attrs:
            cell = t.rows[row_i].cells[0]
            for line in attrs.split('\n'):
                if cell.paragraphs[0].text == '':
                    p = cell.paragraphs[0]
                else:
                    p = cell.add_paragraph()
                run = p.add_run(f"  {line}")
                run.font.size = Pt(8)
                run.font.name = 'Consolas'
            set_cell_shading(cell, color)
            row_i += 1
        
        if methods:
            cell = t.rows[row_i].cells[0]
            for line in methods.split('\n'):
                if cell.paragraphs[0].text == '':
                    p = cell.paragraphs[0]
                else:
                    p = cell.add_paragraph()
                run = p.add_run(f"  {line}")
                run.font.size = Pt(8)
                run.font.name = 'Consolas'
                run.font.color.rgb = RGBColor(0x27, 0x5E, 0xB5)
            set_cell_shading(cell, "FFFDE7")
        
        # Spacing
        sp = doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(4)
    
    # Relationships
    left_text(doc, "Class Relationships:", size=12, bold=True)
    rels = [
        "InfraGraph  *--  InfraNode  (composition: nodes[])",
        "InfraGraph  *--  InfraEdge  (composition: edges[])",
        "InfraEdge  -->  InfraNode  (from / to references)",
        "GraphStateService  -->  HistoryService  (uses)",
        "GraphStateService  -->  ValidationService  (triggers)",
        "GraphStateService  -->  TerraformGeneratorService  (triggers)",
        "TerraformGeneratorService  -->  GraphEngineService  (topological sort)",
        "TerraformGeneratorService  -->  PluginRegistryService  (gets plugins)",
        "PluginRegistryService  o--  ResourcePlugin  (manages 66 plugins)",
    ]
    for r in rels:
        add_bullet(doc, r, size=9)
    
    doc.add_paragraph()
    add_figure_caption(doc, fig_num, "Class Diagram - Core Classes and Relationships")
    return fig_num + 1

def draw_object_diagram(doc, fig_num):
    """Draw concrete object instances."""
    objects = [
        ("production-vpc : InfraNode", [
            "id = 'node-vpc-1'",
            "kind = 'google_compute_network'",
            "name = 'production-vpc'",
            "properties.autoCreateSubnetworks = false",
            "properties.routingMode = 'REGIONAL'",
            "position = {x: 200, y: 100}"
        ], "E8F0FE"),
        ("app-subnet : InfraNode", [
            "id = 'node-subnet-1'",
            "kind = 'google_compute_subnetwork'",
            "name = 'app-subnet'",
            "properties.ipCidrRange = '10.0.1.0/24'",
            "properties.region = 'us-central1'",
            "position = {x: 200, y: 250}"
        ], "E8F5E9"),
        ("allow-http : InfraNode", [
            "id = 'node-fw-1'",
            "kind = 'google_compute_firewall'",
            "name = 'allow-http'",
            "properties.direction = 'INGRESS'",
            "properties.sourceRanges = ['0.0.0.0/0']",
            "properties.allowed = [{protocol:'tcp', ports:['80','443']}]"
        ], "FFF3E0"),
        ("web-server : InfraNode", [
            "id = 'node-vm-1'",
            "kind = 'google_compute_instance'",
            "name = 'web-server-1'",
            "properties.machineType = 'e2-medium'",
            "properties.zone = 'us-central1-a'",
            "properties.bootDiskImage = 'debian-12'"
        ], "FCE4EC"),
    ]
    
    # 2x2 grid
    t = doc.add_table(rows=2, cols=2)
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for idx, (name, attrs, color) in enumerate(objects):
        r, c = divmod(idx, 2)
        cell = t.rows[r].cells[c]
        
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(name)
        run.bold = True
        run.underline = True
        run.font.size = Pt(9)
        run.font.name = 'Consolas'
        
        p2 = cell.add_paragraph()
        run2 = p2.add_run("\u2500" * 28)
        run2.font.size = Pt(6)
        run2.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
        
        for attr in attrs:
            p3 = cell.add_paragraph()
            run3 = p3.add_run(attr)
            run3.font.size = Pt(7)
            run3.font.name = 'Consolas'
            p3.paragraph_format.space_after = Pt(0)
        
        set_cell_shading(cell, color)
    
    doc.add_paragraph()
    
    # Edge instances
    left_text(doc, "Edge Instances:", size=11, bold=True)
    edges = [
        "edge-1: app-subnet --[network_attachment]--> production-vpc",
        "edge-2: allow-http --[network_attachment]--> production-vpc",
        "edge-3: web-server --[network_attachment]--> app-subnet",
    ]
    for e in edges:
        add_bullet(doc, e, size=9)
    
    doc.add_paragraph()
    
    # Generated Terraform
    left_text(doc, "Generated Terraform References:", size=11, bold=True)
    add_code_block(doc, '''resource "google_compute_subnetwork" "app_subnet" {
  network = google_compute_network.production_vpc.id  # resolved from edge-1
}
resource "google_compute_firewall" "allow_http" {
  network = google_compute_network.production_vpc.id  # resolved from edge-2
}
resource "google_compute_instance" "web_server_1" {
  subnetwork = google_compute_subnetwork.app_subnet.id  # resolved from edge-3
}''')
    
    add_figure_caption(doc, fig_num, "Object Diagram - VPC + Subnet + Firewall + VM Instance")
    return fig_num + 1

def draw_sequence_diagram(doc, fig_num):
    """Draw sequence diagram as numbered steps table."""
    steps = [
        ("1", "User", "Palette", "Drags 'Compute Instance' onto Canvas"),
        ("2", "Palette", "GraphStateService", "addNode('google_compute_instance', {x:300, y:200})"),
        ("3", "GraphStateService", "PluginRegistryService", "getPlugin('google_compute_instance')"),
        ("4", "PluginRegistryService", "GraphStateService", "Returns plugin (schema + defaults)"),
        ("5", "GraphStateService", "Internal", "Creates InfraNode with plugin.defaults()"),
        ("6", "GraphStateService", "HistoryService", "pushState(currentGraph, 'Add Node')"),
        ("7", "GraphStateService", "graph signal", "Updates signal (adds node to nodes[])"),
        ("8", "graph signal", "CanvasComponent", "Signal triggers SVG re-render"),
        ("9", "Canvas", "SVG DOM", "Renders new node card with icon + name"),
        ("10", "GraphStateService", "ValidationService", "validateAll(graph)"),
        ("11", "ValidationService", "PluginRegistry", "getPlugin(kind) for each node"),
        ("12", "ValidationService", "plugin", "Runs plugin.validate() per node"),
        ("13", "ValidationService", "GraphStateService", "Returns Diagnostic[] results"),
        ("14", "GraphStateService", "diagnostics signal", "Updates diagnostics signal"),
        ("15", "diagnostics signal", "DiagnosticsComponent", "Re-renders diagnostic list"),
        ("16", "GraphStateService", "TerraformGenerator", "generate(graph, projectId, region)"),
        ("17", "TerraformGenerator", "GraphEngineService", "topologicalSort(graph) - Kahn's algo"),
        ("18", "TerraformGenerator", "plugins", "plugin.toTerraform(node, ctx) per node"),
        ("19", "TerraformGenerator", "GraphStateService", "Returns GeneratedFile[] (main.tf etc.)"),
        ("20", "generatedFiles signal", "CodePreviewComponent", "Re-renders tabbed HCL view"),
        ("21", "GraphStateService", "StorageService", "save(projectData) to LocalStorage"),
    ]
    
    add_table_styled(doc,
        ["#", "From", "To", "Action / Message"],
        steps,
        [0.3, 1.2, 1.2, 3.2]
    )
    add_figure_caption(doc, fig_num, "Sequence Diagram - Add Resource and Generate Terraform")
    return fig_num + 1

def draw_activity_diagram(doc, fig_num):
    """Draw activity diagram as flowchart."""
    flow = [
        ("\u25CF START", "2D3748", True),
        ("\u2193", "FFFFFF", False),
        ("Open CloudCanvas-TF in Browser", "E8F0FE", False),
        ("\u2193", "FFFFFF", False),
        ("\u25C7 Existing Project?", "FFF3E0", True),
        ("  YES \u2192 Import / Load from LocalStorage", "E8F5E9", False),
        ("  NO  \u2192 Start with Empty Canvas", "E8F5E9", False),
        ("\u2193", "FFFFFF", False),
        ("DESIGN PHASE (Iterative Loop)", "E8F0FE", True),
        ("  Step 1: Drag Resource from Palette to Canvas", "F0F4FF", False),
        ("  Step 2: Configure Properties in Inspector", "F0F4FF", False),
        ("  \u25C7 Connect to Other Resources?", "FFF3E0", True),
        ("    YES \u2192 Draw Edge & Select Relationship Type", "E8F5E9", False),
        ("  \u25C7 Add More Resources?", "FFF3E0", True),
        ("    YES \u2192 Loop back to Step 1", "FFF3E0", False),
        ("\u2193", "FFFFFF", False),
        ("Auto-Validation Runs (per-node + cross-cutting)", "FCE4EC", False),
        ("\u25C7 Errors Found?", "FFF3E0", True),
        ("  YES \u2192 Review Diagnostics & Fix \u2192 Loop back", "FCE4EC", False),
        ("\u2193", "FFFFFF", False),
        ("Terraform Code Generated Automatically", "C6F6D5", False),
        ("Review Code in Code Preview Panel", "C6F6D5", False),
        ("\u25C7 Satisfied with Design?", "FFF3E0", True),
        ("  NO  \u2192 Return to Design Phase", "FFF3E0", False),
        ("\u2193", "FFFFFF", False),
        ("Export as Terraform ZIP or JSON Project File", "E8F0FE", False),
        ("\u2193", "FFFFFF", False),
        ("\u25C9 END", "2D3748", True),
    ]
    
    t = doc.add_table(rows=len(flow), cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    for i, (text, color, is_bold) in enumerate(flow):
        cell = t.rows[i].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(text)
        run.bold = is_bold
        run.font.size = Pt(10)
        run.font.name = 'Times New Roman'
        if color in ("2D3748",):
            run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_shading(cell, color)
    
    doc.add_paragraph()
    add_figure_caption(doc, fig_num, "Activity Diagram - Infrastructure Design Workflow")
    return fig_num + 1

def draw_component_diagram(doc, fig_num):
    """Draw component diagram."""
    layers = [
        ("UI Components", [
            ("AppComponent", "Shell layout + panel orchestration"),
            ("TopBarComponent", "Project name, undo/redo, export menu"),
            ("CanvasComponent", "SVG canvas: pan/zoom, drag-drop, node/edge render"),
            ("PaletteComponent", "Resource catalog: search, 13 categories, drag-to-add"),
            ("InspectorComponent", "Dynamic property forms from plugin JsonSchema"),
            ("DiagnosticsComponent", "Error/warning/info display, click-to-select"),
            ("CodePreviewComponent", "Tabbed Terraform HCL viewer with syntax highlight"),
        ], "E8F0FE", "2B6CB0"),
        ("Core Services", [
            ("GraphStateService", "Central state: graph, selection, diagnostics signals"),
            ("HistoryService", "Undo/redo stack with graph snapshots"),
            ("ValidationService", "Per-node + cross-cutting validation"),
            ("TerraformGeneratorService", "Graph-to-HCL with topological ordering"),
            ("GraphEngineService", "Adjacency maps, cycle detection, Kahn's sort"),
        ], "FED7D7", "C53030"),
        ("Infrastructure", [
            ("PluginRegistryService", "Registers + lookups for 66 ResourcePlugin instances"),
            ("StorageService", "LocalStorage read/write for ProjectData"),
            ("ExportService", "JSON blob + ZIP archive generation"),
        ], "FEFCBF", "975A16"),
        ("Plugin Layer", [
            ("66 ResourcePlugins", "13 categories: Compute(7), Network(12), LB(11), Storage(2), K8s(2), DB(7), Serverless(4), Msg(3), Analytics(5), AI(2), Security(5), DevOps(2), Mon(4)"),
        ], "C6F6D5", "276749"),
    ]
    
    for layer_name, components, bg, header in layers:
        ht = doc.add_table(rows=1, cols=1)
        ht.alignment = WD_TABLE_ALIGNMENT.CENTER
        hc = ht.rows[0].cells[0]
        p = hc.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(layer_name)
        r.bold = True
        r.font.size = Pt(11)
        r.font.name = 'Times New Roman'
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        set_cell_shading(hc, header)
        
        ct = doc.add_table(rows=len(components), cols=2)
        ct.style = 'Table Grid'
        ct.alignment = WD_TABLE_ALIGNMENT.CENTER
        for j, (comp, desc) in enumerate(components):
            c1 = ct.rows[j].cells[0]
            c2 = ct.rows[j].cells[1]
            p1 = c1.paragraphs[0]
            r1 = p1.add_run(comp)
            r1.bold = True
            r1.font.size = Pt(9)
            r1.font.name = 'Consolas'
            p2 = c2.paragraphs[0]
            r2 = p2.add_run(desc)
            r2.font.size = Pt(8)
            r2.font.name = 'Times New Roman'
            set_cell_shading(c1, bg)
        
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run("\u25BC")
        r.font.size = Pt(10)
        r.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
    
    add_figure_caption(doc, fig_num, "Component Diagram - Angular Architecture")
    return fig_num + 1

def draw_deployment_diagram(doc, fig_num):
    """Draw deployment diagram."""
    nodes = [
        ("Developer Machine", "Node.js 24.13.1\nAngular CLI 21.1.4\nTypeScript 5.9.3\nnpm", "E8F0FE"),
        ("Build Pipeline", "ng build --prod\nAOT Compilation\nTree Shaking\nBundle Optimization", "FFF3E0"),
        ("Build Output", "dist/cloudcanvas-tf/\nindex.html\nmain.js (420KB / 91KB gzip)\nstyles.css (19KB / 1.6KB gzip)\nTotal: 440KB / 93KB gzip", "C6F6D5"),
        ("Static Host / CDN", "Firebase Hosting\nNetlify / Vercel\nGCS Bucket\nGitHub Pages\nAny HTTP Server", "FEFCBF"),
        ("User's Browser", "Chrome / Firefox / Edge / Safari\n\nAngular Runtime (client-side)\nAll logic runs in browser\nLocalStorage for persistence\n\nNO backend API required\nNO database required\nNO authentication required", "FED7D7"),
    ]
    
    for i, (name, details, color) in enumerate(nodes):
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = t.rows[0].cells[0]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(name)
        r.bold = True
        r.font.size = Pt(12)
        r.font.name = 'Times New Roman'
        
        p2 = cell.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r2 = p2.add_run(details)
        r2.font.size = Pt(9)
        r2.font.name = 'Consolas'
        
        set_cell_shading(cell, color)
        add_cell_borders(cell, "718096", "6")
        
        if i < len(nodes) - 1:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run("\u25BC")
            r.font.size = Pt(14)
            r.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
    
    doc.add_paragraph()
    add_figure_caption(doc, fig_num, "Deployment Diagram - Fully Client-Side Architecture")
    return fig_num + 1

def draw_ui_layout(doc, fig_num):
    """Draw UI layout diagram."""
    layout = """\u250C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510
\u2502  CloudCanvas-TF  \u2502  Project Name  \u2502  Search  \u2502 Undo Redo \u2502 Export  \u2502
\u251C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2524
\u2502          \u2502                                   \u2502                     \u2502
\u2502 PALETTE  \u2502         SVG CANVAS                \u2502    INSPECTOR        \u2502
\u2502          \u2502                                   \u2502                     \u2502
\u2502 >Compute \u2502    [VPC] --------> [Subnet]       \u2502  Node: web-server   \u2502
\u2502  * VM    \u2502                      |            \u2502  Kind: compute-inst \u2502
\u2502  * Disk  \u2502                 [VM Instance]     \u2502  Machine: e2-medium \u2502
\u2502 >Network \u2502                                   \u2502  Zone: us-central1  \u2502
\u2502  * VPC   \u2502         <- Pan    Zoom ->         \u2502  Boot: debian-12    \u2502
\u2502 >Storage \u2502                                   \u2502                     \u2502
\u2502 [Search] \u2502                                   \u2502                     \u2502
\u251C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2534\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2534\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2524
\u2502 DIAGNOSTICS              \u2502  CODE PREVIEW (Terraform)          \u2502
\u2502 [!] Missing boot disk    \u2502  [main.tf] [vars.tf] [provider.tf] \u2502
\u2502 [w] Wide source range    \u2502  resource "google_compute_inst..." \u2502
\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2534\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518"""
    add_code_block(doc, layout)
    add_figure_caption(doc, fig_num, "User Interface Layout - Main Application View")
    return fig_num + 1


# ── Parse markdown content (text portions only, skip mermaid) ──

def parse_md_content(doc, md_text):
    """Parse markdown and write to docx, skipping mermaid blocks."""
    lines = md_text.split('\n')
    in_code = False
    code_lang = ""
    code_lines = []
    in_table = False
    table_headers = []
    table_rows = []
    
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # Code fences
        if line.strip().startswith('```'):
            if in_code:
                if code_lang != 'mermaid':
                    add_code_block(doc, '\n'.join(code_lines))
                in_code = False
                code_lines = []
                code_lang = ""
            else:
                in_code = True
                code_lang = line.strip().replace('```', '').strip()
                code_lines = []
            i += 1
            continue
        
        if in_code:
            code_lines.append(line)
            i += 1
            continue
        
        # Tables
        if '|' in line and line.strip().startswith('|'):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            if cells and all(c.replace('-', '').replace(':', '').strip() == '' for c in cells):
                i += 1
                continue
            if not in_table:
                in_table = True
                table_headers = cells
                table_rows = []
            else:
                table_rows.append(cells)
            i += 1
            if i >= len(lines) or '|' not in lines[i] or not lines[i].strip().startswith('|'):
                if table_headers and table_rows:
                    add_table_styled(doc, table_headers, table_rows)
                in_table = False
                table_headers = []
                table_rows = []
            continue
        
        # Headings
        if line.startswith('# ') and not line.startswith('# Chapter'):
            add_heading_styled(doc, line[2:].strip(), level=1)
            i += 1; continue
        if line.startswith('# Chapter'):
            add_heading_styled(doc, line[2:].strip(), level=1)
            i += 1; continue
        if line.startswith('## '):
            add_heading_styled(doc, line[3:].strip(), level=2)
            i += 1; continue
        if line.startswith('### '):
            add_heading_styled(doc, line[4:].strip(), level=3)
            i += 1; continue
        if line.startswith('#### '):
            add_heading_styled(doc, line[5:].strip(), level=4)
            i += 1; continue
        
        # HR
        if line.strip() in ('---', '***', '___'):
            p = doc.add_paragraph()
            pPr = p._p.get_or_add_pPr()
            borders = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="1" w:color="CBD5E0"/></w:pBdr>')
            pPr.append(borders)
            i += 1; continue
        
        # Empty
        if line.strip() == '':
            i += 1; continue
        
        # Bullets
        stripped = line.strip()
        if stripped.startswith('- ') or stripped.startswith('* '):
            add_bullet(doc, stripped[2:], size=11)
            i += 1; continue
        
        # Numbered
        m = re.match(r'^(\d+)\.\s+(.+)', stripped)
        if m:
            add_numbered(doc, m.group(2), int(m.group(1)), size=11)
            i += 1; continue
        
        # Regular paragraph
        justified_text(doc, stripped, size=11)
        i += 1


# ── MAIN DOCUMENT ──

def build():
    doc = Document()
    
    # Page setup (match reference: ~7.5" x 10.6")
    section = doc.sections[0]
    section.page_width = Inches(8.27)  # A4
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.5)
    section.left_margin = Inches(0.85)
    section.right_margin = Inches(0.7)
    
    # Default font
    style = doc.styles['Normal']
    style.font.name = 'Times New Roman'
    style.font.size = Pt(12)
    
    # ═══════════════════════════════════════════════════════
    # TITLE PAGE (matching reference format)
    # ═══════════════════════════════════════════════════════
    
    centered_bold(doc, "Parvatibai Genba Moze College of Engineering", 20)
    centered_bold(doc, "(Affiliated To SPPU, Pune)", 16)
    centered_bold(doc, "F.Y. 2025-2026", 14)
    centered_bold(doc, "Semester \u2013 I", 14)
    
    doc.add_paragraph()
    
    centered_bold(doc, "Mini Project Report", 18)
    centered_normal(doc, "On", 18)
    centered_bold(doc, "CLOUDCANVAS-TF", 18, RGBColor(0x63, 0x66, 0xF1))
    centered_normal(doc, "Visual GCP Infrastructure Designer with Terraform Code Generation", 14)
    
    doc.add_paragraph()
    
    centered_normal(doc, "Master of Computer Applications (MCA)", 16)
    centered_normal(doc, "Under the (Faculty of Engineering)", 16)
    centered_normal(doc, "Submitted to", 16)
    centered_bold(doc, "PGMOZE COLLEGE OF ENGINEERING", 16)
    
    doc.add_paragraph()
    
    centered_normal(doc, "Submitted by", 16)
    centered_bold(doc, "ANKIT KUMAR", 16)
    centered_bold(doc, "AMAN KUMAR", 16)
    
    doc.add_paragraph()
    
    centered_bold(doc, "Department of MCA", 14)
    centered_bold(doc, "PGMOZE COLLEGE OF ENGINEERING", 14)
    centered_bold(doc, "Wagholi, Pune - 412207", 14)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # SECOND TITLE PAGE (matching reference A-page)
    # ═══════════════════════════════════════════════════════
    
    doc.add_paragraph()
    centered_bold(doc, "A", 22)
    centered_bold(doc, "MINI PROJECT REPORT ON", 22)
    centered_bold(doc, '\u201CCLOUDCANVAS-TF\u201D', 22, RGBColor(0x63, 0x66, 0xF1))
    centered_normal(doc, "BY", 16)
    doc.add_paragraph()
    centered_bold(doc, "ANKIT KUMAR (MCA-103)", 16)
    centered_bold(doc, "AMAN KUMAR (MCA-102)", 16)
    doc.add_paragraph()
    centered_bold(doc, "Master of Computer Applications (MCA)", 16)
    centered_bold(doc, "Under the", 16)
    centered_bold(doc, "(Faculty of Engineering)", 16)
    doc.add_paragraph()
    centered_bold(doc, "S.Y. 2025-2026", 14)
    centered_bold(doc, "Semester \u2013 I", 14)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # DECLARATION
    # ═══════════════════════════════════════════════════════
    
    centered_bold(doc, "DECLARATION", 22)
    doc.add_paragraph()
    
    justified_text(doc, 
        'We hereby declare that the project entitled \u2013 \u201CCLOUDCANVAS-TF: Visual GCP Infrastructure Designer '
        'with Terraform Code Generation\u201D which is being submitted as Mini-Project 1st Semester (MCA) at '
        'Parvatibai Genba Moze College of Engineering, Wagholi, Pune has been carried out by us under the '
        'guidance of Prof. SWATI ANDHALE, Department of MCA. This work has not been submitted to any other '
        'University or Institute for the award of any degree or diploma.', size=14)
    
    doc.add_paragraph()
    doc.add_paragraph()
    
    left_text(doc, "Date:\t\t\t\tYour Sincerely", 14)
    left_text(doc, "Place: Pune", 14)
    doc.add_paragraph()
    left_text(doc, "\t\t\t\tAnkit Kumar", 14, bold=True)
    left_text(doc, "\t\t\t\tAman Kumar", 14, bold=True)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CERTIFICATE
    # ═══════════════════════════════════════════════════════
    
    left_text(doc, "Ref:- PGMOZE/MCA/MINI-PROJ/2025-26/\t\tDate:", 14)
    doc.add_paragraph()
    doc.add_paragraph()
    
    centered_bold(doc, "CERTIFICATE", 20)
    doc.add_paragraph()
    
    justified_text(doc,
        'This is to certify that the mini-project entitled \u201CCloudCanvas-TF: Visual GCP Infrastructure Designer '
        'with Terraform Code Generation\u201D is a Bonafide work carried out under the guidance of Prof. SWATI ANDHALE '
        'by the following students of MCA (Semester I) at Parvatibai Genba Moze College of Engineering, Wagholi, '
        'Pune during the academic year 2025-2026.', size=14)
    
    doc.add_paragraph()
    
    add_table_styled(doc, ["Sr. No.", "Name", "Roll No."],
        [("1", "Ankit Kumar", "MCA-103"), ("2", "Aman Kumar", "MCA-102")])
    
    doc.add_paragraph()
    doc.add_paragraph()
    
    centered_normal(doc, "Internal Guide\t\t\tPrincipal\t\t\tHead of The Department", 14)
    doc.add_paragraph()
    doc.add_paragraph()
    left_text(doc, "Internal Examiner 1:", 14)
    left_text(doc, "Internal Examiner 2:", 14)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # ACKNOWLEDGEMENT
    # ═══════════════════════════════════════════════════════
    
    centered_bold(doc, "Acknowledgement", 28)
    doc.add_paragraph()
    
    justified_text(doc,
        'I offer my special thanks to my project Guide Prof. SWATI ANDHALE, Department of MCA, Parvatibai '
        'Genba Moze College of Engineering, Wagholi, Pune for her valuable guidance and encouragement throughout '
        'the project.', size=14)
    
    justified_text(doc,
        'Also, I would like to thank the Head of Department MCA, who gave me the opportunity to do this project '
        'at an extreme organizational level. I am grateful for the resources and environment provided.', size=14)
    
    doc.add_paragraph()
    left_text(doc, "Thank You", 14)
    doc.add_paragraph()
    doc.add_paragraph()
    left_text(doc, "Date:", 14)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # TABLE OF CONTENTS
    # ═══════════════════════════════════════════════════════
    
    centered_bold(doc, "Contents", 18)
    doc.add_paragraph()
    
    toc = [
        ("1", "Chapter 1: Introduction", ""),
        ("1.1", "  Company Profile", ""),
        ("1.2", "  Existing System and Need for System", ""),
        ("1.3", "  Scope of Work", ""),
        ("1.4", "  Operating Environment - Hardware and Software", ""),
        ("1.5", "  Detailed Description of Technology Used", ""),
        ("2", "Chapter 2: Proposed System", ""),
        ("2.1", "  Proposed System", ""),
        ("2.2", "  Objective System", ""),
        ("2.3", "  User Requirement", ""),
        ("3", "Chapter 3: Analysis and Design", ""),
        ("3.1", "  Entity Relationship Diagram (ERD)", ""),
        ("3.2", "  Module Hierarchy Diagram", ""),
        ("3.3", "  Use Case Diagram", ""),
        ("3.4", "  Class Diagram", ""),
        ("3.5", "  Object Diagram", ""),
        ("3.6", "  Sequence Diagram", ""),
        ("3.7", "  Activity Diagram", ""),
        ("3.8", "  Component Diagram", ""),
        ("3.9", "  Deployment Diagram", ""),
        ("3.10", "  Module Specification", ""),
        ("3.11", "  User Interface Diagram", ""),
        ("3.12", "  Table Specification", ""),
        ("3.13", "  Test Procedure and Implementation", ""),
        ("4", "Chapter 4: User Manual", ""),
        ("5", "Drawbacks and Limitations", ""),
        ("6", "Proposed Enhancements", ""),
        ("7", "Conclusion", ""),
        ("8", "Bibliography", ""),
        ("9", "Annexure 1: User Interface Screens", ""),
        ("10", "Annexure 2: Output Reports with Data", ""),
        ("11", "Annexure 3: Sample Program Code", ""),
    ]
    
    add_table_styled(doc, ["Sr. No", "Contents", ""],
        [(t[0], t[1], t[2]) for t in toc],
        [0.7, 4.8, 0.3])
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 1: INTRODUCTION
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-1-introduction.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 2: PROPOSED SYSTEM
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-2-proposed-system.md")
    # Remove mermaid blocks before parsing
    md_clean = re.sub(r'```mermaid.*?```', '', md, flags=re.DOTALL)
    parse_md_content(doc, md_clean)
    
    # Insert architecture diagram
    fig_num = 1
    add_heading_styled(doc, "System Architecture Diagram", level=3)
    fig_num = draw_module_hierarchy(doc, fig_num)
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 3: ANALYSIS AND DESIGN
    # ═══════════════════════════════════════════════════════
    
    add_heading_styled(doc, "Chapter 3: Analysis and Design", level=1)
    doc.add_paragraph()
    
    md = read_md("chapter-3-analysis-and-design.md")
    
    # 3.1 ERD
    add_heading_styled(doc, "3.1 Entity Relationship Diagram (ERD)", level=2)
    justified_text(doc, "The following ERD captures the core data model of CloudCanvas-TF, illustrating the relationships between projects, graphs, nodes, edges, plugins, and generated artifacts.", size=11)
    fig_num = draw_erd(doc, fig_num)
    
    # Extract and add entity descriptions table
    entity_match = re.search(r'### Entity Descriptions\n\n(.+?)\n\n---', md, re.DOTALL)
    if entity_match:
        add_heading_styled(doc, "Entity Descriptions", level=3)
        parse_md_content(doc, entity_match.group(1))
    
    doc.add_page_break()
    
    # 3.2 Module Hierarchy
    add_heading_styled(doc, "3.2 Module Hierarchy Diagram", level=2)
    justified_text(doc, "The application follows a flat, standalone-component architecture (Angular 21). The hierarchy below shows the component tree and service dependency layers.", size=11)
    fig_num = draw_module_hierarchy(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.3 Use Case
    add_heading_styled(doc, "3.3 Use Case Diagram", level=2)
    fig_num = draw_use_case(doc, fig_num)
    
    # Use case descriptions
    uc_match = re.search(r'### Use Case Descriptions\n\n(.+?)\n\n---', md, re.DOTALL)
    if uc_match:
        add_heading_styled(doc, "Use Case Descriptions", level=3)
        parse_md_content(doc, uc_match.group(1))
    
    doc.add_page_break()
    
    # 3.4 Class Diagram
    add_heading_styled(doc, "3.4 Class Diagram", level=2)
    fig_num = draw_class_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.5 Object Diagram
    add_heading_styled(doc, "3.5 Object Diagram", level=2)
    justified_text(doc, "The following object diagram shows a concrete example: a VPC network with a subnet, a firewall rule, and a VM instance, with actual property values.", size=11)
    fig_num = draw_object_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.6 Sequence Diagram
    add_heading_styled(doc, "3.6 Sequence Diagram", level=2)
    justified_text(doc, "Scenario: User drags a Compute Instance from the Palette onto the Canvas, triggering automatic validation and Terraform code generation.", size=11)
    fig_num = draw_sequence_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.7 Activity Diagram
    add_heading_styled(doc, "3.7 Activity Diagram", level=2)
    justified_text(doc, "The activity diagram below illustrates the end-to-end workflow from opening the application to exporting Terraform files.", size=11)
    fig_num = draw_activity_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.8 Component Diagram
    add_heading_styled(doc, "3.8 Component Diagram", level=2)
    fig_num = draw_component_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.9 Deployment Diagram
    add_heading_styled(doc, "3.9 Deployment Diagram", level=2)
    justified_text(doc, "CloudCanvas-TF is a fully client-side application. There is no backend server, API, or database. All computation runs entirely within the user's browser.", size=11)
    fig_num = draw_deployment_diagram(doc, fig_num)
    
    doc.add_page_break()
    
    # 3.10 Module Specification
    mod_match = re.search(r'## 3\.10 Module Specification\n(.+?)## 3\.11', md, re.DOTALL)
    if mod_match:
        add_heading_styled(doc, "3.10 Module Specification", level=2)
        parse_md_content(doc, mod_match.group(1))
    
    doc.add_page_break()
    
    # 3.11 UI Diagram
    add_heading_styled(doc, "3.11 User Interface Diagram", level=2)
    fig_num = draw_ui_layout(doc, fig_num)
    
    # Panel descriptions
    panel_match = re.search(r'### Panel Descriptions\n(.+?)## 3\.12', md, re.DOTALL)
    if panel_match:
        add_heading_styled(doc, "Panel Descriptions", level=3)
        parse_md_content(doc, panel_match.group(1))
    
    doc.add_page_break()
    
    # 3.12 Table Specification
    table_match = re.search(r'## 3\.12 Table Specification\n(.+?)## 3\.13', md, re.DOTALL)
    if table_match:
        add_heading_styled(doc, "3.12 Table Specification", level=2)
        parse_md_content(doc, table_match.group(1))
    
    doc.add_page_break()
    
    # 3.13 Test Procedure
    test_match = re.search(r'## 3\.13 Test Procedure.+', md, re.DOTALL)
    if test_match:
        text = re.sub(r'```mermaid.*?```', '', test_match.group(0), flags=re.DOTALL)
        add_heading_styled(doc, "3.13 Test Procedure and Implementation", level=2)
        parse_md_content(doc, text.replace('## 3.13 Test Procedure and Implementation\n', ''))
    
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 4: USER MANUAL
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-4-user-manual.md")
    md_clean = re.sub(r'```mermaid.*?```', '', md, flags=re.DOTALL)
    parse_md_content(doc, md_clean)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 5: DRAWBACKS
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-5-drawbacks-and-limitations.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 6: ENHANCEMENTS
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-6-proposed-enhancements.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 7: CONCLUSION
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-7-conclusion.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # CHAPTER 8: BIBLIOGRAPHY
    # ═══════════════════════════════════════════════════════
    
    md = read_md("chapter-8-bibliography.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    # ═══════════════════════════════════════════════════════
    # ANNEXURES
    # ═══════════════════════════════════════════════════════
    
    md = read_md("annexure-1-ui-screens.md")
    md_clean = re.sub(r'```mermaid.*?```', '', md, flags=re.DOTALL)
    parse_md_content(doc, md_clean)
    doc.add_page_break()
    
    md = read_md("annexure-2-output-reports.md")
    parse_md_content(doc, md)
    doc.add_page_break()
    
    md = read_md("annexure-3-sample-code.md")
    parse_md_content(doc, md)
    
    # ═══════════════════════════════════════════════════════
    # SAVE
    # ═══════════════════════════════════════════════════════
    
    output = os.path.join(OUT_DIR, "CloudCanvas-TF_Project_Report.docx")
    doc.save(output)
    print(f"Report saved: {output}")
    print(f"Total figures: {fig_num - 1}")


if __name__ == '__main__':
    build()
