import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeVpnTunnelPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_vpn_tunnel';
    readonly category = 'Network' as const;
    readonly displayName = 'VPN Tunnel';
    readonly description = 'IPsec VPN tunnel for encrypted site-to-site connectivity';
    readonly icon = '🚇';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Tunnel Name', required: true, default: '', placeholder: 'my-vpn-tunnel', group: 'General' },
            peer_ip: { type: 'string', label: 'Peer IP', required: true, default: '', placeholder: '203.0.113.1', description: 'IP address of the peer VPN gateway', group: 'General' },
            shared_secret: { type: 'string', label: 'Shared Secret', required: true, default: '', placeholder: 'my-shared-secret', description: 'IKE shared secret', group: 'General' },
            ike_version: { type: 'select', label: 'IKE Version', required: false, default: '2', options: ['1', '2'], group: 'Settings' },
            local_traffic_selector: { type: 'string', label: 'Local Traffic Selector', required: false, default: '', placeholder: '10.0.0.0/16', description: 'Local CIDR ranges for tunnel traffic', group: 'Settings' },
            remote_traffic_selector: { type: 'string', label: 'Remote Traffic Selector', required: false, default: '', placeholder: '192.168.0.0/16', description: 'Remote CIDR ranges for tunnel traffic', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', peer_ip: '', shared_secret: '', ike_version: '2', local_traffic_selector: '', remote_traffic_selector: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Tunnel name is required.' });
        if (!node.properties['peer_ip']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'peer_ip', message: 'Peer IP address is required.' });
        if (!node.properties['shared_secret']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'shared_secret', message: 'Shared secret is required.' });
        const peerIp = node.properties['peer_ip'] as string;
        if (peerIp && !/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(peerIp)) {
            d.push({ severity: 'error', code: 'INVALID_IP', nodeId: node.id, field: 'peer_ip', message: 'Peer IP must be a valid IPv4 address.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            peer_ip: p['peer_ip'] as string,
            shared_secret: p['shared_secret'] as string,
            ike_version: parseInt((p['ike_version'] as string) || '2', 10),
        };

        const gwEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_vpn_gateway'
        );
        if (gwEdge) {
            attrs['target_vpn_gateway'] = { ref: ctx.getNodeReference(gwEdge.to, 'self_link') };
        }

        if (p['local_traffic_selector']) {
            attrs['local_traffic_selector'] = (p['local_traffic_selector'] as string).split(',').map(s => s.trim()).filter(Boolean);
        }
        if (p['remote_traffic_selector']) {
            attrs['remote_traffic_selector'] = (p['remote_traffic_selector'] as string).split(',').map(s => s.trim()).filter(Boolean);
        }

        return [{
            blockType: 'resource', resourceType: 'google_compute_vpn_tunnel', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_vpn_gateway' as ResourceKind, relationship: 'gateway_attachment' as const, label: 'Attach to VPN Gateway' }];
    }
}
