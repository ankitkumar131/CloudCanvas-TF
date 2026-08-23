import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class MonitoringUptimeCheckPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_monitoring_uptime_check_config';
    readonly category = 'Monitoring' as const;
    readonly displayName = 'Uptime Check';
    readonly description = 'Monitors endpoint availability with periodic HTTP checks';
    readonly icon = '⏰';

    readonly schema: JsonSchema = {
        properties: {
            display_name: { type: 'string', label: 'Display Name', required: true, default: '', placeholder: 'API Health Check', group: 'General' },
            host: { type: 'string', label: 'Host', required: true, default: '', placeholder: 'api.example.com', group: 'General' },
            path: { type: 'string', label: 'Path', required: false, default: '/', placeholder: '/healthz', group: 'General' },
            port: { type: 'number', label: 'Port', required: false, default: 443, group: 'General' },
            period: { type: 'select', label: 'Period', required: false, default: '300s', options: ['60s', '300s', '600s', '900s'], group: 'General' },
            timeout: { type: 'string', label: 'Timeout', required: false, default: '10s', placeholder: '10s', group: 'General' },
            content_type: { type: 'select', label: 'Content Type', required: false, default: '', options: ['URL_ENCODED', 'USER_PROVIDED'], group: 'Advanced' },
            request_method: { type: 'select', label: 'Request Method', required: false, default: 'GET', options: ['GET', 'POST'], group: 'General' },
            checker_type: { type: 'select', label: 'Checker Type', required: false, default: '', options: ['STATIC_IP_CHECKERS', 'VPC_CHECKERS'], group: 'Advanced' },
        },
    };

    defaults(): Record<string, unknown> {
        return { display_name: '', host: '', path: '/', port: 443, period: '300s', timeout: '10s', content_type: '', request_method: 'GET', checker_type: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['display_name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'display_name', message: 'Display name is required.' });
        if (!node.properties['host']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'host', message: 'Host is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const httpCheck: Record<string, any> = {
            path: p['path'] || '/',
            port: p['port'] || 443,
            request_method: p['request_method'] || 'GET',
        };
        if (p['content_type']) httpCheck['content_type'] = p['content_type'];
        const attrs: Record<string, any> = {
            display_name: p['display_name'] || node.name,
            timeout: p['timeout'] || '10s',
            period: p['period'] || '300s',
            monitored_resource: {
                type: 'uptime_url',
                labels: { host: p['host'] },
            },
            http_check: httpCheck,
        };
        if (p['checker_type']) attrs['checker_type'] = p['checker_type'];
        return [{ blockType: 'resource', resourceType: 'google_monitoring_uptime_check_config', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
