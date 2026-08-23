import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeAutoscalerPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_autoscaler';
    readonly category = 'Compute' as const;
    readonly displayName = 'Autoscaler';
    readonly description = 'Compute Engine autoscaler for managed instance groups';
    readonly icon = '📈';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Autoscaler Name', required: true, placeholder: 'web-autoscaler',
            },
            zone: {
                type: 'string', label: 'Zone', required: true, default: 'us-central1-a', placeholder: 'us-central1-a',
            },
            min_replicas: {
                type: 'number', label: 'Min Replicas', default: 1,
            },
            max_replicas: {
                type: 'number', label: 'Max Replicas', default: 10,
            },
            cpu_target: {
                type: 'number', label: 'CPU Utilization Target', default: 0.6, description: 'Target CPU utilization (0.0 - 1.0)',
            },
            cooldown_period: {
                type: 'number', label: 'Cooldown Period (seconds)', default: 60, group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', zone: 'us-central1-a', min_replicas: 1, max_replicas: 10,
            cpu_target: 0.6, cooldown_period: 60,
        };
    }

    validate(node: InfraNode, ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Autoscaler name is required.' });
        }
        if (!node.properties['zone']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'zone', message: 'Zone is required.' });
        }
        const min = (node.properties['min_replicas'] as number) ?? 1;
        const max = (node.properties['max_replicas'] as number) ?? 10;
        if (min > max) {
            diags.push({ severity: 'error', code: 'INVALID_RANGE', nodeId: node.id, message: 'Min replicas cannot exceed max replicas.' });
        }
        const cpuTarget = node.properties['cpu_target'] as number;
        if (cpuTarget && (cpuTarget <= 0 || cpuTarget > 1)) {
            diags.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'cpu_target', message: 'CPU target must be between 0.0 and 1.0.' });
        }
        const hasGroupEdge = ctx.graph.edges.some(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_instance_group_manager'
        );
        if (!hasGroupEdge) {
            diags.push({
                severity: 'warning', code: 'NO_TARGET', nodeId: node.id,
                message: 'Autoscaler has no instance group manager connected.',
                remediation: 'Connect this autoscaler to an Instance Group Manager node.',
            });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            zone: node.properties['zone'] || 'us-central1-a',
        };

        const groupEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_instance_group_manager'
        );
        if (groupEdge) {
            attrs['target'] = { ref: ctx.getNodeReference(groupEdge.to, 'id') };
        }

        const nestedBlocks: import('../../../core/models/infra-graph.model').TerraformNestedBlock[] = [];
        nestedBlocks.push({
            type: 'autoscaling_policy',
            attributes: {
                min_replicas: (node.properties['min_replicas'] as number) ?? 1,
                max_replicas: (node.properties['max_replicas'] as number) ?? 10,
                cooldown_period: (node.properties['cooldown_period'] as number) ?? 60,
                cpu_utilization_target: (node.properties['cpu_target'] as number) ?? 0.6,
            },
        });

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_autoscaler',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [{ targetKind: 'google_compute_instance_group_manager', relationship: 'scales', label: 'scales instance group' }];
    }
}
