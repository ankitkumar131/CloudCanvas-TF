import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ArtifactRegistryRepositoryPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_artifact_registry_repository';
    readonly category = 'DevOps' as const;
    readonly displayName = 'Artifact Registry Repository';
    readonly description = 'Stores container images, packages, and other artifacts';
    readonly icon = '📦';

    readonly schema: JsonSchema = {
        properties: {
            repository_id: { type: 'string', label: 'Repository ID', required: true, default: '', placeholder: 'my-repo', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            format: { type: 'select', label: 'Format', required: true, default: 'DOCKER', options: ['DOCKER', 'NPM', 'MAVEN', 'PYTHON', 'APT', 'YUM', 'GO'], group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'Repository description', group: 'General' },
            mode: { type: 'select', label: 'Mode', required: false, default: 'STANDARD_REPOSITORY', options: ['STANDARD_REPOSITORY', 'REMOTE_REPOSITORY', 'VIRTUAL_REPOSITORY'], group: 'General' },
            cleanup_policy_dry_run: { type: 'boolean', label: 'Cleanup Policy Dry Run', required: false, default: false, group: 'General' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=platform', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { repository_id: '', location: 'us-central1', format: 'DOCKER', description: '', mode: 'STANDARD_REPOSITORY', cleanup_policy_dry_run: false, labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['repository_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'repository_id', message: 'Repository ID is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        if (!node.properties['format']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'format', message: 'Format is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            repository_id: p['repository_id'] || node.name,
            location: p['location'] || 'us-central1',
            format: p['format'] || 'DOCKER',
        };
        if (p['description']) attrs['description'] = p['description'];
        if (p['mode'] && p['mode'] !== 'STANDARD_REPOSITORY') attrs['mode'] = p['mode'];
        if (p['cleanup_policy_dry_run']) attrs['cleanup_policy_dry_run'] = true;
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.split('=').map(s => s.trim()); if (k && v) labels[k] = v; });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        return [{ blockType: 'resource', resourceType: 'google_artifact_registry_repository', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
