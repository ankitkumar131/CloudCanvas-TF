# Chapter 5: Drawbacks and Limitations

The current version of CloudCanvas-TF, while functional and feature-complete for its intended scope, has several limitations that should be understood by users and considered in future development iterations.

---

## 5.1 No Backend Persistence

Projects are stored exclusively in the browser's LocalStorage. This introduces several constraints:

- **Data loss risk:** Clearing browser data, switching browsers, or using private/incognito mode deletes all saved projects permanently.
- **Storage limits:** LocalStorage is typically capped at 5–10 MB per origin, limiting the number and complexity of projects that can be stored simultaneously.
- **No cloud sync:** Projects cannot be accessed from multiple devices or shared between team members via the application itself.
- **No backup mechanism:** There is no automatic cloud backup. Users must manually export project JSON files to preserve their work.

**Workaround:** Regularly use the "Save as JSON" export feature to maintain local backups of important projects.

---

## 5.2 No Real GCP Validation

CloudCanvas-TF validates the structural correctness of configurations (e.g., required fields, valid property types) but cannot verify configurations against a live GCP environment:

- Cannot check whether the specified GCP project exists or has the necessary APIs enabled.
- Cannot validate IAM permissions or service account roles.
- Cannot verify resource quotas (e.g., CPU limits, IP address availability).
- Cannot confirm that the selected machine types, zones, or disk images are available in the target region.
- Cannot detect naming conflicts with existing deployed resources.

Users must still run `terraform plan` against their actual GCP project to discover environment-specific issues.

---

## 5.3 Limited Terraform Features

The generator produces `resource` blocks exclusively and does not support several advanced Terraform constructs:

| Unsupported Feature | Impact |
|---------------------|--------|
| Modules | Cannot create or consume reusable Terraform modules |
| Remote state | No `terraform_remote_state` data source or backend configuration |
| Workspaces | No multi-environment workspace support |
| Data sources | Cannot reference existing infrastructure via `data` blocks |
| Local values | No `locals` block for computed intermediate values |
| Dynamic blocks | Cannot generate dynamic nested blocks from collections |
| Provisioners | No `local-exec` or `remote-exec` provisioner support |
| `count` / `for_each` | Cannot create multiple instances of a resource from a single node |

This limits the tool to generating initial infrastructure scaffolding rather than production-grade, DRY Terraform code.

---

## 5.4 No Collaborative Editing

CloudCanvas-TF operates as a single-user application:

- No real-time collaboration — multiple users cannot edit the same diagram simultaneously.
- No version control integration — no Git-based branching, merging, or change history beyond undo/redo.
- No user accounts or access control — anyone with access to the browser can view and modify projects.
- No commenting or review workflows for team-based infrastructure design.

---

## 5.5 SVG Canvas Performance

The canvas is rendered using SVG, which provides excellent quality and interactivity for small to medium diagrams but encounters performance limitations at scale:

- **200+ nodes:** Noticeable frame drops during panning and zooming.
- **500+ nodes:** Interaction becomes sluggish; edge rendering contributes significantly to DOM size.
- **Root cause:** Each node and edge is a separate DOM element. Large SVG documents with hundreds of elements trigger expensive browser layout and paint operations.

Alternative rendering approaches (WebGL, HTML5 Canvas2D) would provide better performance for very large infrastructure diagrams but at the cost of implementation complexity and accessibility.

---

## 5.6 Browser Dependency

The application requires a modern web browser with full ES2022 support:

- No desktop application or standalone executable.
- No command-line interface (CLI) for headless or scripted usage.
- No mobile-optimized layout — the multi-panel interface requires a minimum viewport width of approximately 1280px.
- Offline usage requires the development server to be running locally; there is no PWA (Progressive Web App) mode or service worker for true offline support.

---

## 5.7 No State Management Integration

CloudCanvas-TF generates Terraform configuration files but has no awareness of Terraform state:

- Cannot import existing `terraform.tfstate` files to visualize already-deployed infrastructure.
- Cannot reverse-engineer a running GCP project into a visual diagram.
- Cannot detect drift between the generated configuration and the actual deployed state.
- No integration with Terraform Cloud or remote state backends.

The tool is designed for greenfield infrastructure design, not for managing or documenting existing deployments.

---

## 5.8 Limited Networking Visualization

While edges represent dependency relationships between resources, the canvas does not provide network-topology-aware visualization:

- VPC and subnet boundaries are not visually grouped or enclosed.
- Firewall rules do not visually indicate traffic flow direction or allowed ports.
- Load balancer routing paths are not depicted.
- No distinction between public and private network zones on the canvas.
- Inter-region or multi-zone deployments are not spatially represented.

Edges show "this resource references that resource" but do not convey the networking semantics of the relationship.

---

## 5.9 No Variable Interpolation

Generated Terraform uses hardcoded values from the UI inputs:

- Users cannot enter Terraform variable references (e.g., `var.instance_name`) in property fields.
- No expression support (e.g., `"${var.prefix}-instance"`).
- No conditional logic or ternary expressions.
- The only variables generated are `project_id` and `region` in `variables.tf`.

This means that every resource property is statically defined, reducing the reusability and flexibility of the generated code.

---

## 5.10 Limited Export Integration

The export functionality produces downloadable files but lacks direct integration with deployment pipelines:

- No direct push to GitHub, GitLab, or Bitbucket repositories.
- No integration with Terraform Cloud or Terraform Enterprise workspaces.
- No CI/CD pipeline generation (GitHub Actions, GitLab CI, Cloud Build).
- No direct `terraform apply` execution from the UI.
- Exported ZIP files require manual extraction and command-line execution.

Users must manually transfer the exported files into their infrastructure repository and deployment pipeline.
