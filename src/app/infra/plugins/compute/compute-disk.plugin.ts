import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeDiskPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_disk';
    readonly category = 'Compute' as const;
    readonly displayName = 'Persistent Disk';
    readonly description = 'Compute Engine persistent disk';
    readonly icon = '💿';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Disk Name', required: true, placeholder: 'my-disk',
            },
            size_gb: {
                type: 'number', label: 'Size (GB)', default: 100,
            },
            type: {
                type: 'select', label: 'Disk Type', required: false,
                options: ['pd-standard', 'pd-balanced', 'pd-ssd'],
                default: 'pd-balanced',
            },
            zone: {
                type: 'string', label: 'Zone', required: true, default: 'us-central1-a', placeholder: 'us-central1-a',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Data disk', group: 'Advanced',
            },
            physical_block_size_bytes: {
                type: 'select', label: 'Physical Block Size (bytes)',
                options: ['4096', '16384'],
                group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', size_gb: 100, type: 'pd-balanced', zone: 'us-central1-a',
            description: '', physical_block_size_bytes: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Disk name is required.' });
        }
        if (!node.properties['zone']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'zone', message: 'Zone is required.' });
        }
        const sizeGb = node.properties['size_gb'] as number;
        if (sizeGb && sizeGb < 10) {
            diags.push({ severity: 'warning', code: 'SMALL_DISK', nodeId: node.id, field: 'size_gb', message: 'Disk size is very small (< 10 GB). Performance may be limited.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            zone: node.properties['zone'] || 'us-central1-a',
        };
        if (node.properties['size_gb']) attrs['size'] = node.properties['size_gb'];
        if (node.properties['type']) attrs['type'] = node.properties['type'];
        if (node.properties['description']) attrs['description'] = node.properties['description'];
        if (node.properties['physical_block_size_bytes']) {
            attrs['physical_block_size_bytes'] = Number(node.properties['physical_block_size_bytes']);
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_disk',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks: [],
        }];
    }
}
