import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class SpannerDatabasePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_spanner_database';
    readonly category = 'Database' as const;
    readonly displayName = 'Cloud Spanner Database';
    readonly description = 'A database within a Cloud Spanner instance';
    readonly icon = '💾';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Database Name', required: true, default: '', placeholder: 'my-spanner-db', group: 'General' },
            version_retention_period: { type: 'string', label: 'Version Retention Period', required: false, default: '1h', group: 'General' },
            deletion_protection: { type: 'boolean', label: 'Deletion Protection', required: false, default: true, group: 'Security' },
            database_dialect: { type: 'select', label: 'Database Dialect', required: false, default: 'GOOGLE_STANDARD_SQL', options: ['GOOGLE_STANDARD_SQL', 'POSTGRESQL'], group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', version_retention_period: '1h', deletion_protection: true, database_dialect: 'GOOGLE_STANDARD_SQL' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Database name is required.' });
        if (!node.properties['deletion_protection']) d.push({ severity: 'warning', code: 'NO_DELETION_PROTECTION', nodeId: node.id, message: 'Deletion protection is disabled.', remediation: 'Enable for production databases.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            version_retention_period: (p['version_retention_period'] as string) || '1h',
            deletion_protection: p['deletion_protection'] !== false,
            database_dialect: (p['database_dialect'] as string) || 'GOOGLE_STANDARD_SQL',
        };

        // Resolve Spanner instance from edge
        const instanceEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_spanner_instance'
        );
        if (instanceEdge) {
            attrs['instance'] = { ref: ctx.getNodeReference(instanceEdge.to, 'name') };
        } else {
            attrs['instance'] = 'INSTANCE_NAME_NOT_CONNECTED';
        }

        return [{
            blockType: 'resource', resourceType: 'google_spanner_database', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_spanner_instance' as ResourceKind, relationship: 'depends_on' as const, label: 'belongs to instance' }];
    }
}
