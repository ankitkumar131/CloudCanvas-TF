import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeUrlMapPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_url_map';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'URL Map';
    readonly description = 'URL map for routing requests to backend services';
    readonly icon = '🗺️';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'URL Map Name', required: true, placeholder: 'my-url-map',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'URL map',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'URL map name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const backendEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_backend_service'
        );
        if (backendEdge) {
            attrs['default_service'] = { ref: ctx.getNodeReference(backendEdge.to, 'id') };
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_url_map',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_compute_backend_service', relationship: 'default_service', label: 'route to backend service' },
        ];
    }
}
