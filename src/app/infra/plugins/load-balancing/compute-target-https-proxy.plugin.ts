import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext, EdgeSuggestion } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class ComputeTargetHttpsProxyPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_compute_target_https_proxy';
    readonly category = 'Load Balancing' as const;
    readonly displayName = 'Target HTTPS Proxy';
    readonly description = 'HTTPS proxy for forwarding requests to URL maps with SSL';
    readonly icon = '🔐';

    readonly schema: JsonSchema = {
        properties: {
            name: {
                type: 'string', label: 'Proxy Name', required: true, placeholder: 'my-https-proxy',
            },
            description: {
                type: 'string', label: 'Description', placeholder: 'HTTPS proxy',
            },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', description: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const diags: Diagnostic[] = [];
        if (!node.properties['name']) {
            diags.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Proxy name is required.' });
        }
        return diags;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const attrs: Record<string, unknown> = {
            name: node.properties['name'] || node.name,
        };
        if (node.properties['description']) attrs['description'] = node.properties['description'];

        const urlMapEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_url_map'
        );
        if (urlMapEdge) {
            attrs['url_map'] = { ref: ctx.getNodeReference(urlMapEdge.to, 'id') };
        }

        const sslCertEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_compute_ssl_certificate'
        );
        if (sslCertEdge) {
            attrs['ssl_certificates'] = [{ ref: ctx.getNodeReference(sslCertEdge.to, 'id') }];
        }

        return [{
            blockType: 'resource',
            resourceType: 'google_compute_target_https_proxy',
            name: node.name,
            attributes: attrs as Record<string, import('../../../core/models/infra-graph.model').TerraformValue>,
        }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph): EdgeSuggestion[] {
        return [
            { targetKind: 'google_compute_url_map', relationship: 'url_map', label: 'use URL map' },
            { targetKind: 'google_compute_ssl_certificate', relationship: 'ssl_certificate', label: 'use SSL certificate' },
        ];
    }
}
