import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeTargetPoolPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_target_pool';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Target Pool';
    readonly description = 'Target pool for network load balancing';
    readonly icon = '🎯';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Pool Name', required: true, placeholder: 'my-target-pool',
            },
            region: {
                type: 'string', label: 'Region', required: true, placeholder: 'us-central1',
            },
            session_affinity: {
                type: 'select', label: 'Session Affinity',
                options: ['NONE', 'CLIENT_IP', 'CLIENT_IP_PROTO'],
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Target pool',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', region: '', session_affinity: '', description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Pool name is required.' });
        }
        if (!node.properties['region']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            region: node.properties['region'],
        };
        if (node.properties['session_affinity']) attrs['session_affinity'] = node.properties['session_affinity'];
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const healthCheckEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_health_check'
        );
        if (healthCheckEdge) {
            attrs['health_checks'] = [{ ref: ctx.getNodeReference(healthCheckEdge.to, 'id') }];
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_target_pool',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_compute_health_check', relationship: 'health_check', label: 'use health check' },
        ];
    }
}
