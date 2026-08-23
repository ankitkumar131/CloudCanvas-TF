import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeBackendServicePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_backend_service';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Backend Service';
    readonly description = 'Backend service for HTTP(S) load balancing';
    readonly icon = '⚙️';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Service Name', required: true, placeholder: 'my-backend-service',
            },
            protocol: {
                type: 'select', label: 'Protocol',
                options: ['HTTP', 'HTTPS', 'HTTP2', 'TCP', 'SSL'],
            },
            port_name: {
                type: 'string', label: 'Port Name', default: 'http', placeholder: 'http',
            },
            timeout_sec: {
                type: 'number', label: 'Timeout (sec)', default: 30,
            },
            load_balancing_scheme: {
                type: 'select', label: 'Load Balancing Scheme',
                options: ['EXTERNAL', 'INTERNAL_SELF_MANAGED'],
            },
            enable_cdn: {
                type: 'boolean', label: 'Enable CDN', default: false,
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Backend service',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', protocol: '', port_name: 'http', timeout_sec: 30,
            load_balancing_scheme: '', enable_cdn: false, description: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Service name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            port_name: node.properties['port_name'] || 'http',
            timeout_sec: node.properties['timeout_sec'] ?? 30,
        };
        if (node.properties['protocol']) attrs['protocol'] = node.properties['protocol'];
        if (node.properties['load_balancing_scheme']) attrs['load_balancing_scheme'] = node.properties['load_balancing_scheme'];
        if (node.properties['enable_cdn']) attrs['enable_cdn'] = true;
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const healthCheckEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_health_check'
        );
        if (healthCheckEdge) {
            attrs['health_checks'] = [{ ref: ctx.getNodeReference(healthCheckEdge.to, 'id') }];
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_backend_service',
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
