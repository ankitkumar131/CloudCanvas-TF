import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class BigqueryDatasetPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_bigquery_dataset';
    readonly category = 'Analytics' as const;
    readonly displayName = 'BigQuery Dataset';
    readonly description = 'BigQuery dataset for organizing tables and views';
    readonly icon = '📊';

    readonly schema: JsonSchema = {
        properties: {
            dataset_id: { type: 'string', label: 'Dataset ID', required: true, default: '', placeholder: 'my_dataset', group: 'General' },
            friendly_name: { type: 'string', label: 'Friendly Name', required: false, default: '', placeholder: 'My Dataset', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', group: 'General' },
            location: { type: 'select', label: 'Location', required: false, default: 'US', options: ['US', 'EU', 'us-central1', 'us-east1', 'europe-west1'], group: 'General' },
            default_table_expiration_ms: { type: 'number', label: 'Default Table Expiration (ms)', required: false, default: undefined, description: 'Default expiration time for new tables in milliseconds', group: 'Settings' },
            default_partition_expiration_ms: { type: 'number', label: 'Default Partition Expiration (ms)', required: false, default: undefined, description: 'Default partition expiration in milliseconds', group: 'Settings' },
            delete_contents_on_destroy: { type: 'boolean', label: 'Delete Contents on Destroy', required: false, default: false, description: 'Delete all tables when destroying the dataset', group: 'Settings' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=data', description: 'Comma-separated key=value labels', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return { dataset_id: '', friendly_name: '', description: '', location: 'US', delete_contents_on_destroy: false, labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['dataset_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'dataset_id', message: 'Dataset ID is required.' });
        const datasetId = node.properties['dataset_id'] as string;
        if (datasetId && !/^[a-zA-Z_][a-zA-Z0-9_]{0,1023}$/.test(datasetId)) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'dataset_id', message: 'Dataset ID must start with a letter or underscore and contain only alphanumeric characters and underscores.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = { dataset_id: (p['dataset_id'] as string) || node.name };
        if (p['friendly_name']) attrs['friendly_name'] = p['friendly_name'];
        if (p['description']) attrs['description'] = p['description'];
        if (p['location']) attrs['location'] = p['location'];
        if (p['default_table_expiration_ms']) attrs['default_table_expiration_ms'] = p['default_table_expiration_ms'];
        if (p['default_partition_expiration_ms']) attrs['default_partition_expiration_ms'] = p['default_partition_expiration_ms'];
        if (p['delete_contents_on_destroy']) attrs['delete_contents_on_destroy'] = true;
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.trim().split('='); if (k && v) labels[k.trim()] = v.trim(); });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        return [{ blockType: 'resource', resourceType: 'google_bigquery_dataset', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
