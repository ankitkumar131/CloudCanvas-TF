import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeBackendBucketPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_backend_bucket';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Backend Bucket';
    readonly description = 'Backend bucket for serving static content via CDN';
    readonly icon = '🪣';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Bucket Backend Name', required: true, placeholder: 'my-backend-bucket',
            },
            enable_cdn: {
                type: 'boolean', label: 'Enable CDN', default: true,
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Backend bucket',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', enable_cdn: true, description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Backend bucket name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            enable_cdn: node.properties['enable_cdn'] ?? true,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const bucketEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_storage_bucket'
        );
        if (bucketEdge) {
            attrs['bucket_name'] = { ref: ctx.getNodeReference(bucketEdge.to, 'name') };
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_backend_bucket',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_storage_bucket', relationship: 'bucket', label: 'serve from storage bucket' },
        ];
    }
}
