import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class AppEnginePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_app_engine_application';
    readonly category = 'Serverless' as const;
    readonly displayName = 'App Engine Application';
    readonly description = 'Google App Engine application';
    readonly icon = '🚀';

    readonly schema: JsonSchema = {
        properties: {
            location_id: { type: 'string', label: 'Location', required: true, default: '', placeholder: 'us-central', group: 'General' },
            serving_status: { type: 'select', label: 'Serving Status', required: false, default: 'SERVING', options: ['SERVING', 'USER_DISABLED'], group: 'General' },
            database_type: { type: 'select', label: 'Database Type', required: false, default: 'CLOUD_FIRESTORE', options: ['CLOUD_DATASTORE_COMPATIBILITY', 'CLOUD_FIRESTORE'], group: 'General' },
            feature_settings_split_health_checks: { type: 'boolean', label: 'Split Health Checks', required: false, default: true, description: 'Enable split health checks', group: 'Features' },
        },
    };

    defaults(): Record<string, unknown> {
        return { location_id: '', serving_status: 'SERVING', database_type: 'CLOUD_FIRESTORE', feature_settings_split_health_checks: true };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['location_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location_id', message: 'Location is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        return [{
            blockType: 'resource', resourceType: 'google_app_engine_application', name: node.name,
            attributes: {
                location_id: (p['location_id'] as string) || '',
                serving_status: (p['serving_status'] as string) || 'SERVING',
                database_type: (p['database_type'] as string) || 'CLOUD_FIRESTORE',
            } as any,
            nestedBlocks: [{
                type: 'feature_settings',
                attributes: {
                    split_health_checks: p['feature_settings_split_health_checks'] !== false,
                } as any,
            }],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
