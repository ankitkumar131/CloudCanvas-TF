import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class MonitoringAlertPolicyPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_monitoring_alert_policy';
    readonly category = 'Monitoring' as const;
    readonly displayName = 'Monitoring Alert Policy';
    readonly description = 'Defines alerting rules based on metric conditions';
    readonly icon = '🚨';

    readonly schema: JsonSchema = {
        properties: {
            display_name: { type: 'string', label: 'Display Name', required: true, default: '', placeholder: 'High CPU Alert', group: 'General' },
            combiner: { type: 'select', label: 'Combiner', required: false, default: 'OR', options: ['OR', 'AND', 'AND_WITH_MATCHING_RESOURCE'], group: 'General' },
            enabled: { type: 'boolean', label: 'Enabled', required: false, default: true, group: 'General' },
            severity: { type: 'select', label: 'Severity', required: false, default: 'WARNING', options: ['CRITICAL', 'ERROR', 'WARNING'], group: 'General' },
            condition_display_name: { type: 'string', label: 'Condition Display Name', required: false, default: '', placeholder: 'CPU utilization above threshold', group: 'Condition' },
            condition_filter: { type: 'string', label: 'Condition Filter', required: true, default: '', placeholder: 'metric.type = "compute.googleapis.com/instance/cpu/utilization"', group: 'Condition' },
            condition_duration: { type: 'string', label: 'Condition Duration', required: false, default: '60s', placeholder: '60s', group: 'Condition' },
            condition_comparison: { type: 'select', label: 'Comparison', required: false, default: 'COMPARISON_GT', options: ['COMPARISON_GT', 'COMPARISON_LT', 'COMPARISON_GE', 'COMPARISON_LE'], group: 'Condition' },
            condition_threshold_value: { type: 'number', label: 'Threshold Value', required: false, default: 0, placeholder: '0.8', group: 'Condition' },
        },
    };

    defaults(): Record<string, unknown> {
        return { display_name: '', combiner: 'OR', enabled: true, severity: 'WARNING', condition_display_name: '', condition_filter: '', condition_duration: '60s', condition_comparison: 'COMPARISON_GT', condition_threshold_value: 0 };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['display_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'display_name', message: 'Display name is required.' });
        if (!node.properties['condition_filter']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'condition_filter', message: 'Condition filter is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const condition: Record<string, any> = {
            display_name: p['condition_display_name'] || p['display_name'] || node.name,
            condition_threshold: {
                filter: p['condition_filter'],
                duration: p['condition_duration'] || '60s',
                comparison: p['condition_comparison'] || 'COMPARISON_GT',
                threshold_value: p['condition_threshold_value'] || 0,
            },
        };
        const attrs: Record<string, any> = {
            display_name: p['display_name'] || node.name,
            combiner: p['combiner'] || 'OR',
            enabled: p['enabled'] !== false,
            conditions: [condition],
        };
        if (p['severity']) attrs['severity'] = p['severity'];
        return [{ blockType: 'resource', resourceType: 'google_monitoring_alert_policy', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_monitoring_notification_channel' as ResourceKind, relationship: 'notification' as const, label: 'notify channel' }];
    }
}
