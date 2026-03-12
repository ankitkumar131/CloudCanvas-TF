import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeInstanceGroupManagerPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_instance_group_manager';
    readonly category = 'Compute' as const;
    readonly displayName = 'Instance Group Manager';
    readonly description = 'Compute Engine managed instance group';
    readonly icon = '👥';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Group Name', required: true, placeholder: 'web-group',
            },
            base_instance_name: {
                type: 'string', label: 'Base Instance Name', required: true, placeholder: 'web',
            },
            zone: {
                type: 'string', label: 'Zone', required: true, default: 'us-central1-a', placeholder: 'us-central1-a',
            },
            target_size: {
                type: 'number', label: 'Target Size', default: 1,
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Managed group for web servers', group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', base_instance_name: '', zone: 'us-central1-a', target_size: 1, description: '',
        };
    }

    validate(node: InfraNode, ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Group name is required.' });
        }
        if (!node.properties['base_instance_name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'base_instance_name', message: 'Base instance name is required.' });
        }
        if (!node.properties['zone']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'zone', message: 'Zone is required.' });
        }
        const hasTemplateEdge = ctx.graph.edges.some(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_instance_template'
        );
        if (!hasTemplateEdge) {
            diags.push({
                severity: 'warning', code: 'NO_TEMPLATE', nodeId: node.id,
                message: 'Instance group manager has no instance template connected.',
                remediation: 'Connect this group manager to an Instance Template node.',
            });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
            base_instance_name: node.properties['base_instance_name'] || node.name,
            zone: node.properties['zone'] || 'us-central1-a',
            target_size: node.properties['target_size'] ?? 1,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const nestedBlocks: import('../../../core/models/infra-graph.model').TerraformNestedBlock[] = [];
        const templateEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_instance_template'
        );
        if (templateEdge) {
            nestedBlocks.push({
                type: 'version',
                attributes: {
                    instance_template: { ref: ctx.getNodeReference(templateEdge.to, 'id') },
                },
            });
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_instance_group_manager',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [{ targetKind: 'google_compute_instance_template', relationship: 'uses_template', label: 'uses instance template' }];
    }
}
