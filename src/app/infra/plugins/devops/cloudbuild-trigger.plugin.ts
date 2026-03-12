import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class CloudbuildTriggerPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_cloudbuild_trigger';
    readonly category = 'DevOps' as const;
    readonly displayName = 'Cloud Build Trigger';
    readonly description = 'Triggers Cloud Build pipelines on source changes';
    readonly icon = '🔨';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Name', required: true, default: '', placeholder: 'my-build-trigger', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'Build trigger description', group: 'General' },
            filename: { type: 'string', label: 'Build Config File', required: false, default: 'cloudbuild.yaml', placeholder: 'cloudbuild.yaml', group: 'General' },
            trigger_type: { type: 'select', label: 'Trigger Type', required: false, default: 'PUSH', options: ['PUSH', 'PULL_REQUEST', 'MANUAL'], group: 'General' },
            branch_pattern: { type: 'string', label: 'Branch Pattern', required: false, default: '^main$', placeholder: '^main$', group: 'General' },
            tag_pattern: { type: 'string', label: 'Tag Pattern', required: false, default: '', placeholder: '^v.*$', group: 'General' },
            repo_name: { type: 'string', label: 'Repository Name', required: true, default: '', placeholder: 'my-repo', group: 'General' },
            included_files: { type: 'string', label: 'Included Files', required: false, default: '', placeholder: 'src/**,lib/**', description: 'Comma-separated file patterns', group: 'General' },
            ignored_files: { type: 'string', label: 'Ignored Files', required: false, default: '', placeholder: 'docs/**,*.md', description: 'Comma-separated file patterns', group: 'General' },
            disabled: { type: 'boolean', label: 'Disabled', required: false, default: false, group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', description: '', filename: 'cloudbuild.yaml', trigger_type: 'PUSH', branch_pattern: '^main$', tag_pattern: '', repo_name: '', included_files: '', ignored_files: '', disabled: false };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Name is required.' });
        if (!node.properties['repo_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'repo_name', message: 'Repository name is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: p['name'] || node.name,
        };
        if (p['description']) attrs['description'] = p['description'];
        if (p['filename']) attrs['filename'] = p['filename'];
        if (p['disabled']) attrs['disabled'] = true;

        const triggerType = p['trigger_type'] as string;
        const triggerTemplate: Record<string, any> = { repo_name: p['repo_name'] };
        if (p['branch_pattern']) triggerTemplate['branch_name'] = p['branch_pattern'];
        if (p['tag_pattern']) triggerTemplate['tag_name'] = p['tag_pattern'];
        attrs['trigger_template'] = triggerTemplate;

        if (p['included_files']) attrs['included_files'] = (p['included_files'] as string).split(',').map(s => s.trim()).filter(Boolean);
        if (p['ignored_files']) attrs['ignored_files'] = (p['ignored_files'] as string).split(',').map(s => s.trim()).filter(Boolean);

        return [{ blockType: 'resource', resourceType: 'google_cloudbuild_trigger', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' }];
    }
}
