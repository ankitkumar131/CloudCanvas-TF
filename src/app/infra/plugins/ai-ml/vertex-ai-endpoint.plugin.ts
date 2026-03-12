import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class VertexAiEndpointPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_vertex_ai_endpoint';
    readonly category = 'AI / ML' as const;
    readonly displayName = 'Vertex AI Endpoint';
    readonly description = 'Endpoint for serving Vertex AI model predictions';
    readonly icon = '🤖';

    readonly schema: JsonSchema = {
        properties: {
            display_name: { type: 'string', label: 'Display Name', required: true, default: '', placeholder: 'my-endpoint', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', group: 'General' },
            network: { type: 'string', label: 'Network', required: false, default: '', placeholder: 'projects/PROJECT/global/networks/NETWORK', description: 'Full network resource name for private endpoint', group: 'Advanced' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=ml', description: 'Comma-separated key=value labels', group: 'Advanced' },
        },
    };

    defaults(): Record<string, unknown> {
        return { display_name: '', location: 'us-central1', description: '', network: '', labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['display_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'display_name', message: 'Display name is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            display_name: (p['display_name'] as string) || node.name,
            location: p['location'] || 'us-central1',
        };
        if (p['description']) attrs['description'] = p['description'];
        if (p['network']) attrs['network'] = p['network'];
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.trim().split('='); if (k && v) labels[k.trim()] = v.trim(); });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        return [{ blockType: 'resource', resourceType: 'google_vertex_ai_endpoint', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
