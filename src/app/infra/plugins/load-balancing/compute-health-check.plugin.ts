import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeHealthCheckPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_health_check';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Health Check';
    readonly description = 'Health check for load balancer backends';
    readonly icon = '💓';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Health Check Name', required: true, placeholder: 'my-health-check',
            },
            check_interval_sec: {
                type: 'number', label: 'Check Interval (sec)', default: 5,
            },
            timeout_sec: {
                type: 'number', label: 'Timeout (sec)', default: 5,
            },
            healthy_threshold: {
                type: 'number', label: 'Healthy Threshold', default: 2,
            },
            unhealthy_threshold: {
                type: 'number', label: 'Unhealthy Threshold', default: 2,
            },
            tcp_health_check_port: {
                type: 'number', label: 'TCP Health Check Port', default: 80,
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Health check',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', check_interval_sec: 5, timeout_sec: 5,
            healthy_threshold: 2, unhealthy_threshold: 2,
            tcp_health_check_port: 80, description: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Health check name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            check_interval_sec: node.properties['check_interval_sec'] ?? 5,
            timeout_sec: node.properties['timeout_sec'] ?? 5,
            healthy_threshold: node.properties['healthy_threshold'] ?? 2,
            unhealthy_threshold: node.properties['unhealthy_threshold'] ?? 2,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const nestedBlocks: import('../../../core/models/infra-graph.model').TerraformNestedBlock[] = [];
        nestedBlocks.push({
            type: 'tcp_health_check',
            attributes: {
                port: (node.properties['tcp_health_check_port'] as number) ?? 80,
            },
        });

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_health_check',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks,
        }];
    }
}
