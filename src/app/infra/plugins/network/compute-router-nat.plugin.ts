import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeRouterNatPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_router_nat';
    readonly category = 'Network' as const;
    readonly displayName = 'Cloud NAT';
    readonly description = 'Network Address Translation for instances without external IPs';
    readonly icon = '🔄';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'NAT Name', required: true, default: '', placeholder: 'my-nat', group: 'General' },
            nat_ip_allocate_option: { type: 'select', label: 'NAT IP Allocation', required: false, default: 'AUTO_ONLY', options: ['AUTO_ONLY', 'MANUAL_ONLY'], group: 'General' },
            source_subnetwork_ip_ranges_to_nat: { type: 'select', label: 'Source Subnetwork Ranges', required: false, default: 'ALL_SUBNETWORKS_ALL_IP_RANGES', options: ['ALL_SUBNETWORKS_ALL_IP_RANGES', 'LIST_OF_SUBNETWORKS'], group: 'General' },
            log_config_enable: { type: 'boolean', label: 'Enable Logging', required: false, default: false, group: 'Logging' },
            log_config_filter: { type: 'select', label: 'Log Filter', required: false, default: 'ALL', options: ['ALL', 'ERRORS_ONLY', 'TRANSLATIONS_ONLY'], group: 'Logging' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', nat_ip_allocate_option: 'AUTO_ONLY', source_subnetwork_ip_ranges_to_nat: 'ALL_SUBNETWORKS_ALL_IP_RANGES', log_config_enable: false, log_config_filter: 'ALL' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'NAT name is required.' });
        const hasRouter = _ctx.graph.edges.some(
            (e) => e.from === node.id && _ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_router'
        );
        if (!hasRouter) d.push({ severity: 'warning', code: 'MISSING_EDGE', nodeId: node.id, field: 'router', message: 'Cloud NAT should be connected to a Cloud Router.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            nat_ip_allocate_option: (p['nat_ip_allocate_option'] as string) || 'AUTO_ONLY',
            source_subnetwork_ip_ranges_to_nat: (p['source_subnetwork_ip_ranges_to_nat'] as string) || 'ALL_SUBNETWORKS_ALL_IP_RANGES',
        };

        const routerEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_router'
        );
        if (routerEdge) {
            const routerNode = ctx.graph.nodes.find((n) => n.id === routerEdge.to);
            attrs['router'] = { ref: ctx.getNodeReference(routerEdge.to, 'name') };
            if (routerNode?.properties['region']) {
                attrs['region'] = routerNode.properties['region'];
            }
        }

        const nestedBlocks: any[] = [];
        if (p['log_config_enable']) {
            nestedBlocks.push({
                type: 'log_config',
                attributes: {
                    enable: true,
                    filter: (p['log_config_filter'] as string) || 'ALL',
                } as any,
            });
        }

        return [{
            blockType: 'resource', resourceType: 'google_compute_router_nat', name: node.name,
            attributes: attrs as any,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_router' as ResourceKind, relationship: 'router_attachment' as const, label: 'Attach to Cloud Router' }];
    }
}
