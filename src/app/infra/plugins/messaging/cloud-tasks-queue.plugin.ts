import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class CloudTasksQueuePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_cloud_tasks_queue';
    readonly category = 'Messaging' as const;
    readonly displayName = 'Cloud Tasks Queue';
    readonly description = 'Managed queue for asynchronous task execution';
    readonly icon = '📋';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Queue Name', required: true, default: '', placeholder: 'my-task-queue', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            rate_limit_max_dispatches_per_second: { type: 'number', label: 'Max Dispatches/sec', required: false, default: 500, description: 'Maximum rate of task dispatches per second', group: 'Rate Limits' },
            rate_limit_max_concurrent_dispatches: { type: 'number', label: 'Max Concurrent Dispatches', required: false, default: 1000, description: 'Maximum number of concurrent task dispatches', group: 'Rate Limits' },
            retry_max_attempts: { type: 'number', label: 'Max Retry Attempts', required: false, default: 100, group: 'Retry Config' },
            retry_min_backoff: { type: 'string', label: 'Min Backoff', required: false, default: '0.100s', placeholder: '0.100s', group: 'Retry Config' },
            retry_max_backoff: { type: 'string', label: 'Max Backoff', required: false, default: '3600s', placeholder: '3600s', group: 'Retry Config' },
            retry_max_doublings: { type: 'number', label: 'Max Doublings', required: false, default: 16, group: 'Retry Config' },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', location: 'us-central1', rate_limit_max_dispatches_per_second: 500,
            rate_limit_max_concurrent_dispatches: 1000, retry_max_attempts: 100,
            retry_min_backoff: '0.100s', retry_max_backoff: '3600s', retry_max_doublings: 16,
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Queue name is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        const maxDispatches = node.properties['rate_limit_max_dispatches_per_second'] as number;
        if (maxDispatches !== undefined && maxDispatches <= 0) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'rate_limit_max_dispatches_per_second', message: 'Max dispatches per second must be positive.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: (p['name'] as string) || node.name,
            location: p['location'] || 'us-central1',
            rate_limits: {
                max_dispatches_per_second: p['rate_limit_max_dispatches_per_second'] ?? 500,
                max_concurrent_dispatches: p['rate_limit_max_concurrent_dispatches'] ?? 1000,
            },
            retry_config: {
                max_attempts: p['retry_max_attempts'] ?? 100,
                min_backoff: p['retry_min_backoff'] || '0.100s',
                max_backoff: p['retry_max_backoff'] || '3600s',
                max_doublings: p['retry_max_doublings'] ?? 16,
            },
        };
        return [{ blockType: 'resource', resourceType: 'google_cloud_tasks_queue', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
