import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeGlobalForwardingRulePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_global_forwarding_rule';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Global Forwarding Rule';
    readonly description = 'Global forwarding rule for HTTP(S) load balancing';
    readonly icon = '🌍';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Rule Name', required: true, placeholder: 'my-global-fwd-rule',
            },
            port_range: {
                type: 'string', label: 'Port Range', default: '80', placeholder: '80',
            },
            ip_protocol: {
                type: 'select', label: 'IP Protocol',
                options: ['TCP', 'UDP'],
            },
            load_balancing_scheme: {
                type: 'select', label: 'Load Balancing Scheme',
                options: ['EXTERNAL', 'EXTERNAL_MANAGED', 'INTERNAL_SELF_MANAGED'],
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', port_range: '80', ip_protocol: '', load_balancing_scheme: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Rule name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            port_range: node.properties['port_range'] || '80',
        };
        if (node.properties['ip_protocol']) attrs['ip_protocol'] = node.properties['ip_protocol'];
        if (node.properties['load_balancing_scheme']) attrs['load_balancing_scheme'] = node.properties['load_balancing_scheme'];

        const httpProxyEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_target_http_proxy'
        );
        if (httpProxyEdge) {
            attrs['target'] = { ref: ctx.getNodeReference(httpProxyEdge.to, 'id') };
        }

        const httpsProxyEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_target_https_proxy'
        );
        if (!httpProxyEdge && httpsProxyEdge) {
            attrs['target'] = { ref: ctx.getNodeReference(httpsProxyEdge.to, 'id') };
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_global_forwarding_rule',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_compute_target_http_proxy', relationship: 'target', label: 'forward to HTTP proxy' },
            { targetKind: 'google_compute_target_https_proxy', relationship: 'target', label: 'forward to HTTPS proxy' },
        ];
    }
}
