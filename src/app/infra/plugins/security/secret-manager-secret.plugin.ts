import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class SecretManagerSecretPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_secret_manager_secret';
    readonly category = 'Security' as const;
    readonly displayName = 'Secret Manager Secret';
    readonly description = 'Manages secrets in Google Cloud Secret Manager';
    readonly icon = '🤫';

    readonly schema: JsonSchema = {
        properties: {
            secret_id: { type: 'string', label: 'Secret ID', required: true, default: '', placeholder: 'my-secret', group: 'General' },
            replication_type: { type: 'select', label: 'Replication Type', required: false, default: 'automatic', options: ['automatic', 'user_managed'], group: 'General' },
            replication_locations: { type: 'string', label: 'Replication Locations', required: false, default: '', placeholder: 'us-central1,us-east1', description: 'Comma-separated locations for user_managed replication', group: 'User Managed' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=security', group: 'General' },
            ttl: { type: 'string', label: 'TTL', required: false, default: '', placeholder: '86400s', group: 'Advanced' },
            expire_time: { type: 'string', label: 'Expire Time', required: false, default: '', placeholder: '2026-12-31T23:59:59Z', group: 'Advanced' },
        },
    };

    defaults(): Record<string, unknown> {
        return { secret_id: '', replication_type: 'automatic', replication_locations: '', labels: '', ttl: '', expire_time: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['secret_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'secret_id', message: 'Secret ID is required.' });
        const repType = node.properties['replication_type'] as string;
        if (repType === 'user_managed' && !node.properties['replication_locations']) {
            d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'replication_locations', message: 'Replication locations are required for user_managed replication.' });
        }
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            secret_id: p['secret_id'] || node.name,
        };
        const repType = (p['replication_type'] as string) || 'automatic';
        if (repType === 'automatic') {
            attrs['replication'] = { auto: {} };
        } else {
            const locations = ((p['replication_locations'] as string) || '').split(',').map(s => s.trim()).filter(Boolean);
            attrs['replication'] = { user_managed: { replicas: locations.map(l => ({ location: l })) } };
        }
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.split('=').map(s => s.trim()); if (k && v) labels[k] = v; });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        if (p['ttl']) attrs['ttl'] = p['ttl'];
        if (p['expire_time']) attrs['expire_time'] = p['expire_time'];
        return [{ blockType: 'resource', resourceType: 'google_secret_manager_secret', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
