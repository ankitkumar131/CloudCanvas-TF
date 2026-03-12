import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeSslCertificatePlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_ssl_certificate';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'SSL Certificate';
    readonly description = 'SSL certificate for HTTPS load balancing';
    readonly icon = '📜';

    readonly schema: JsonSchema = {
        properties: {
            name_prefix: {
                type: 'string', label: 'Name Prefix', required: true, placeholder: 'my-cert',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'SSL certificate',
            },
            certificate_body: {
                type: 'string', label: 'Certificate Body', group: 'Advanced',
            },
            private_key: {
                type: 'string', label: 'Private Key', group: 'Advanced',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return { name_prefix: '', description: '', certificate_body: '', private_key: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name_prefix']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name_prefix', message: 'Name prefix is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name_prefix: node.properties['name_prefix'] || node.name,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];
        if (node.properties['certificate_body']) attrs['certificate'] = node.properties['certificate_body'];
        if (node.properties['private_key']) attrs['private_key'] = node.properties['private_key'];

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_ssl_certificate',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }
}
