import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class DataflowJobPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_dataflow_job';
    readonly category = 'Analytics' as const;
    readonly displayName = 'Dataflow Job';
    readonly description = 'Managed Apache Beam pipeline for batch and streaming data processing';
    readonly icon = '🌊';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Job Name', required: true, default: '', placeholder: 'my-dataflow-job', group: 'General' },
            template_gcs_path: { type: 'string', label: 'Template GCS Path', required: true, default: '', placeholder: 'gs://bucket/templates/template', group: 'General' },
            temp_gcs_location: { type: 'string', label: 'Temp GCS Location', required: true, default: '', placeholder: 'gs://bucket/tmp', group: 'General' },
            zone: { type: 'string', label: 'Zone', required: false, default: '', placeholder: 'us-central1-a', group: 'General' },
            max_workers: { type: 'number', label: 'Max Workers', required: false, default: undefined, group: 'Compute' },
            machine_type: { type: 'select', label: 'Machine Type', required: false, default: '', options: ['n1-standard-1', 'n1-standard-2', 'n1-standard-4'], group: 'Compute' },
            ip_configuration: { type: 'select', label: 'IP Configuration', required: false, default: '', options: ['WORKER_IP_PUBLIC', 'WORKER_IP_PRIVATE'], group: 'Network' },
            on_delete: { type: 'select', label: 'On Delete', required: false, default: 'cancel', options: ['cancel', 'drain'], group: 'Settings' },
            region: { type: 'string', label: 'Region', required: false, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', template_gcs_path: '', temp_gcs_location: '', zone: '', machine_type: '', ip_configuration: '', on_delete: 'cancel', region: 'us-central1' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Job name is required.' });
        if (!node.properties['template_gcs_path']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'template_gcs_path', message: 'Template GCS path is required.' });
        if (!node.properties['temp_gcs_location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'temp_gcs_location', message: 'Temp GCS location is required.' });
        const templatePath = node.properties['template_gcs_path'] as string;
        if (templatePath && !templatePath.startsWith('gs://')) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'template_gcs_path', message: 'Template path must start with gs://.' });
        const tempLoc = node.properties['temp_gcs_location'] as string;
        if (tempLoc && !tempLoc.startsWith('gs://')) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'temp_gcs_location', message: 'Temp location must start with gs://.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: (p['name'] as string) || node.name,
            template_gcs_path: p['template_gcs_path'],
            temp_gcs_location: p['temp_gcs_location'],
            on_delete: p['on_delete'] || 'cancel',
        };
        if (p['zone']) attrs['zone'] = p['zone'];
        if (p['max_workers']) attrs['max_workers'] = p['max_workers'];
        if (p['machine_type']) attrs['machine_type'] = p['machine_type'];
        if (p['ip_configuration']) attrs['ip_configuration'] = p['ip_configuration'];
        if (p['region']) attrs['region'] = p['region'];
        return [{ blockType: 'resource', resourceType: 'google_dataflow_job', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'attach to network' },
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
        ];
    }
}
