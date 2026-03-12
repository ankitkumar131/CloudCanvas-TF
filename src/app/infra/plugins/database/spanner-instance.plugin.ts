import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class SpannerInstancePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_spanner_instance';
    readonly category = 'Database' as const;
    readonly displayName = 'Cloud Spanner Instance';
    readonly description = 'Globally distributed, horizontally scalable relational database instance';
    readonly icon = '🌐';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Instance Name', required: true, default: '', placeholder: 'my-spanner-instance', group: 'General' },
            config: { type: 'select', label: 'Instance Config', required: false, default: 'regional-us-central1', options: ['regional-us-central1', 'regional-us-east1', 'regional-europe-west1', 'nam-eur-asia1'], group: 'General' },
            display_name: { type: 'string', label: 'Display Name', required: false, default: '', group: 'General' },
            num_nodes: { type: 'number', label: 'Number of Nodes', required: false, default: 1, group: 'Performance' },
            processing_units: { type: 'number', label: 'Processing Units', required: false, default: 0, group: 'Performance' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'key=value', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', config: 'regional-us-central1', display_name: '', num_nodes: 1, processing_units: 0, labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Instance name is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: any = {
            name: (p['name'] as string) || node.name,
            config: (p['config'] as string) || 'regional-us-central1',
            display_name: (p['display_name'] as string) || (p['name'] as string) || node.name,
        };
        if (p['num_nodes'] && (p['num_nodes'] as number) > 0) attrs.num_nodes = p['num_nodes'];
        if (p['processing_units'] && (p['processing_units'] as number) > 0) attrs.processing_units = p['processing_units'];
        if (p['labels']) attrs.labels = p['labels'];
        return [{
            blockType: 'resource', resourceType: 'google_spanner_instance', name: node.name,
            attributes: attrs,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
