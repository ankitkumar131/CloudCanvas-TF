import { ResourcePlugin, JsonSchema, ValidationContext, GeneratorContext } from '../../../core/models/resource-plugin.model';
import { InfraNode, InfraGraph, Diagnostic, TerraformBlock, ResourceKind } from '../../../core/models/infra-graph.model';

export class PubsubSubscriptionPlugin implements ResourcePlugin {
    readonly kind: ResourceKind = 'google_pubsub_subscription';
    readonly category = 'Messaging' as const;
    readonly displayName = 'Pub/Sub Subscription';
    readonly description = 'Subscription to a Pub/Sub topic for message consumption';
    readonly icon = '📬';

    readonly schema: JsonSchema = {
        properties: {
            name: { type: 'string', label: 'Subscription Name', required: true, default: '', placeholder: 'my-subscription', group: 'General' },
            ack_deadline_seconds: { type: 'number', label: 'Ack Deadline (seconds)', required: false, default: 10, description: 'Maximum time for acknowledging a message', group: 'General' },
            message_retention_duration: { type: 'string', label: 'Message Retention Duration', required: false, default: '604800s', placeholder: '604800s', description: 'How long to retain unacknowledged messages', group: 'General' },
            retain_acked_messages: { type: 'boolean', label: 'Retain Acked Messages', required: false, default: false, group: 'General' },
            enable_message_ordering: { type: 'boolean', label: 'Enable Message Ordering', required: false, default: false, group: 'General' },
            enable_exactly_once_delivery: { type: 'boolean', label: 'Enable Exactly Once Delivery', required: false, default: false, group: 'General' },
            expiration_ttl: { type: 'string', label: 'Expiration TTL', required: false, default: '', placeholder: '2678400s', description: 'Subscription expiration policy TTL', group: 'General' },
            dead_letter_topic: { type: 'string', label: 'Dead Letter Topic', required: false, default: '', placeholder: 'projects/my-project/topics/dead-letter', group: 'Dead Letter' },
            max_delivery_attempts: { type: 'number', label: 'Max Delivery Attempts', required: false, default: 5, description: 'Max delivery attempts before sending to dead letter topic', group: 'Dead Letter' },
            push_endpoint: { type: 'string', label: 'Push Endpoint', required: false, default: '', placeholder: 'https://example.com/push', description: 'URL for push delivery', group: 'Push Config' },
        },
    };

    defaults(): Record<string, unknown> {
        return {
            name: '', ack_deadline_seconds: 10, message_retention_duration: '604800s',
            retain_acked_messages: false, enable_message_ordering: false, enable_exactly_once_delivery: false,
            expiration_ttl: '', dead_letter_topic: '', max_delivery_attempts: 5, push_endpoint: '',
        };
    }

    validate(node: InfraNode, _ctx: ValidationContext): Diagnostic[] {
        const d: Diagnostic[] = [];
        if (!node.properties['name']) d.push({ severity: 'error', code: 'REQUIRED_FIELD', nodeId: node.id, field: 'name', message: 'Subscription name is required.' });
        const ack = node.properties['ack_deadline_seconds'] as number;
        if (ack !== undefined && ack !== null && (ack < 10 || ack > 600)) d.push({ severity: 'error', code: 'INVALID_VALUE', nodeId: node.id, field: 'ack_deadline_seconds', message: 'Ack deadline must be between 10 and 600 seconds.' });
        const dlTopic = node.properties['dead_letter_topic'] as string;
        const maxAttempts = node.properties['max_delivery_attempts'] as number;
        if (maxAttempts && !dlTopic) d.push({ severity: 'warning', code: 'MISSING_DEPENDENCY', nodeId: node.id, field: 'dead_letter_topic', message: 'Dead letter topic should be set when max delivery attempts is configured.' });
        return d;
    }

    toTerraform(node: InfraNode, _ctx: GeneratorContext): TerraformBlock[] {
        const p = node.properties;
        const attrs: Record<string, any> = { name: (p['name'] as string) || node.name, topic: `\${google_pubsub_topic.TOPIC_NAME.id}` };
        if (p['ack_deadline_seconds'] !== undefined) attrs['ack_deadline_seconds'] = p['ack_deadline_seconds'];
        if (p['message_retention_duration']) attrs['message_retention_duration'] = p['message_retention_duration'];
        if (p['retain_acked_messages']) attrs['retain_acked_messages'] = true;
        if (p['enable_message_ordering']) attrs['enable_message_ordering'] = true;
        if (p['enable_exactly_once_delivery']) attrs['enable_exactly_once_delivery'] = true;
        if (p['expiration_ttl']) attrs['expiration_policy'] = { ttl: p['expiration_ttl'] };
        const dlTopic = p['dead_letter_topic'] as string;
        if (dlTopic) {
            attrs['dead_letter_policy'] = { dead_letter_topic: dlTopic, max_delivery_attempts: p['max_delivery_attempts'] || 5 };
        }
        if (p['push_endpoint']) attrs['push_config'] = { push_endpoint: p['push_endpoint'] };
        return [{ blockType: 'resource', resourceType: 'google_pubsub_subscription', name: node.name, attributes: attrs }];
    }

    suggestEdges(_node: InfraNode, _graph: InfraGraph) {
        return [{ targetKind: 'google_pubsub_topic' as ResourceKind, relationship: 'subscription' as const, label: 'subscribe to topic' }];
    }
}
