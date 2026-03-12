import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeInterconnectAttachmentPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_interconnect_attachment';
    readonly category = 'Network' as const;
    readonly displayName = 'Interconnect Attachment';
    readonly description = 'VLAN attachment for Cloud Interconnect connectivity';
    readonly icon = '🔌';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Attachment Name', required: true, default: '', placeholder: 'my-interconnect', group: 'General' },
            type: { type: 'select', label: 'Type', required: false, default: 'PARTNER', options: ['PARTNER', 'DEDICATED'], group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: '', placeholder: 'us-central1', group: 'General' },
            edge_availability_domain: { type: 'select', label: 'Availability Domain', required: false, default: 'AVAILABILITY_DOMAIN_1', options: ['AVAILABILITY_DOMAIN_1', 'AVAILABILITY_DOMAIN_2'], group: 'Settings' },
            bandwidth: { type: 'select', label: 'Bandwidth', required: false, default: 'BPS_1G', options: ['BPS_50M', 'BPS_100M', 'BPS_200M', 'BPS_300M', 'BPS_400M', 'BPS_500M', 'BPS_1G', 'BPS_2G', 'BPS_5G', 'BPS_10G'], group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', type: 'PARTNER', region: '', edge_availability_domain: 'AVAILABILITY_DOMAIN_1', bandwidth: 'BPS_1G' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Attachment name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            type: (p['type'] as string) || 'PARTNER',
            region: p['region'] as string,
            edge_availability_domain: (p['edge_availability_domain'] as string) || 'AVAILABILITY_DOMAIN_1',
            bandwidth: (p['bandwidth'] as string) || 'BPS_1G',
        };

        const routerEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_router'
        );
        if (routerEdge) {
            attrs['router'] = { ref: ctx.getNodeReference(routerEdge.to, 'self_link') };
        }

        return [{
            blockType: 'resource', resourceType: 'google_compute_interconnect_attachment', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_router' as ResourceKind, relationship: 'router_attachment' as const, label: 'Attach to Cloud Router' }];
    }
}
