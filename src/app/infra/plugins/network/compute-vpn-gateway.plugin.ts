import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeVpnGatewayPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_vpn_gateway';
    readonly category = 'Network' as const;
    readonly displayName = 'VPN Gateway';
    readonly description = 'Classic VPN gateway for site-to-site connectivity';
    readonly icon = '🔒';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Gateway Name', required: true, default: '', placeholder: 'my-vpn-gateway', group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: '', placeholder: 'us-central1', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'VPN Gateway description', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', region: '', description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'VPN Gateway name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            region: (p['region'] as string),
        };

        if (p['description']) attrs['description'] = p['description'];

        const vpcEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_network'
        );
        if (vpcEdge) {
            attrs['network'] = { ref: ctx.getNodeReference(vpcEdge.to, 'self_link') };
        }

        return [{
            blockType: 'resource', resourceType: 'google_compute_vpn_gateway', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'Attach to VPC Network' }];
    }
}
