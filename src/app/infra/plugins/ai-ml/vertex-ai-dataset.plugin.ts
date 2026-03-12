import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class VertexAiDatasetPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_vertex_ai_dataset';
    readonly category = 'AI / ML' as const;
    readonly displayName = 'Vertex AI Dataset';
    readonly description = 'Dataset for training and managing Vertex AI models';
    readonly icon = '🧠';

    readonly schema: JsonSchema = {
        properties: {
            display_name: { type: 'string', label: 'Display Name', required: true, default: '', placeholder: 'my-dataset', group: 'General' },
            metadata_schema_uri: {
                type: 'select', label: 'Metadata Schema URI', required: true,
                default: 'gs://google-cloud-aiplatform/schema/dataset/metadata/tabular_1.0.0.yaml',
                options: [
                    'gs://google-cloud-aiplatform/schema/dataset/metadata/image_1.0.0.yaml',
                    'gs://google-cloud-aiplatform/schema/dataset/metadata/tabular_1.0.0.yaml',
                    'gs://google-cloud-aiplatform/schema/dataset/metadata/text_1.0.0.yaml',
                ],
                group: 'General',
            },
            region: { type: 'string', label: 'Region', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', group: 'General' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=ml', description: 'Comma-separated key=value labels', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            display_name: '', metadata_schema_uri: 'gs://google-cloud-aiplatform/schema/dataset/metadata/tabular_1.0.0.yaml',
            region: 'us-central1', description: '', labels: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['display_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'display_name', message: 'Display name is required.' });
        if (!node.properties['metadata_schema_uri']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'metadata_schema_uri', message: 'Metadata schema URI is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            display_name: (p['display_name'] as string) || node.name,
            metadata_schema_uri: p['metadata_schema_uri'],
            region: p['region'] || 'us-central1',
        };
        if (p['description']) attrs['description'] = p['description'];
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.trim().split('='); if (k && v) labels[k.trim()] = v.trim(); });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        return [{ blockType: 'resource', resourceType: 'google_vertex_ai_dataset', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
