import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeRouterPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_router';
    readonly category = 'Network' as const;
    readonly displayName = 'Cloud Router';
    readonly description = 'Google Cloud Router for dynamic routing between networks';
    readonly icon = '🔀';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Router Name', required: true, default: '', placeholder: 'my-router', group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'Cloud Router description', group: 'General' },
            bgp_asn: { type: 'number', label: 'BGP ASN', required: false, default: 64514, description: 'Local BGP Autonomous System Number', group: 'BGP' },
            advertise_mode: { type: 'select', label: 'Advertise Mode', required: false, default: 'DEFAULT', options: ['DEFAULT', 'CUSTOM'], group: 'BGP' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', region: 'us-central1', description: '', bgp_asn: 64514, advertise_mode: 'DEFAULT' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Router name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        const asn = node.properties['bgp_asn'] as number;
        if (asn !== undefined && asn !== null && (asn < 64512 || asn > 65534) && (asn < 4200000000 || asn > 4294967294)) {
            d.push({ severity: 'warning', code: 'INVALID_ASN', nodeId: node.id, field: 'bgp_asn', message: 'BGP ASN should be in private range (64512-65534 or 4200000000-4294967294).' });
        }
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            region: (p['region'] as string) || 'us-central1',
        };

        if (p['description']) attrs['description'] = p['description'];

        const vpcEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_network'
        );
        if (vpcEdge) {
            attrs['network'] = { ref: ctx.getNodeReference(vpcEdge.to, 'self_link') };
        }

        return [{
            blockType: 'resource', resourceType: 'google_compute_router', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [{
                type: 'bgp',
                attributes: {
                    asn: (p['bgp_asn'] as number) ?? 64514,
                    advertise_mode: (p['advertise_mode'] as string) || 'DEFAULT',
                } as any,
            }],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'Attach to VPC Network' }];
    }
}
