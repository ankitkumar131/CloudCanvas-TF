import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class LoggingMetricPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_logging_metric';
    readonly category = 'Monitoring' as const;
    readonly displayName = 'Logging Metric';
    readonly description = 'Creates log-based metrics from Cloud Logging filters';
    readonly icon = '📊';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Name', required: true, default: '', placeholder: 'error-count', group: 'General' },
            filter: { type: 'string', label: 'Filter', required: true, default: '', placeholder: 'resource.type="gce_instance"', group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'Counts error log entries', group: 'General' },
            metric_kind: { type: 'select', label: 'Metric Kind', required: false, default: 'DELTA', options: ['DELTA', 'GAUGE', 'CUMULATIVE'], group: 'General' },
            value_type: { type: 'select', label: 'Value Type', required: false, default: 'INT64', options: ['INT64', 'DOUBLE', 'DISTRIBUTION'], group: 'General' },
            unit: { type: 'string', label: 'Unit', required: false, default: '1', placeholder: '1', group: 'General' },
            bucket_options_linear_num_buckets: { type: 'number', label: 'Linear Buckets Count', required: false, default: 0, group: 'Distribution' },
            bucket_options_linear_width: { type: 'number', label: 'Linear Bucket Width', required: false, default: 0, group: 'Distribution' },
            bucket_options_linear_offset: { type: 'number', label: 'Linear Bucket Offset', required: false, default: 0, group: 'Distribution' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', filter: '', description: '', metric_kind: 'DELTA', value_type: 'INT64', unit: '1', bucket_options_linear_num_buckets: 0, bucket_options_linear_width: 0, bucket_options_linear_offset: 0 };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Name is required.' });
        if (!node.properties['filter']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'filter', message: 'Filter is required.' });
        const vt = node.properties['value_type'] as string;
        if (vt === 'DISTRIBUTION') {
            const numBuckets = node.properties['bucket_options_linear_num_buckets'] as number;
            if (!numBuckets || numBuckets <= 0) d.push({ severity: 'warning', code: 'RECOMMENDED_FIELD', nodeId: node.id, field: 'bucket_options_linear_num_buckets', message: 'Bucket count is recommended for DISTRIBUTION value type.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: p['name'] || node.name,
            filter: p['filter'],
        };
        if (p['description']) attrs['description'] = p['description'];
        attrs['metric_descriptor'] = {
            metric_kind: p['metric_kind'] || 'DELTA',
            value_type: p['value_type'] || 'INT64',
            unit: p['unit'] || '1',
        };
        const vt = p['value_type'] as string;
        if (vt === 'DISTRIBUTION') {
            const numBuckets = p['bucket_options_linear_num_buckets'] as number;
            const width = p['bucket_options_linear_width'] as number;
            const offset = p['bucket_options_linear_offset'] as number;
            if (numBuckets && numBuckets > 0) {
                attrs['bucket_options'] = {
                    linear_buckets: {
                        num_finite_buckets: numBuckets,
                        width: width || 1,
                        offset: offset || 0,
                    },
                };
            }
        }
        return [{ blockType: 'resource', resourceType: 'google_logging_metric', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
