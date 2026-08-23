import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class FilestoreInstancePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_filestore_instance';
    readonly category = 'Storage' as const;
    readonly displayName = 'Filestore Instance';
    readonly description = 'Fully managed NFS file server';
    readonly icon = '📁';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Instance Name', required: true, default: '', placeholder: 'my-filestore', group: 'General' },
            tier: { type: 'select', label: 'Tier', required: false, default: 'BASIC_HDD', options: ['BASIC_HDD', 'BASIC_SSD', 'HIGH_SCALE_SSD', 'ENTERPRISE'], group: 'General' },
            zone: { type: 'string', label: 'Zone', required: true, default: '', placeholder: 'us-central1-a', group: 'General' },
            file_share_name: { type: 'string', label: 'File Share Name', required: true, default: 'share1', group: 'File Share' },
            file_share_capacity_gb: { type: 'number', label: 'Capacity (GB)', required: true, default: 1024, group: 'File Share' },
            network_name: { type: 'string', label: 'Network Name', required: false, default: '', placeholder: 'default', group: 'Network' },
            network_modes: { type: 'select', label: 'Network Mode', required: false, default: 'MODE_IPV4', options: ['MODE_IPV4'], group: 'Network' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', tier: 'BASIC_HDD', zone: '', file_share_name: 'share1', file_share_capacity_gb: 1024, network_name: '', network_modes: 'MODE_IPV4' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Instance name is required.' });
        if (!node.properties['zone']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'zone', message: 'Zone is required.' });
        if (!node.properties['file_share_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'file_share_name', message: 'File share name is required.' });
        if (!node.properties['file_share_capacity_gb']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'file_share_capacity_gb', message: 'File share capacity is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const nestedBlocks: any[] = [{
            type: 'file_shares',
            attributes: {
                name: (p['file_share_name'] as string) || 'share1',
                capacity_gb: (p['file_share_capacity_gb'] as number) || 1024,
            } as any,
        }];
        const networkAttrs: any = { network: (p['network_name'] as string) || 'default', modes: [(p['network_modes'] as string) || 'MODE_IPV4'] };
        nestedBlocks.push({ type: 'networks', attributes: networkAttrs });
        return [{
            blockType: 'resource', resourceType: 'google_filestore_instance', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                tier: (p['tier'] as string) || 'BASIC_HDD',
                zone: (p['zone'] as string) || '',
            } as any,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'attach to network' },
        ];
    }
}
