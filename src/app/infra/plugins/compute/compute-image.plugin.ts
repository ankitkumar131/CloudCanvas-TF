import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeImagePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_image';
    readonly category = 'Compute' as const;
    readonly displayName = 'Custom Image';
    readonly description = 'Compute Engine custom image';
    readonly icon = '🖼️';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Image Name', required: true, placeholder: 'my-custom-image',
            },
            source_disk: {
                type: 'string', label: 'Source Disk', placeholder: 'projects/my-project/zones/us-central1-a/disks/my-disk',
            },
            raw_disk_source: {
                type: 'string', label: 'Raw Disk Source', description: 'URL of the raw disk image tarball', placeholder: 'https://storage.googleapis.com/...', group: 'Advanced',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Golden image for web servers', group: 'Advanced',
            },
            family: {
                type: 'string', label: 'Image Family', placeholder: 'my-app-images', group: 'Advanced',
            },
            labels: {
                type: 'string', label: 'Labels', description: 'Comma-separated key=value pairs', placeholder: 'env=prod,version=v2', group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', source_disk: '', raw_disk_source: '', description: '', family: '', labels: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Image name is required.' });
        }
        if (!node.properties['source_disk'] && !node.properties['raw_disk_source']) {
            diags.push({ severity: 'warning', code: 'NO_SOURCE', nodeId: node.id, message: 'No source disk or raw disk source specified. One is typically required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
        };
        if (node.properties['source_disk']) attrs['source_disk'] = node.properties['source_disk'];
        if (node.properties['description']) attrs['description'] = node.properties['description'];
        if (node.properties['family']) attrs['family'] = node.properties['family'];
        if (node.properties['labels']) {
            const labelsStr = node.properties['labels'] as string;
            const labelsObj: Record<string, string> = {};
            labelsStr.split(',').forEach((pair: string) => {
                const [k, v] = pair.split('=').map((s: string) => s.trim());
                if (k && v) labelsObj[k] = v;
            });
            if (Object.keys(labelsObj).length) attrs['labels'] = labelsObj;
        }

        const nestedBlocks: import('../../../core/models/infra-graph.model').TerraformNestedBlock[] = [];
        if (node.properties['raw_disk_source']) {
            nestedBlocks.push({
                type: 'raw_disk',
                attributes: { source: node.properties['raw_disk_source'] as string },
            });
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_image',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks,
        }];
    }
}
