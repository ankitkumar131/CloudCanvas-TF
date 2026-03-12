import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class KmsKeyRingPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_kms_key_ring';
    readonly category = 'Security' as const;
    readonly displayName = 'KMS Key Ring';
    readonly description = 'Cloud KMS key ring for organizing crypto keys';
    readonly icon = '🔐';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Name', required: true, default: '', placeholder: 'my-key-ring', group: 'General' },
            location: { type: 'string', label: 'Location', required: true, default: 'us-central1', placeholder: 'us-central1', group: 'General' },
        },
    };

    defaults(): Record<string, unknown> { return { name: '', location: 'us-central1' }; }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Name is required.' });
        if (!node.properties['location']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'location', message: 'Location is required.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = {
            name: p['name'] || node.name,
            location: p['location'] || 'us-central1',
        };
        return [{ blockType: 'resource', resourceType: 'google_kms_key_ring', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) { return []; }
}
