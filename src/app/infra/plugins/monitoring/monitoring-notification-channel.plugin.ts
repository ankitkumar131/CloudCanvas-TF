import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class MonitoringNotificationChannelPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_monitoring_notification_channel';
    readonly category = 'Monitoring' as const;
    readonly displayName = 'Notification Channel';
    readonly description = 'Defines how alerts are delivered (email, Slack, PagerDuty, etc.)';
    readonly icon = '📢';

    readonly schema: JsonSchema = {
        properties: {
            display_name: { type: 'string', label: 'Display Name', required: true, default: '', placeholder: 'Ops Team Email', group: 'General' },
            type: { type: 'select', label: 'Type', required: true, default: 'email', options: ['email', 'slack', 'pagerduty', 'webhook_tokenauth', 'sms'], group: 'General' },
            email_address: { type: 'string', label: 'Email Address', required: false, default: '', placeholder: 'ops@example.com', group: 'Email' },
            slack_channel_name: { type: 'string', label: 'Slack Channel', required: false, default: '', placeholder: '#alerts', group: 'Slack' },
            slack_auth_token: { type: 'string', label: 'Slack Auth Token', required: false, default: '', placeholder: 'xoxb-...', group: 'Slack' },
            enabled: { type: 'boolean', label: 'Enabled', required: false, default: true, group: 'General' },
            description: { type: 'string', label: 'Description', required: false, default: '', placeholder: 'Channel description', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { display_name: '', type: 'email', email_address: '', slack_channel_name: '', slack_auth_token: '', enabled: true, description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['display_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'display_name', message: 'Display name is required.' });
        if (!node.properties['type']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'type', message: 'Type is required.' });
        const t = node.properties['type'] as string;
        if (t === 'email' && !node.properties['email_address']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'email_address', message: 'Email address is required for email channels.' });
        if (t === 'slack' && !node.properties['slack_channel_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'slack_channel_name', message: 'Slack channel name is required for Slack channels.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const t = (p['type'] as string) || 'email';
        const attrs: Record<string, any> = {
            display_name: p['display_name'] || node.name,
            type: t,
            enabled: p['enabled'] !== false,
        };
        const labels: Record<string, string> = {};
        if (t === 'email' && p['email_address']) labels['email_address'] = p['email_address'] as string;
        if (t === 'slack') {
            if (p['slack_channel_name']) labels['channel_name'] = p['slack_channel_name'] as string;
        }
        if (Object.keys(labels).length) attrs['labels'] = labels;
        const sensitiveLabels: Record<string, string> = {};
        if (t === 'slack' && p['slack_auth_token']) sensitiveLabels['auth_token'] = p['slack_auth_token'] as string;
        if (Object.keys(sensitiveLabels).length) attrs['sensitive_labels'] = sensitiveLabels;
        if (p['description']) attrs['description'] = p['description'];
        return [{ blockType: 'resource', resourceType: 'google_monitoring_notification_channel', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
