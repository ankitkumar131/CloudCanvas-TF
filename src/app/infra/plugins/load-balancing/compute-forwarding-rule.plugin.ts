import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeForwardingRulePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_forwarding_rule';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Forwarding Rule';
    readonly description = 'Regional forwarding rule for load balancing';
    readonly icon = '➡️';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Rule Name', required: true, placeholder: 'my-forwarding-rule',
            },
            region: {
                type: 'string', label: 'Region', required: true, placeholder: 'us-central1',
            },
            port_range: {
                type: 'string', label: 'Port Range', placeholder: '80-443',
            },
            ip_protocol: {
                type: 'select', label: 'IP Protocol',
                options: ['TCP', 'UDP', 'ESP', 'AH', 'SCTP', 'ICMP'],
            },
            load_balancing_scheme: {
                type: 'select', label: 'Load Balancing Scheme',
                options: ['EXTERNAL', 'INTERNAL', 'INTERNAL_MANAGED'],
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Forwarding rule',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', region: '', port_range: '', ip_protocol: '',
            load_balancing_scheme: '', description: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Rule name is required.' });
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
        if (node.properties['port_range']) attrs['port_range'] = node.properties['port_range'];
        if (node.properties['ip_protocol']) attrs['ip_protocol'] = node.properties['ip_protocol'];
        if (node.properties['load_balancing_scheme']) attrs['load_balancing_scheme'] = node.properties['load_balancing_scheme'];
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const targetPoolEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_target_pool'
        );
        if (targetPoolEdge) {
            attrs['target'] = { ref: ctx.getNodeReference(targetPoolEdge.to, 'self_link') };
        }

        const backendEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_backend_service'
        );
        if (backendEdge) {
            attrs['backend_service'] = { ref: ctx.getNodeReference(backendEdge.to, 'id') };
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_forwarding_rule',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_compute_target_pool', relationship: 'target', label: 'forward to target pool' },
            { targetKind: 'google_compute_backend_service', relationship: 'backend', label: 'forward to backend service' },
        ];
    }
}
