import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class KmsCryptoKeyPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_kms_crypto_key';
    readonly category = 'Security' as const;
    readonly displayName = 'KMS Crypto Key';
    readonly description = 'Cloud KMS cryptographic key for encryption and signing';
    readonly icon = '🗝️';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Name', required: true, default: '', placeholder: 'my-crypto-key', group: 'General' },
            rotation_period: { type: 'string', label: 'Rotation Period', required: false, default: '7776000s', placeholder: '7776000s', group: 'General' },
            purpose: { type: 'select', label: 'Purpose', required: false, default: 'ENCRYPT_DECRYPT', options: ['ENCRYPT_DECRYPT', 'ASYMMETRIC_SIGN', 'ASYMMETRIC_DECRYPT', 'MAC'], group: 'General' },
            version_template_algorithm: { type: 'select', label: 'Algorithm', required: false, default: 'GOOGLE_SYMMETRIC_ENCRYPTION', options: ['GOOGLE_SYMMETRIC_ENCRYPTION', 'RSA_SIGN_PSS_2048_SHA256', 'RSA_DECRYPT_OAEP_2048_SHA256'], group: 'General' },
            version_template_protection_level: { type: 'select', label: 'Protection Level', required: false, default: 'SOFTWARE', options: ['SOFTWARE', 'HSM'], group: 'General' },
            labels: { type: 'string', label: 'Labels', required: false, default: '', placeholder: 'env=prod,team=security', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> {
        return { name: '', rotation_period: '7776000s', purpose: 'ENCRYPT_DECRYPT', version_template_algorithm: 'GOOGLE_SYMMETRIC_ENCRYPTION', version_template_protection_level: 'SOFTWARE', labels: '' };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Name is required.' });
        return d;
    }

    toTerraform(node: InfraNode, ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: p['name'] || node.name,
        };
        if (p['rotation_period']) attrs['rotation_period'] = p['rotation_period'];
        if (p['purpose']) attrs['purpose'] = p['purpose'];
        const vt: Record<string, any> = {};
        if (p['version_template_algorithm']) vt['algorithm'] = p['version_template_algorithm'];
        if (p['version_template_protection_level']) vt['protection_level'] = p['version_template_protection_level'];
        if (Object.keys(vt).length) attrs['version_template'] = vt;
        if (p['labels']) {
            const labels: Record<string, string> = {};
            (p['labels'] as string).split(',').forEach(pair => { const [k, v] = pair.split('=').map(s => s.trim()); if (k && v) labels[k] = v; });
            if (Object.keys(labels).length) attrs['labels'] = labels;
        }
        // Resolve key_ring from edge
        const keyRingEdge = ctx.graph.edges.find(
            (e) => e.from === node.id && ctx.graph.nodes.find((n) => n.id === e.to)?.kind === 'google_kms_key_ring'
        );
        if (keyRingEdge) {
            attrs['key_ring'] = { ref: ctx.getNodeReference(keyRingEdge.to, 'id') };
        } else {
            attrs['key_ring'] = 'KEY_RING_NOT_CONNECTED';
        }
        return [{ blockType: 'resource', resourceType: 'google_kms_crypto_key', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_kms_key_ring' as ResourceKind, relationship: 'depends_on' as const, label: 'belongs to key ring' }];
    }
}
