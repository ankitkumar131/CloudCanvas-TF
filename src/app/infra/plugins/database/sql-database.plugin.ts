import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class SqlDatabasePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_sql_database';
    readonly category = 'Database' as const;
    readonly displayName = 'Cloud SQL Database';
    readonly description = 'A database within a Cloud SQL instance';
    readonly icon = '🗄️';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Database Name', required: true, default: '', placeholder: 'my-database', group: 'General' },
            charset: { type: 'string', label: 'Character Set', required: false, default: 'utf8', group: 'General' },
            collation: { type: 'string', label: 'Collation', required: false, default: 'utf8_general_ci', group: 'General' },
            deletion_policy: { type: 'select', label: 'Deletion Policy', required: false, default: 'DELETE', options: ['DELETE', 'ABANDON'], group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', charset: 'utf8', collation: 'utf8_general_ci', deletion_policy: 'DELETE' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Database name is required.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, unknown> = {
            name: (p['name'] as string) || node.name,
            charset: (p['charset'] as string) || 'utf8',
            collation: (p['collation'] as string) || 'utf8_general_ci',
            deletion_policy: (p['deletion_policy'] as string) || 'DELETE',
        };

        // Resolve SQL instance from edge
        const instanceEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_sql_database_instance'
        );
        if (instanceEdge) {
            attrs['instance'] = { ref: ctx.getNodeReference(instanceEdge.to, 'name') };
        } else {
            attrs['instance'] = 'INSTANCE_NAME_NOT_CONNECTED';
        }

        return [{
            blockType: 'resource', resourceType: 'google_sql_database', name: node.name,
            attributes: attrs as any,
            nestedBlocks: [],
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_sql_database_instance' as ResourceKind, relationship: 'depends_on' as const, label: 'belongs to instance' }];
    }
}
