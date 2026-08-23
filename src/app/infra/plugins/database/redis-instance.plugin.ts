import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class RedisInstancePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_redis_instance';
    readonly category = 'Database' as const;
    readonly displayName = 'Memorystore for Redis';
    readonly description = 'Fully managed in-memory data store for Redis';
    readonly icon = '⚡';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Instance Name', required: true, default: '', placeholder: 'my-redis', group: 'General' },
            tier: { type: 'select', label: 'Tier', required: false, default: 'BASIC', options: ['BASIC', 'STANDARD_HA'], group: 'General' },
            memory_size_gb: { type: 'number', label: 'Memory Size (GB)', required: true, default: 1, group: 'Performance' },
            region: { type: 'string', label: 'Region', required: true, default: 'us-central1', group: 'General' },
            redis_version: { type: 'select', label: 'Redis Version', required: false, default: 'REDIS_7_0', options: ['REDIS_7_0', 'REDIS_6_X'], group: 'General' },
            auth_enabled: { type: 'boolean', label: 'Auth Enabled', required: false, default: false, group: 'Security' },
            transit_encryption_mode: { type: 'select', label: 'Transit Encryption', required: false, default: 'DISABLED', options: ['DISABLED', 'SERVER_AUTHENTICATION'], group: 'Security' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', tier: 'BASIC', memory_size_gb: 1, region: 'us-central1', redis_version: 'REDIS_7_0', auth_enabled: false, transit_encryption_mode: 'DISABLED' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Instance name is required.' });
        if (!node.properties['memory_size_gb']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'memory_size_gb', message: 'Memory size is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        return [{
            blockType: 'resource', resourceType: 'google_redis_instance', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                tier: (p['tier'] as string) || 'BASIC',
                memory_size_gb: (p['memory_size_gb'] as number) || 1,
                region: (p['region'] as string) || 'us-central1',
                redis_version: (p['redis_version'] as string) || 'REDIS_7_0',
                auth_enabled: p['auth_enabled'] === true,
                transit_encryption_mode: (p['transit_encryption_mode'] as string) || 'DISABLED',
            } as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
