import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class VpcAccessConnectorPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_vpc_access_connector';
    readonly category = 'Network' as const;
    readonly displayName = 'Serverless VPC Access Connector';
    readonly description = 'VPC connector for serverless services to access VPC resources';
    readonly icon = '🔗';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Connector Name', required: true, default: '', placeholder: 'my-connector', group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: '', placeholder: 'us-central1', group: 'General' },
            ip_cidr_range: { type: 'string', label: 'IP CIDR Range', required: false, default: '10.8.0.0/28', placeholder: '10.8.0.0/28', description: 'Internal IP range for the connector', group: 'Network' },
            min_throughput: { type: 'number', label: 'Min Throughput (Mbps)', required: false, default: 200, description: 'Minimum throughput in Mbps (200-1000)', group: 'Performance' },
            max_throughput: { type: 'number', label: 'Max Throughput (Mbps)', required: false, default: 300, description: 'Maximum throughput in Mbps (200-1000)', group: 'Performance' },
            machine_type: { type: 'select', label: 'Machine Type', required: false, default: 'e2-micro', options: ['f1-micro', 'e2-micro', 'e2-standard-4'], group: 'Performance' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', region: '', ip_cidr_range: '10.8.0.0/28', min_throughput: 200, max_throughput: 300, machine_type: 'e2-micro' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Connector name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        const min = node.properties['min_throughput'] as number;
        const max = node.properties['max_throughput'] as number;
        if (min !== undefined && max !== undefined && min > max) {
            d.push({ severity: 'error', code: 'INVALID_THROUGHPUT', nodeId: node.id, field: 'min_throughput', message: 'Min throughput cannot exceed max throughput.' });
        }
        if (min !== undefined && (min < 200 || min > 1000)) {
            d.push({ severity: 'warning', code: 'THROUGHPUT_RANGE', nodeId: node.id, field: 'min_throughput', message: 'Min throughput should be between 200 and 1000 Mbps.' });
        }
        if (max !== undefined && (max < 200 || max > 1000)) {
            d.push({ severity: 'warning', code: 'THROUGHPUT_RANGE', nodeId: node.id, field: 'max_throughput', message: 'Max throughput should be between 200 and 1000 Mbps.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            region: p['region'] as string,
            ip_cidr_range: (p['ip_cidr_range'] as string) || '10.8.0.0/28',
            min_throughput: (p['min_throughput'] as number) ?? 200,
            max_throughput: (p['max_throughput'] as number) ?? 300,
            machine_type: (p['machine_type'] as string) || 'e2-micro',
        };

        const vpcEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_network'
        );
        if (vpcEdge) {
            attrs['network'] = { ref: ctx.getNodeReference(vpcEdge.to, 'self_link') };
        }

        return [{
            blockType: 'resource', resourceType: 'google_vpc_access_connector', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'Attach to VPC Network' }];
    }
}
