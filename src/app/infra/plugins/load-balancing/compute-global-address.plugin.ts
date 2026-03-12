import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeGlobalAddressPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_global_address';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Global Address';
    readonly description = 'A global static IP address for load balancing';
    readonly icon = '🌐';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Address Name', required: true, placeholder: 'my-global-address',
            },
            ip_version: {
                type: 'select', label: 'IP Version',
                options: ['IPV4', 'IPV6'],
            },
            address_type: {
                type: 'select', label: 'Address Type',
                options: ['EXTERNAL', 'INTERNAL'],
                default: 'EXTERNAL',
            },
            purpose: {
                type: 'select', label: 'Purpose',
                options: ['VPC_PEERING', 'PRIVATE_SERVICE_CONNECT'],
            },
            prefix_length: {
                type: 'number', label: 'Prefix Length',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'Global IP address',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', ip_version: '', address_type: 'EXTERNAL',
            purpose: '', prefix_length: '', description: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Address name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
        };
        if (node.properties['ip_version']) attrs['ip_version'] = node.properties['ip_version'];
        if (node.properties['address_type']) attrs['address_type'] = node.properties['address_type'];
        if (node.properties['purpose']) attrs['purpose'] = node.properties['purpose'];
        if (node.properties['prefix_length']) attrs['prefix_length'] = node.properties['prefix_length'];
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_global_address',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }
}
