import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class CloudFunctionsPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_cloudfunctions2_function';
    readonly category = 'Serverless' as const;
    readonly displayName = 'Cloud Functions (2nd Gen)';
    readonly description = 'Event-driven serverless functions (2nd generation)';
    readonly icon = '⚡';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Function Name', required: true, default: '', placeholder: 'my-function', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', group: 'General' },
            runtime: { type: 'select', label: 'Runtime', required: true, default: 'nodejs20', options: ['nodejs20', 'nodejs18', 'python312', 'python311', 'go122', 'java17', 'dotnet8'], group: 'General' },
            entry_point: { type: 'string', label: 'Entry Point', required: true, default: '', placeholder: 'helloWorld', group: 'General' },
            source_bucket: { type: 'string', label: 'Source Bucket', required: false, default: '', group: 'Source' },
            source_object: { type: 'string', label: 'Source Object', required: false, default: '', group: 'Source' },
            available_memory: { type: 'select', label: 'Available Memory', required: false, default: '256Mi', options: ['128Mi', '256Mi', '512Mi', '1Gi', '2Gi'], group: 'Resources' },
            available_cpu: { type: 'select', label: 'Available CPU', required: false, default: '0.167', options: ['0.083', '0.167', '1', '2'], group: 'Resources' },
            max_instance_count: { type: 'number', label: 'Max Instances', required: false, default: 100, group: 'Scaling' },
            min_instance_count: { type: 'number', label: 'Min Instances', required: false, default: 0, group: 'Scaling' },
            timeout_seconds: { type: 'number', label: 'Timeout (seconds)', required: false, default: 60, group: 'General' },
            trigger_type: { type: 'select', label: 'Trigger Type', required: false, default: 'HTTP', options: ['HTTP', 'PUBSUB', 'STORAGE'], group: 'Trigger' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', location: 'us-central1', runtime: 'nodejs20', entry_point: '', source_bucket: '', source_object: '', available_memory: '256Mi', available_cpu: '0.167', max_instance_count: 100, min_instance_count: 0, timeout_seconds: 60, trigger_type: 'HTTP' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Function name is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        if (!node.properties['runtime']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'runtime', message: 'Runtime is required.' });
        if (!node.properties['entry_point']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'entry_point', message: 'Entry point is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const nestedBlocks: any[] = [
            {
                type: 'build_config',
                attributes: {
                    runtime: (p['runtime'] as string) || 'nodejs20',
                    entry_point: (p['entry_point'] as string) || '',
                } as any,
                nestedBlocks: p['source_bucket'] ? [{
                    type: 'source',
                    attributes: {} as any,
                    nestedBlocks: [{
                        type: 'storage_source',
                        attributes: {
                            bucket: (p['source_bucket'] as string) || '',
                            object: (p['source_object'] as string) || '',
                        } as any,
                    }],
                }] : [],
            },
            {
                type: 'service_config',
                attributes: {
                    available_memory: (p['available_memory'] as string) || '256Mi',
                    available_cpu: (p['available_cpu'] as string) || '0.167',
                    max_instance_count: (p['max_instance_count'] as number) ?? 100,
                    min_instance_count: (p['min_instance_count'] as number) ?? 0,
                    timeout_seconds: (p['timeout_seconds'] as number) || 60,
                } as any,
            },
        ];
        return [{
            blockType: 'resource', resourceType: 'google_cloudfunctions2_function', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                location: (p['location'] as string) || 'us-central1',
            } as any,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_storage_bucket' as ResourceKind, relationship: 'depends_on' as const, label: 'source from bucket' },
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
        ];
    }
}
