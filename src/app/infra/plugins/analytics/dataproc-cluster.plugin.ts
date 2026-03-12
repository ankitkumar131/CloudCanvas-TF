import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class DataprocClusterPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_dataproc_cluster';
    readonly category = 'Analytics' as const;
    readonly displayName = 'Dataproc Cluster';
    readonly description = 'Managed Spark and Hadoop cluster for big data processing';
    readonly icon = '⚙️';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Cluster Name', required: true, default: '', placeholder: 'my-dataproc-cluster', group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            master_machine_type: { type: 'select', label: 'Master Machine Type', required: false, default: 'n1-standard-4', options: ['n1-standard-2', 'n1-standard-4', 'n2-standard-2'], group: 'Master Config' },
            master_num_instances: { type: 'number', label: 'Master Instances', required: false, default: 1, group: 'Master Config' },
            worker_machine_type: { type: 'select', label: 'Worker Machine Type', required: false, default: 'n1-standard-4', options: ['n1-standard-2', 'n1-standard-4', 'n2-standard-2'], group: 'Worker Config' },
            worker_num_instances: { type: 'number', label: 'Worker Instances', required: false, default: 2, group: 'Worker Config' },
            worker_boot_disk_size_gb: { type: 'number', label: 'Worker Boot Disk Size (GB)', required: false, default: 500, group: 'Worker Config' },
            image_version: { type: 'string', label: 'Image Version', required: false, default: '2.1-debian11', placeholder: '2.1-debian11', group: 'Settings' },
            staging_bucket: { type: 'string', label: 'Staging Bucket', required: false, default: '', placeholder: 'my-staging-bucket', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', region: 'us-central1', master_machine_type: 'n1-standard-4', master_num_instances: 1,
            worker_machine_type: 'n1-standard-4', worker_num_instances: 2, worker_boot_disk_size_gb: 500,
            image_version: '2.1-debian11', staging_bucket: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Cluster name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        const workers = node.properties['worker_num_instances'] as number;
        if (workers !== undefined && workers < 2) d.push({ severity: 'warning', code: 'INVALID_VALUE', nodeId: node.id, field: 'worker_num_instances', message: 'Minimum 2 worker instances recommended for production.' });
        const diskSize = node.properties['worker_boot_disk_size_gb'] as number;
        if (diskSize !== undefined && diskSize < 15) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'worker_boot_disk_size_gb', message: 'Boot disk size must be at least 15 GB.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: (p['name'] as string) || node.name,
            region: p['region'] || 'us-central1',
            cluster_config: {
                master_config: {
                    num_instances: p['master_num_instances'] ?? 1,
                    machine_type: p['master_machine_type'] || 'n1-standard-4',
                },
                worker_config: {
                    num_instances: p['worker_num_instances'] ?? 2,
                    machine_type: p['worker_machine_type'] || 'n1-standard-4',
                    disk_config: { boot_disk_size_gb: p['worker_boot_disk_size_gb'] ?? 500 },
                },
                software_config: { image_version: p['image_version'] || '2.1-debian11' },
            },
        };
        if (p['staging_bucket']) attrs['cluster_config']['staging_bucket'] = p['staging_bucket'];
        return [{ blockType: 'resource', resourceType: 'google_dataproc_cluster', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'attach to network' },
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
        ];
    }
}
