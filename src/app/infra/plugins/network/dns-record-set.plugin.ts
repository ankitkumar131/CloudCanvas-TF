import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class DnsRecordSetPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_dns_record_set';
    readonly category = 'Network' as const;
    readonly displayName = 'DNS Record Set';
    readonly description = 'DNS record set within a managed zone';
    readonly icon = '📝';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Record Name', required: true, default: '', placeholder: 'www.example.com.', description: 'Fully qualified domain name (must end with dot)', group: 'General' },
            type: { type: 'select', label: 'Record Type', required: false, default: 'A', options: ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SOA', 'SRV'], group: 'General' },
            ttl: { type: 'number', label: 'TTL (seconds)', required: false, default: 300, description: 'Time to live in seconds', group: 'General' },
            rrdatas: { type: 'string', label: 'Record Data', required: true, default: '', placeholder: '1.2.3.4,5.6.7.8', description: 'Comma-separated record data values', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', type: 'A', ttl: 300, rrdatas: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Record name is required.' });
        if (!node.properties['rrdatas']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'rrdatas', message: 'Record data is required.' });
        const name = node.properties['name'] as string;
        if (name && !name.endsWith('.')) {
            d.push({ severity: 'warning', code: 'FQDN_FORMAT', nodeId: node.id, field: 'name', message: 'DNS record name should end with a dot (fully qualified).', remediation: 'Append a trailing dot to the domain name.' });
        }
        const ttl = node.properties['ttl'] as number;
        if (ttl !== undefined && ttl < 0) {
            d.push({ severity: 'error', code: 'INVALID_TTL', nodeId: node.id, field: 'ttl', message: 'TTL must be a non-negative number.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            type: (p['type'] as string) || 'A',
            ttl: (p['ttl'] as number) ?? 300,
        };

        const rrdatas = (p['rrdatas'] as string || '').split(',').map(s => s.trim()).filter(Boolean);
        attrs['rrdatas'] = rrdatas;

        const zoneEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_dns_managed_zone'
        );
        if (zoneEdge) {
            attrs['managed_zone'] = { ref: ctx.getNodeReference(zoneEdge.to, 'name') };
        }

        return [{
            blockType: 'resource', resourceType: 'google_dns_record_set', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_dns_managed_zone' as ResourceKind, relationship: 'zone_attachment' as const, label: 'Attach to DNS Managed Zone' }];
    }
}
