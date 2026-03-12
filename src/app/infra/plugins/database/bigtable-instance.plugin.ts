import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class BigtableInstancePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_bigtable_instance';
    readonly category = 'Database' as const;
    readonly displayName = 'Cloud Bigtable Instance';
    readonly description = 'High-performance NoSQL big data database instance';
    readonly icon = '📊';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Instance Name', required: true, default: '', placeholder: 'my-bigtable', group: 'General' },
            display_name: { type: 'string', label: 'Display Name', required: false, default: '', group: 'General' },
            instance_type: { type: 'select', label: 'Instance Type', required: false, default: 'PRODUCTION', options: ['PRODUCTION', 'DEVELOPMENT'], group: 'General' },
            deletion_protection: { type: 'boolean', label: 'Deletion Protection', required: false, default: true, group: 'Security' },
            cluster_id: { type: 'string', label: 'Cluster ID', required: true, default: '', placeholder: 'my-cluster', group: 'Cluster' },
            cluster_zone: { type: 'string', label: 'Cluster Zone', required: true, default: '', placeholder: 'us-central1-a', group: 'Cluster' },
            cluster_num_nodes: { type: 'number', label: 'Number of Nodes', required: false, default: 3, group: 'Cluster' },
            cluster_storage_type: { type: 'select', label: 'Storage Type', required: false, default: 'SSD', options: ['SSD', 'HDD'], group: 'Cluster' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', display_name: '', instance_type: 'PRODUCTION', deletion_protection: true, cluster_id: '', cluster_zone: '', cluster_num_nodes: 3, cluster_storage_type: 'SSD' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Instance name is required.' });
        if (!node.properties['cluster_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'cluster_id', message: 'Cluster ID is required.' });
        if (!node.properties['cluster_zone']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'cluster_zone', message: 'Cluster zone is required.' });
        if (!node.properties['deletion_protection']) d.push({ severity: 'warning', code: 'NO_DELETION_PROTECTION', nodeId: node.id, message: 'Deletion protection is disabled.', remediation: 'Enable for production instances.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        return [{
            blockType: 'resource', resourceType: 'google_bigtable_instance', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                display_name: (p['display_name'] as string) || (p['name'] as string) || node.name,
                instance_type: (p['instance_type'] as string) || 'PRODUCTION',
                deletion_protection: p['deletion_protection'] !== false,
            } as any,
            nestedBlocks: [{
                type: 'cluster',
                attributes: {
                    cluster_id: (p['cluster_id'] as string) || '',
                    zone: (p['cluster_zone'] as string) || '',
                    num_nodes: (p['cluster_num_nodes'] as number) || 3,
                    storage_type: (p['cluster_storage_type'] as string) || 'SSD',
                } as any,
            }],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
