import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class BigqueryTablePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_bigquery_table';
    readonly category = 'Analytics' as const;
    readonly displayName = 'BigQuery Table';
    readonly description = 'BigQuery table for structured data storage and querying';
    readonly icon = '📋';

    readonly schema: JsonSchema = {
        properties: {
            table_id: { type: 'string', label: 'Table ID', required: true, default: '', placeholder: 'my_table', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', group: 'General' },
            deletion_protection: { type: 'boolean', label: 'Deletion Protection', required: false, default: true, group: 'General' },
            expiration_time: { type: 'number', label: 'Expiration Time (ms)', required: false, default: undefined, description: 'Time when the table expires in epoch milliseconds', group: 'General' },
            time_partitioning_type: { type: 'select', label: 'Time Partitioning Type', required: false, default: '', options: ['DAY', 'HOUR', 'MONTH', 'YEAR'], group: 'Partitioning' },
            time_partitioning_field: { type: 'string', label: 'Partitioning Field', required: false, default: '', placeholder: 'created_at', group: 'Partitioning' },
            clustering_fields: { type: 'string', label: 'Clustering Fields', required: false, default: '', placeholder: 'field1,field2', description: 'Comma-separated list of clustering fields', group: 'Partitioning' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=data', description: 'Comma-separated key=value labels', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return { table_id: '', description: '', deletion_protection: true, time_partitioning_type: '', time_partitioning_field: '', clustering_fields: '', labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['table_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'table_id', message: 'Table ID is required.' });
        const clusterFields = node.properties['clustering_fields'] as string;
        if (clusterFields) {
            const fields = clusterFields.split(',').map(f => f.trim()).filter(Boolean);
            if (fields.length > 4) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'clustering_fields', message: 'Maximum 4 clustering fields allowed.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            table_id: (p['table_id'] as string) || node.name,
            dataset_id: (() => {
                const datasetEdge = ctx.graph.edges.find(
                    (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_bigquery_dataset'
                );
                return datasetEdge ? { ref: ctx.getNodeReference(datasetEdge.to, 'dataset_id') } : 'DATASET_NOT_CONNECTED';
            })(),
        };
        if (p['description']) attrs['description'] = p['description'];
        if (p['deletion_protection'] !== undefined) attrs['deletion_protection'] = p['deletion_protection'];
        if (p['expiration_time']) attrs['expiration_time'] = p['expiration_time'];
        if (p['time_partitioning_type']) {
            attrs['time_partitioning'] = { type: p['time_partitioning_type'] } as Record<string, any>;
            if (p['time_partitioning_field']) attrs['time_partitioning']['field'] = p['time_partitioning_field'];
        }
        if (p['clustering_fields']) {
            attrs['clustering'] = (p['clustering_fields'] as string).split(',').map(f => f.trim()).filter(Boolean);
        }
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.trim().split('='); if (k && v) labels[k.trim()] = v.trim(); });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        return [{ blockType: 'resource', resourceType: 'google_bigquery_table', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_bigquery_dataset' as ResourceKind, relationship: 'depends_on' as const, label: 'belongs to dataset' }];
    }
}
