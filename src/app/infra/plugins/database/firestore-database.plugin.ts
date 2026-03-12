import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class FirestoreDatabasePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_firestore_database';
    readonly category = 'Database' as const;
    readonly displayName = 'Firestore Database';
    readonly description = 'Cloud Firestore serverless NoSQL document database';
    readonly icon = '🔥';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Database Name', required: true, default: '(default)', placeholder: '(default)', group: 'General' },
            location_id: { type: 'string', label: 'Location', required: true, default: '', placeholder: 'us-east1', group: 'General' },
            type: { type: 'select', label: 'Database Type', required: false, default: 'FIRESTORE_NATIVE', options: ['FIRESTORE_NATIVE', 'DATASTORE_MODE'], group: 'General' },
            concurrency_mode: { type: 'select', label: 'Concurrency Mode', required: false, default: 'OPTIMISTIC', options: ['OPTIMISTIC', 'PESSIMISTIC', 'OPTIMISTIC_WITH_ENTITY_GROUPS'], group: 'General' },
            deletion_policy: { type: 'select', label: 'Deletion Policy', required: false, default: 'DELETE', options: ['DELETE', 'ABANDON'], group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '(default)', location_id: '', type: 'FIRESTORE_NATIVE', concurrency_mode: 'OPTIMISTIC', deletion_policy: 'DELETE' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Database name is required.' });
        if (!node.properties['location_id']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location_id', message: 'Location is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        return [{
            blockType: 'resource', resourceType: 'google_firestore_database', name: node.name,
            attributes: {
                name: (p['name'] as string) || '(default)',
                location_id: (p['location_id'] as string) || '',
                type: (p['type'] as string) || 'FIRESTORE_NATIVE',
                concurrency_mode: (p['concurrency_mode'] as string) || 'OPTIMISTIC',
                deletion_policy: (p['deletion_policy'] as string) || 'DELETE',
            } as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
