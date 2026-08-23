import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ContainerNodePoolPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_container_node_pool';
    readonly category = 'Kubernetes' as const;
    readonly displayName = 'GKE Node Pool';
    readonly description = 'A node pool within a Google Kubernetes Engine cluster';
    readonly icon = '🏊';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Node Pool Name', required: true, default: '', placeholder: 'default-pool', group: 'General' },
            node_count: { type: 'number', label: 'Node Count', required: false, default: 3, group: 'General' },
            machine_type: { type: 'select', label: 'Machine Type', required: false, default: 'e2-medium', options: ['e2-medium', 'e2-standard-2', 'e2-standard-4', 'n2-standard-2', 'n2-standard-4'], group: 'General' },
            disk_size_gb: { type: 'number', label: 'Disk Size (GB)', required: false, default: 100, group: 'General' },
            disk_type: { type: 'select', label: 'Disk Type', required: false, default: 'pd-standard', options: ['pd-standard', 'pd-balanced', 'pd-ssd'], group: 'General' },
            preemptible: { type: 'boolean', label: 'Preemptible', required: false, default: false, group: 'General' },
            spot: { type: 'boolean', label: 'Spot', required: false, default: false, group: 'General' },
            auto_repair: { type: 'boolean', label: 'Auto Repair', required: false, default: true, group: 'Management' },
            auto_upgrade: { type: 'boolean', label: 'Auto Upgrade', required: false, default: true, group: 'Management' },
            min_node_count: { type: 'number', label: 'Min Node Count', required: false, default: 0, group: 'Autoscaling' },
            max_node_count: { type: 'number', label: 'Max Node Count', required: false, default: 0, group: 'Autoscaling' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', node_count: 3, machine_type: 'e2-medium', disk_size_gb: 100, disk_type: 'pd-standard', preemptible: false, spot: false, auto_repair: true, auto_upgrade: true, min_node_count: 0, max_node_count: 0 };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Node pool name is required.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const nestedBlocks: any[] = [{
            type: 'node_config',
            attributes: {
                machine_type: (p['machine_type'] as string) || 'e2-medium',
                disk_size_gb: (p['disk_size_gb'] as number) || 100,
                disk_type: (p['disk_type'] as string) || 'pd-standard',
                preemptible: p['preemptible'] === true,
                spot: p['spot'] === true,
            } as any,
        }, {
            type: 'management',
            attributes: {
                auto_repair: p['auto_repair'] !== false,
                auto_upgrade: p['auto_upgrade'] !== false,
            } as any,
        }];
        const minCount = (p['min_node_count'] as number) || 0;
        const maxCount = (p['max_node_count'] as number) || 0;
        if (maxCount > 0) {
            nestedBlocks.push({
                type: 'autoscaling',
                attributes: {
                    min_node_count: minCount,
                    max_node_count: maxCount,
                } as any,
            });
        }
        return [{
            blockType: 'resource', resourceType: 'google_container_node_pool', name: node.name,
            attributes: {
                name: (p['name'] as string) || node.name,
                cluster: (() => {
                    const clusterEdge = ctx.graph.edges.find(
                        (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_container_cluster'
                    );
                    return clusterEdge ? { ref: ctx.getNodeReference(clusterEdge.to, 'name') } : 'CLUSTER_NOT_CONNECTED';
                })(),
                node_count: (p['node_count'] as number) || 3,
            } as any,
            nestedBlocks,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_container_cluster' as ResourceKind, relationship: 'depends_on' as const, label: 'belongs to cluster' },
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
        ];
    }
}
