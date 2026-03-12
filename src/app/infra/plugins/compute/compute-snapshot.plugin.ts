import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeSnapshotPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_snapshot';
    readonly category = 'Compute' as const;
    readonly displayName = 'Disk Snapshot';
    readonly description = 'Compute Engine disk snapshot';
    readonly icon = '📸';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Snapshot Name', required: true, placeholder: 'my-snapshot',
            },
            source_disk: {
                type: 'string', label: 'Source Disk', required: true, placeholder: 'projects/my-project/zones/us-central1-a/disks/my-disk',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Weekly backup snapshot', group: 'Advanced',
            },
            storage_locations: {
                type: 'string', label: 'Storage Locations', description: 'Comma-separated regions (e.g. us-central1,us-east1)', placeholder: 'us-central1', group: 'Advanced',
            },
            labels: {
                type: 'string', label: 'Labels', description: 'Comma-separated key=value pairs', placeholder: 'env=prod,team=infra', group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', source_disk: '', description: '', storage_locations: '', labels: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Snapshot name is required.' });
        }
        if (!node.properties['source_disk']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'source_disk', message: 'Source disk is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            source_disk: node.properties['source_disk'],
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];
        if (node.properties['storage_locations']) {
            const locs = (node.properties['storage_locations'] as string).split(',').map((s: string) => s.trim()).filter(Boolean);
            if (locs.length) attrs['storage_locations'] = locs;
        }
        if (node.properties['labels']) {
            const labelsStr = node.properties['labels'] as string;
            const labelsObj: Record<string, string> = {};
            labelsStr.split(',').forEach((pair: string) => {
                const [k, v] = pair.split('=').map((s: string) => s.trim());
                if (k && v) labelsObj[k] = v;
            });
            if (Object.keys(labelsObj).length) attrs['labels'] = labelsObj;
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_snapshot',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks: [],
        }];
    }
}
