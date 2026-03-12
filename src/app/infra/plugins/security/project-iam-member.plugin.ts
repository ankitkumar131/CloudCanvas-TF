import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ProjectIamMemberPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_project_iam_member';
    readonly category = 'Security' as const;
    readonly displayName = 'Project IAM Member';
    readonly description = 'Binds an IAM role to a member at the project level';
    readonly icon = '👤';

    readonly schema: JsonSchema = {
        properties: {
            project: { type: 'string', label: 'Project', required: true, default: '', placeholder: 'my-gcp-project', group: 'General' },
            role: { type: 'select', label: 'Role', required: true, default: 'roles/viewer', options: ['roles/viewer', 'roles/editor', 'roles/owner', 'roles/iam.serviceAccountUser', 'roles/storage.admin', 'roles/compute.admin', 'roles/container.admin', 'roles/cloudsql.admin', 'roles/run.admin', 'roles/cloudfunctions.developer'], group: 'General' },
            member: { type: 'string', label: 'Member', required: true, default: '', placeholder: 'serviceAccount:name@project.iam.gserviceaccount.com', description: 'e.g. serviceAccount:name@project.iam.gserviceaccount.com', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> { return { project: '', role: 'roles/viewer', member: '' }; }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['project']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'project', message: 'Project is required.' });
        if (!node.properties['role']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'role', message: 'Role is required.' });
        if (!node.properties['member']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'member', message: 'Member is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            project: p['project'],
            role: p['role'],
            member: p['member'],
        };
        return [{ blockType: 'resource', resourceType: 'google_project_iam_member', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'bind to service account' }];
    }
}
