"""
Build CloudCanvas-TF Presentation matching reference PPT format.
"""
import os, sys
sys.stdout.reconfigure(encoding='utf-8')

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.dml.color import RGBColor

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

def add_textbox(slide, left, top, width, height, text, font_size=18, bold=False, 
                alignment=PP_ALIGN.LEFT, color=None, font_name='Calibri'):
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.alignment = alignment
    p.font.size = Pt(font_size)
    p.font.bold = bold
    p.font.name = font_name
    if color:
        p.font.color.rgb = color
    return tf

def add_multi_text(slide, left, top, width, height, lines, default_size=16, 
                   default_bold=False, alignment=PP_ALIGN.LEFT, font_name='Calibri'):
    """Add textbox with multiple lines. lines = [(text, size, bold, color), ...]"""
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    
    for i, line_data in enumerate(lines):
        text = line_data[0]
        size = line_data[1] if len(line_data) > 1 else default_size
        bold = line_data[2] if len(line_data) > 2 else default_bold
        color = line_data[3] if len(line_data) > 3 else None
        
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        
        p.text = text
        p.alignment = alignment
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.name = font_name
        if color:
            p.font.color.rgb = color
    
    return tf

def add_table_slide(prs, title, headers, rows, subtitle=None):
    """Add a slide with a data table."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])  # blank
    
    # Title
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(9), Inches(0.6),
                title, font_size=24, bold=True, alignment=PP_ALIGN.CENTER,
                color=RGBColor(0x1A, 0x20, 0x2C))
    
    if subtitle:
        add_textbox(slide, Inches(0.5), Inches(0.7), Inches(9), Inches(0.4),
                    subtitle, font_size=14, alignment=PP_ALIGN.CENTER,
                    color=RGBColor(0x71, 0x80, 0x96))
    
    # Table
    n_rows = len(rows) + 1
    n_cols = len(headers)
    top = Inches(1.2) if subtitle else Inches(1.0)
    table_shape = slide.shapes.add_table(n_rows, n_cols, 
                                          Inches(0.3), top,
                                          Inches(9.4), Inches(5.5))
    table = table_shape.table
    
    # Header
    for i, h in enumerate(headers):
        cell = table.cell(0, i)
        cell.text = h
        p = cell.text_frame.paragraphs[0]
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        p.alignment = PP_ALIGN.CENTER
        cell.fill.solid()
        cell.fill.fore_color.rgb = RGBColor(0x2D, 0x37, 0x48)
    
    # Data
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.cell(ri + 1, ci)
            cell.text = str(val)
            p = cell.text_frame.paragraphs[0]
            p.font.size = Pt(10)
            p.font.name = 'Calibri'
            if ri % 2 == 1:
                cell.fill.solid()
                cell.fill.fore_color.rgb = RGBColor(0xF0, 0xF4, 0xFF)
    
    return slide

def build():
    prs = Presentation()
    prs.slide_width = Inches(13.33)
    prs.slide_height = Inches(7.5)
    
    # ═══ SLIDE 1: Title ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])  # blank
    
    add_multi_text(slide, Inches(1), Inches(0.3), Inches(11), Inches(1.5), [
        ("PARVATIBAI GENBA MOZE COLLEGE OF ENGINEERING, WAGHOLI, PUNE", 18, True),
        ("DEPARTMENT OF MCA", 16, True),
        ("ACADEMIC YEAR", 14, False),
        ("2025-2026", 14, True),
    ], alignment=PP_ALIGN.CENTER)
    
    # ═══ SLIDE 2: Project Title ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    
    add_multi_text(slide, Inches(0.5), Inches(0.3), Inches(12), Inches(7), [
        ("A PROJECT", 20, True),
        ("ON", 16, False),
        ("\u201CCLOUDCANVAS-TF\u201D", 28, True, RGBColor(0x63, 0x66, 0xF1)),
        ("Visual GCP Infrastructure Designer with Terraform Code Generation", 16, False, RGBColor(0x71, 0x80, 0x96)),
        ("", 12, False),
        ("SUBMITTED BY", 14, True),
        ("ANKIT KUMAR & AMAN KUMAR", 18, True),
        ("SEM I", 14, False),
        ("", 12, False),
        ("UNDER THE GUIDANCE OF", 14, True),
        ("PROF. SWATI ANDHALE", 16, True),
        ("(HEAD OF DEPARTMENT)", 12, False),
        ("DEPARTMENT OF MCA", 14, True),
        ("PARVATIBAI GENBA MOZE COLLEGE OF ENGINEERING, WAGHOLI, PUNE", 12, False),
        ("2025-2026", 12, True),
    ], alignment=PP_ALIGN.CENTER)
    
    # ═══ SLIDE 3: Team ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(2), Inches(0.3), Inches(9), Inches(0.5),
                "PROJECT TEAM", 24, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    # Team member boxes
    for i, (name, roll) in enumerate([("Ankit Kumar", "MCA-103"), ("Aman Kumar", "MCA-102")]):
        left = Inches(2.5 + i * 4)
        shape = slide.shapes.add_shape(1, left, Inches(2), Inches(3.5), Inches(3))  # rectangle
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(0xEB, 0xF4, 0xFF)
        shape.line.color.rgb = RGBColor(0x63, 0x66, 0xF1)
        shape.line.width = Pt(2)
        
        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = name
        p.font.size = Pt(20)
        p.font.bold = True
        p.alignment = PP_ALIGN.CENTER
        
        p2 = tf.add_paragraph()
        p2.text = roll
        p2.font.size = Pt(14)
        p2.alignment = PP_ALIGN.CENTER
        p2.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
    
    # ═══ SLIDE 4: What is CloudCanvas-TF? ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "What is CloudCanvas-TF?", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    add_multi_text(slide, Inches(0.8), Inches(1.0), Inches(11.5), Inches(6), [
        ("A browser-based visual infrastructure designer for Google Cloud Platform (GCP)", 18, False),
        ("", 12),
        ("KEY FEATURES:", 16, True, RGBColor(0x63, 0x66, 0xF1)),
        ("", 8),
        ("\u2022 Drag-and-drop 66 GCP resources across 13 service categories", 14),
        ("\u2022 Automatically generates production-ready Terraform HCL code", 14),
        ("\u2022 Real-time validation with actionable error diagnostics", 14),
        ("\u2022 Graph-based dependency management with topological sorting", 14),
        ("\u2022 Zero backend \u2014 runs entirely in the browser", 14),
        ("\u2022 Export as Terraform ZIP or JSON project file", 14),
        ("\u2022 Undo/Redo, Copy/Paste, Multi-select", 14),
        ("", 12),
        ("TECHNOLOGY STACK:", 16, True, RGBColor(0x63, 0x66, 0xF1)),
        ("Angular 21  |  TypeScript 5.9  |  SVG Canvas  |  SCSS  |  Vitest", 14, False, RGBColor(0x4A, 0x55, 0x68)),
    ])
    
    # ═══ SLIDE 5: Problem Statement ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "Problem Statement", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    add_multi_text(slide, Inches(0.8), Inches(1.0), Inches(5.5), Inches(6), [
        ("EXISTING APPROACHES:", 16, True, RGBColor(0xC5, 0x30, 0x30)),
        ("", 8),
        ("\u2022 Writing Terraform manually \u2014 error-prone, steep learning curve", 13),
        ("\u2022 GCP Console \u2014 no IaC output, not reproducible", 13),
        ("\u2022 Third-party tools (Brainboard, Spacelift) \u2014 expensive SaaS", 13),
        ("\u2022 Manual HCL leads to configuration drift & syntax errors", 13),
        ("\u2022 Missing dependency references between resources", 13),
    ])
    
    add_multi_text(slide, Inches(6.8), Inches(1.0), Inches(5.5), Inches(6), [
        ("OUR SOLUTION:", 16, True, RGBColor(0x27, 0x67, 0x49)),
        ("", 8),
        ("\u2714 Visual drag-and-drop canvas for GCP resources", 13),
        ("\u2714 Automatic Terraform code generation", 13),
        ("\u2714 Real-time validation catches errors instantly", 13),
        ("\u2714 Edge-based dependency references resolve automatically", 13),
        ("\u2714 Free, open-source, no vendor lock-in", 13),
        ("\u2714 Zero server \u2014 100% client-side", 13),
    ])
    
    # ═══ SLIDE 6: Architecture ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "System Architecture", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    layers = [
        ("UI Layer", "AppComponent | TopBar | Canvas | Palette | Inspector | Diagnostics | CodePreview", 
         RGBColor(0x2B, 0x6C, 0xB0), RGBColor(0xEB, 0xF4, 0xFF)),
        ("Core Services", "GraphStateService | HistoryService | ValidationService", 
         RGBColor(0xC5, 0x30, 0x30), RGBColor(0xFE, 0xD7, 0xD7)),
        ("Infrastructure", "TerraformGeneratorService | GraphEngineService | PluginRegistryService",
         RGBColor(0x97, 0x5A, 0x16), RGBColor(0xFE, 0xFC, 0xBF)),
        ("Plugin Layer", "66 ResourcePlugins across 13 GCP categories",
         RGBColor(0x27, 0x67, 0x49), RGBColor(0xC6, 0xF6, 0xD5)),
    ]
    
    for i, (name, desc, header_clr, bg_clr) in enumerate(layers):
        top = Inches(1.0 + i * 1.5)
        
        # Header bar
        shape = slide.shapes.add_shape(1, Inches(1), top, Inches(11), Inches(0.4))
        shape.fill.solid()
        shape.fill.fore_color.rgb = header_clr
        shape.line.fill.background()
        tf = shape.text_frame
        p = tf.paragraphs[0]
        p.text = name
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        p.alignment = PP_ALIGN.CENTER
        
        # Content bar
        shape2 = slide.shapes.add_shape(1, Inches(1), top + Inches(0.4), Inches(11), Inches(0.8))
        shape2.fill.solid()
        shape2.fill.fore_color.rgb = bg_clr
        shape2.line.color.rgb = header_clr
        shape2.line.width = Pt(1)
        tf2 = shape2.text_frame
        tf2.word_wrap = True
        p2 = tf2.paragraphs[0]
        p2.text = desc
        p2.font.size = Pt(12)
        p2.alignment = PP_ALIGN.CENTER
        p2.font.name = 'Consolas'
    
    # ═══ SLIDE 7: 13 Resource Categories ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "66 GCP Resources \u2014 13 Categories", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    categories = [
        ("Compute", "7", "VM, Disk, Image, Snapshot,\nTemplate, Group, Autoscaler"),
        ("Network", "12", "VPC, Subnet, Firewall, Router,\nNAT, VPN, Address, DNS..."),
        ("Load Balancing", "11", "Health Check, Backend, URL Map,\nHTTP/S Proxy, SSL, Forwarding..."),
        ("Storage", "2", "GCS Bucket, Filestore"),
        ("Kubernetes", "2", "GKE Cluster, Node Pool"),
        ("Database", "7", "Cloud SQL, Spanner, Firestore,\nBigtable, Redis, Memcached..."),
        ("Serverless", "4", "Cloud Functions, Cloud Run,\nApp Engine, Endpoints"),
        ("Messaging", "3", "Pub/Sub Topic, Subscription,\nCloud Tasks"),
        ("Analytics", "5", "BigQuery Dataset/Table,\nDataflow, Dataproc, Composer"),
        ("AI / ML", "2", "Vertex AI Endpoint,\nAI Notebook"),
        ("Security", "5", "Service Account, KMS Key Ring,\nCrypto Key, Secret, IAM"),
        ("DevOps", "2", "Cloud Build Trigger,\nArtifact Registry"),
        ("Monitoring", "4", "Alert Policy, Uptime Check,\nLog Metric, Dashboard"),
    ]
    
    for i, (cat, count, resources) in enumerate(categories):
        col = i % 4
        row = i // 4
        left = Inches(0.4 + col * 3.2)
        top = Inches(1.0 + row * 2.0)
        
        shape = slide.shapes.add_shape(1, left, top, Inches(3.0), Inches(1.8))
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(0xF0, 0xF4, 0xFF)
        shape.line.color.rgb = RGBColor(0x63, 0x66, 0xF1)
        shape.line.width = Pt(1)
        
        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = f"{cat} ({count})"
        p.font.size = Pt(12)
        p.font.bold = True
        p.alignment = PP_ALIGN.CENTER
        p.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
        
        p2 = tf.add_paragraph()
        p2.text = resources
        p2.font.size = Pt(9)
        p2.alignment = PP_ALIGN.CENTER
        p2.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        p2.font.name = 'Consolas'
    
    # ═══ SLIDE 8: Plugin Architecture ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "Plugin Architecture", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    add_multi_text(slide, Inches(0.5), Inches(1.0), Inches(6), Inches(6), [
        ("ResourcePlugin Interface:", 16, True, RGBColor(0x63, 0x66, 0xF1)),
        ("", 8),
        ("interface ResourcePlugin {", 12, False, RGBColor(0x6B, 0x21, 0xA8)),
        ("  kind: ResourceKind;", 12),
        ("  category: ResourceCategory;", 12),
        ("  displayName: string;", 12),
        ("  schema: JsonSchema;", 12),
        ("  defaults(): Record;", 12),
        ("  validate(node, ctx): Diagnostic[];", 12),
        ("  toTerraform(node, ctx): TerraformBlock[];", 12),
        ("  suggestEdges?(node, graph): EdgeSuggestion[];", 12),
        ("}", 12, False, RGBColor(0x6B, 0x21, 0xA8)),
    ], font_name='Consolas')
    
    add_multi_text(slide, Inches(6.8), Inches(1.0), Inches(6), Inches(6), [
        ("How It Works:", 16, True, RGBColor(0x63, 0x66, 0xF1)),
        ("", 8),
        ("1. Each GCP resource = 1 plugin file", 14),
        ("2. Plugin defines schema for property editing", 14),
        ("3. Plugin provides default values for new nodes", 14),
        ("4. Plugin validates configuration in real-time", 14),
        ("5. Plugin generates Terraform HCL blocks", 14),
        ("6. Plugin suggests edge connections", 14),
        ("", 12),
        ("17 Edge Relationship Types:", 14, True),
        ("depends_on, network_attachment, contains,", 11, False, RGBColor(0x71, 0x80, 0x96)),
        ("backend, url_map, ssl_certificate, bucket,", 11, False, RGBColor(0x71, 0x80, 0x96)),
        ("subscription, notification, scales...", 11, False, RGBColor(0x71, 0x80, 0x96)),
    ])
    
    # ═══ SLIDE 9: Demo - UI Layout ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "Application Interface", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    # Top bar
    shape = slide.shapes.add_shape(1, Inches(0.5), Inches(1.0), Inches(12), Inches(0.6))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0x2D, 0x37, 0x48)
    tf = shape.text_frame
    p = tf.paragraphs[0]
    p.text = "  CloudCanvas-TF  |  Project Name  |  Search  |  Undo  Redo  |  Export"
    p.font.size = Pt(12)
    p.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    p.font.name = 'Consolas'
    
    # Palette
    shape = slide.shapes.add_shape(1, Inches(0.5), Inches(1.7), Inches(2.2), Inches(4.5))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0xF7, 0xFA, 0xFC)
    shape.line.color.rgb = RGBColor(0xCB, 0xD5, 0xE0)
    tf = shape.text_frame
    tf.word_wrap = True
    for i, line in enumerate(["PALETTE", "", "> Compute (7)", "  VM Instance", "  Compute Disk",
                                "> Network (12)", "  VPC Network", "  Subnet",
                                "> Database (7)", "  Cloud SQL", "", "[Search...]"]):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(10)
        p.font.name = 'Consolas'
        if line.startswith(">"):
            p.font.bold = True
    
    # Canvas
    shape = slide.shapes.add_shape(1, Inches(2.8), Inches(1.7), Inches(6.5), Inches(4.5))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0x0F, 0x0F, 0x23)
    shape.line.color.rgb = RGBColor(0x63, 0x66, 0xF1)
    shape.line.width = Pt(2)
    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "SVG CANVAS"
    p.font.size = Pt(14)
    p.font.color.rgb = RGBColor(0x63, 0x66, 0xF1)
    p.font.bold = True
    p.alignment = PP_ALIGN.CENTER
    
    for line in ["", "[VPC Network] ---------> [Subnet]", "                            |",
                 "                     [VM Instance]", "",
                 "[Cloud SQL Instance] --> [SQL Database]", "",
                 "         Pan / Zoom / Drag & Drop"]:
        p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(11)
        p.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
        p.font.name = 'Consolas'
        p.alignment = PP_ALIGN.CENTER
    
    # Inspector
    shape = slide.shapes.add_shape(1, Inches(9.4), Inches(1.7), Inches(3.1), Inches(4.5))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0xF7, 0xFA, 0xFC)
    shape.line.color.rgb = RGBColor(0xCB, 0xD5, 0xE0)
    tf = shape.text_frame
    tf.word_wrap = True
    for i, line in enumerate(["INSPECTOR", "", "Node: web-server-1", "Kind: compute-instance", "",
                               "Machine Type:", "[e2-medium    v]", "",
                               "Zone:", "[us-central1-a ]", "",
                               "Boot Disk:", "[debian-12     ]"]):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(10)
        p.font.name = 'Consolas'
        if line in ("INSPECTOR",) or line.endswith(":"):
            p.font.bold = True
    
    # Bottom panels
    shape = slide.shapes.add_shape(1, Inches(0.5), Inches(6.3), Inches(5.5), Inches(1.0))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0xFE, 0xF2, 0xF2)
    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "DIAGNOSTICS"
    p.font.bold = True
    p.font.size = Pt(10)
    p2 = tf.add_paragraph()
    p2.text = "[ERR] Missing machine_type on web-server-1\n[WARN] Wide source range on allow-http"
    p2.font.size = Pt(9)
    p2.font.name = 'Consolas'
    
    shape = slide.shapes.add_shape(1, Inches(6.2), Inches(6.3), Inches(6.3), Inches(1.0))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(0xF0, 0xFF, 0xF4)
    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "CODE PREVIEW  [main.tf] [variables.tf]"
    p.font.bold = True
    p.font.size = Pt(10)
    p2 = tf.add_paragraph()
    p2.text = 'resource "google_compute_instance" "web_server" {\n  name = "web-server-1"\n  machine_type = "e2-medium"'
    p2.font.size = Pt(9)
    p2.font.name = 'Consolas'
    
    # ═══ SLIDE 10: Terraform Generation Flow ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "Terraform Code Generation Flow", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    flow_steps = [
        ("1. Visual Graph", "User designs infrastructure\non the SVG canvas", RGBColor(0xEB, 0xF4, 0xFF), RGBColor(0x2B, 0x6C, 0xB0)),
        ("2. Topological Sort", "Kahn's algorithm orders\nresources by dependencies", RGBColor(0xFE, 0xD7, 0xD7), RGBColor(0xC5, 0x30, 0x30)),
        ("3. Plugin Transform", "Each plugin's toTerraform()\ngenerates HCL blocks", RGBColor(0xFE, 0xFC, 0xBF), RGBColor(0x97, 0x5A, 0x16)),
        ("4. Edge Resolution", "Connected edges become\nTerraform references", RGBColor(0xC6, 0xF6, 0xD5), RGBColor(0x27, 0x67, 0x49)),
        ("5. HCL Serialization", "Blocks serialized to\nvalid .tf file syntax", RGBColor(0xE9, 0xD8, 0xFD), RGBColor(0x6B, 0x21, 0xA8)),
    ]
    
    for i, (title, desc, bg, border) in enumerate(flow_steps):
        left = Inches(0.3 + i * 2.6)
        
        shape = slide.shapes.add_shape(1, left, Inches(1.5), Inches(2.4), Inches(2.0))
        shape.fill.solid()
        shape.fill.fore_color.rgb = bg
        shape.line.color.rgb = border
        shape.line.width = Pt(2)
        
        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(13)
        p.font.bold = True
        p.alignment = PP_ALIGN.CENTER
        p.font.color.rgb = border
        
        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.size = Pt(11)
        p2.alignment = PP_ALIGN.CENTER
    
    # Example output
    add_multi_text(slide, Inches(0.8), Inches(4.0), Inches(11.5), Inches(3.2), [
        ("Generated Output:", 14, True, RGBColor(0x63, 0x66, 0xF1)),
        ('resource "google_compute_subnetwork" "app_subnet" {', 11, False, RGBColor(0x1A, 0x1A, 0x2E)),
        ('  name          = "app-subnet"', 11),
        ('  ip_cidr_range = "10.0.1.0/24"', 11),
        ('  network       = google_compute_network.production_vpc.id  # auto-resolved from edge', 11, False, RGBColor(0x27, 0x67, 0x49)),
        ('}', 11),
    ], font_name='Consolas')
    
    # ═══ SLIDE 11: Drawbacks & Future ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_textbox(slide, Inches(0.5), Inches(0.2), Inches(12), Inches(0.6),
                "Limitations & Future Enhancements", 28, True, PP_ALIGN.CENTER, RGBColor(0x1A, 0x20, 0x2C))
    
    add_multi_text(slide, Inches(0.5), Inches(1.0), Inches(5.8), Inches(6), [
        ("Current Limitations:", 16, True, RGBColor(0xC5, 0x30, 0x30)),
        ("", 8),
        ("\u2022 Browser-only persistence (LocalStorage)", 13),
        ("\u2022 No real GCP API validation", 13),
        ("\u2022 No Terraform modules/workspaces support", 13),
        ("\u2022 Single-user only (no collaboration)", 13),
        ("\u2022 SVG performance limits at 200+ nodes", 13),
        ("\u2022 No existing state import", 13),
        ("\u2022 No variable interpolation in properties", 13),
    ])
    
    add_multi_text(slide, Inches(6.8), Inches(1.0), Inches(5.8), Inches(6), [
        ("Proposed Enhancements:", 16, True, RGBColor(0x27, 0x67, 0x49)),
        ("", 8),
        ("\u2022 Cloud backend (Firebase/Supabase)", 13),
        ("\u2022 Real-time collaboration (like Figma)", 13),
        ("\u2022 Terraform file import & visualization", 13),
        ("\u2022 GCP API integration for live validation", 13),
        ("\u2022 Template gallery (3-tier, microservices)", 13),
        ("\u2022 Multi-cloud support (AWS, Azure)", 13),
        ("\u2022 AI assistant: natural language to infra", 13),
        ("\u2022 Cost estimation via GCP Pricing API", 13),
    ])
    
    # ═══ SLIDE 12: Thank You ═══
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    
    add_multi_text(slide, Inches(1), Inches(1.5), Inches(11), Inches(5), [
        ("Thank You!", 40, True, RGBColor(0x63, 0x66, 0xF1)),
        ("", 20),
        ("CloudCanvas-TF", 24, True),
        ("Visual GCP Infrastructure Designer with Terraform Code Generation", 16, False, RGBColor(0x71, 0x80, 0x96)),
        ("", 16),
        ("Angular 21  |  TypeScript 5.9  |  66 GCP Resources  |  13 Categories", 14, False, RGBColor(0x4A, 0x55, 0x68)),
        ("", 16),
        ("Submitted by: Ankit Kumar & Aman Kumar", 16, True),
        ("Under guidance of: Prof. Swati Andhale", 14, False),
        ("Department of MCA, PGMOZE College of Engineering", 14, False, RGBColor(0x71, 0x80, 0x96)),
    ], alignment=PP_ALIGN.CENTER)
    
    # Save
    output = os.path.join(OUT_DIR, "CloudCanvas-TF_Presentation.pptx")
    prs.save(output)
    print(f"Presentation saved: {output}")
    print(f"Total slides: {len(prs.slides)}")


if __name__ == '__main__':
    build()
