import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComposerEnvironmentPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_composer_environment';
    readonly category = 'Analytics' as const;
    readonly displayName = 'Cloud Composer Environment';
    readonly description = 'Managed Apache Airflow environment for workflow orchestration';
    readonly icon = '🎼';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Environment Name', required: true, default: '', placeholder: 'my-composer-env', group: 'General' },
            region: { type: 'string', label: 'Region', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
            node_count: { type: 'number', label: 'Node Count', required: false, default: 3, group: 'Compute' },
            machine_type: { type: 'select', label: 'Machine Type', required: false, default: 'n1-standard-1', options: ['n1-standard-1', 'n1-standard-2'], group: 'Compute' },
            disk_size_gb: { type: 'number', label: 'Disk Size (GB)', required: false, default: 100, group: 'Compute' },
            image_version: { type: 'string', label: 'Image Version', required: false, default: '', placeholder: 'composer-2.x.x-airflow-2.x.x', group: 'Settings' },
            python_version: { type: 'select', label: 'Python Version', required: false, default: '3', options: ['3'], group: 'Settings' },
            env_variables: { type: 'string', label: 'Environment Variables', required: false, default: '', placeholder: 'KEY1=value1,KEY2=value2', description: 'Comma-separated key=value environment variables', group: 'Settings' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', region: 'us-central1', node_count: 3, machine_type: 'n1-standard-1', disk_size_gb: 100, image_version: '', python_version: '3', env_variables: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Environment name is required.' });
        if (!node.properties['region']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'region', message: 'Region is required.' });
        const nodeCount = node.properties['node_count'] as number;
        if (nodeCount !== undefined && nodeCount < 3) d.push({ severity: 'warning', code: 'INVALID_VALUE', nodeId: node.id, field: 'node_count', message: 'Minimum 3 nodes recommended for production.' });
        const diskSize = node.properties['disk_size_gb'] as number;
        if (diskSize !== undefined && diskSize < 20) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'disk_size_gb', message: 'Disk size must be at least 20 GB.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const nodeConfig: Record<string, any> = {};
        if (p['node_count']) nodeConfig['node_count'] = p['node_count'];
        if (p['machine_type']) nodeConfig['machine_type'] = p['machine_type'];
        if (p['disk_size_gb']) nodeConfig['disk_size_gb'] = p['disk_size_gb'];

        const softwareConfig: Record<string, any> = {};
        if (p['image_version']) softwareConfig['image_version'] = p['image_version'];
        if (p['python_version']) softwareConfig['python_version'] = p['python_version'];
        if (p['env_variables']) {
            const envVars: Record<string, string> = {};
            (p['env_variables'] as string).split(',').forEach(pair => { const [k, v] = pair.trim().split('='); if (k && v) envVars[k.trim()] = v.trim(); });
            if (Object.keys(envVars).length) softwareConfig['env_variables'] = envVars;
        }

        const config: Record<string, any> = {};
        if (Object.keys(nodeConfig).length) config['node_config'] = nodeConfig;
        if (Object.keys(softwareConfig).length) config['software_config'] = softwareConfig;

        const attrs: Record<string, any> = { name: (p['name'] as string) || node.name, region: p['region'] || 'us-central1' };
        if (Object.keys(config).length) attrs['config'] = config;
        return [{ blockType: 'resource', resourceType: 'google_composer_environment', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [
            { targetKind: 'google_compute_network' as ResourceKind, relationship: 'network_attachment' as const, label: 'attach to network' },
            { targetKind: 'google_service_account' as ResourceKind, relationship: 'depends_on' as const, label: 'use service account' },
        ];
    }
}
