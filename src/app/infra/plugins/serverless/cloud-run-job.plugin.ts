import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class CloudRunJobPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_cloud_run_v2_job';
    readonly category = 'Serverless' as const;
    readonly displayName = 'Cloud Run Job';
    readonly description = 'Serverless container job that runs to completion';
    readonly icon = '⏱️';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Job Name', required: true, default: '', placeholder: 'my-job', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', group: 'General' },
            container_image: { type: 'string', label: 'Container Image', required: true, default: '', placeholder: 'gcr.io/project/image:tag', group: 'Container' },
            task_count: { type: 'number', label: 'Task Count', required: false, default: 1, group: 'Execution' },
            max_retries: { type: 'number', label: 'Max Retries', required: false, default: 3, group: 'Execution' },
            timeout: { type: 'string', label: 'Timeout', required: false, default: '600s', group: 'Execution' },
            cpu: { type: 'select', label: 'CPU', required: false, default: '1', options: ['1', '2', '4'], group: 'Resources' },
            memory: { type: 'select', label: 'Memory', required: false, default: '512Mi', options: ['512Mi', '1Gi', '2Gi', '4Gi'], group: 'Resources' },
            execution_environment: { type: 'select', label: 'Execution Environment', required: false, default: 'EXECUTION_ENVIRONMENT_GEN2', options: ['EXECUTION_ENVIRONMENT_GEN1', 'EXECUTION_ENVIRONMENT_GEN2'], group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', location: 'us-central1', container_image: '', task_count: 1, max_retries: 3, timeout: '600s', cpu: '1', memory: '512Mi', execution_environment: 'EXECUTION_ENVIRONMENT_GEN2' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Job name is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        if (!node.properties['container_image']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'container_image', message: 'Container image is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        return [{
            blockType: 'resource', resourceType: 'google_cloud_run_v2_job', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                location: (p['location'] as string) || 'us-central1',
                launch_stage: 'GA',
            } as any,
            nestedBlocks: [{
                type: 'template',
                attributes: {
                    task_count: (p['task_count'] as number) || 1,
                    max_retries: (p['max_retries'] as number) || 3,
                    timeout: (p['timeout'] as string) || '600s',
                    execution_environment: (p['execution_environment'] as string) || 'EXECUTION_ENVIRONMENT_GEN2',
                    'containers.image': (p['container_image'] as string) || '',
                    'containers.resources.limits.cpu': (p['cpu'] as string) || '1',
                    'containers.resources.limits.memory': (p['memory'] as string) || '512Mi',
                } as any,
            }],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
            { targetKind: 'google_vpc_access_connector' as ResourceKind, relationship: 'network_attachment' as const, label: 'attach to VPC connector' },
        ];
    }
}
