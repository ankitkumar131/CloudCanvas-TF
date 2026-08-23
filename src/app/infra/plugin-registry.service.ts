import { Injectable } from '@angular/core';
import { ResourcePlugin } from '../core/models/resource-plugin.model';
import { ResourceKind } from '../core/models/infra-graph.model';

// ── Compute ──
import { ComputeInstancePlugin } from './plugins/compute/compute-instance.plugin';
import { ComputeDiskPlugin } from './plugins/compute/compute-disk.plugin';
import { ComputeSnapshotPlugin } from './plugins/compute/compute-snapshot.plugin';
import { ComputeImagePlugin } from './plugins/compute/compute-image.plugin';
import { ComputeInstanceTemplatePlugin } from './plugins/compute/compute-instance-template.plugin';
import { ComputeInstanceGroupManagerPlugin } from './plugins/compute/compute-instance-group-manager.plugin';
import { ComputeAutoscalerPlugin } from './plugins/compute/compute-autoscaler.plugin';

// ── Network ──
import { ComputeNetworkPlugin } from './plugins/network/compute-network.plugin';
import { ComputeSubnetworkPlugin } from './plugins/network/compute-subnetwork.plugin';
import { ComputeFirewallPlugin } from './plugins/network/compute-firewall.plugin';
import { ComputeAddressPlugin } from './plugins/network/compute-address.plugin';
import { ComputeRouterPlugin } from './plugins/network/compute-router.plugin';
import { ComputeRouterNatPlugin } from './plugins/network/compute-router-nat.plugin';
import { ComputeVpnGatewayPlugin } from './plugins/network/compute-vpn-gateway.plugin';
import { ComputeVpnTunnelPlugin } from './plugins/network/compute-vpn-tunnel.plugin';
import { ComputeInterconnectAttachmentPlugin } from './plugins/network/compute-interconnect-attachment.plugin';
import { DnsManagedZonePlugin } from './plugins/network/dns-managed-zone.plugin';
import { DnsRecordSetPlugin } from './plugins/network/dns-record-set.plugin';
import { VpcAccessConnectorPlugin } from './plugins/network/vpc-access-connector.plugin';

// ── Load Balancing ──
import { ComputeGlobalAddressPlugin } from './plugins/load-balancing/compute-global-address.plugin';
import { ComputeForwardingRulePlugin } from './plugins/load-balancing/compute-forwarding-rule.plugin';
import { ComputeGlobalForwardingRulePlugin } from './plugins/load-balancing/compute-global-forwarding-rule.plugin';
import { ComputeTargetPoolPlugin } from './plugins/load-balancing/compute-target-pool.plugin';
import { ComputeHealthCheckPlugin } from './plugins/load-balancing/compute-health-check.plugin';
import { ComputeBackendServicePlugin } from './plugins/load-balancing/compute-backend-service.plugin';
import { ComputeBackendBucketPlugin } from './plugins/load-balancing/compute-backend-bucket.plugin';
import { ComputeUrlMapPlugin } from './plugins/load-balancing/compute-url-map.plugin';
import { ComputeTargetHttpProxyPlugin } from './plugins/load-balancing/compute-target-http-proxy.plugin';
import { ComputeTargetHttpsProxyPlugin } from './plugins/load-balancing/compute-target-https-proxy.plugin';
import { ComputeSslCertificatePlugin } from './plugins/load-balancing/compute-ssl-certificate.plugin';

// ── Storage ──
import { StorageBucketPlugin } from './plugins/storage/storage-bucket.plugin';
import { FilestoreInstancePlugin } from './plugins/storage/filestore-instance.plugin';

// ── Kubernetes ──
import { ContainerClusterPlugin } from './plugins/kubernetes/container-cluster.plugin';
import { ContainerNodePoolPlugin } from './plugins/kubernetes/container-node-pool.plugin';

// ── Database ──
import { SqlDatabaseInstancePlugin } from './plugins/database/sql-database-instance.plugin';
import { SqlDatabasePlugin } from './plugins/database/sql-database.plugin';
import { SpannerInstancePlugin } from './plugins/database/spanner-instance.plugin';
import { SpannerDatabasePlugin } from './plugins/database/spanner-database.plugin';
import { BigtableInstancePlugin } from './plugins/database/bigtable-instance.plugin';
import { RedisInstancePlugin } from './plugins/database/redis-instance.plugin';
import { FirestoreDatabasePlugin } from './plugins/database/firestore-database.plugin';

// ── Serverless ──
import { CloudRunServicePlugin } from './plugins/serverless/cloud-run-service.plugin';
import { CloudRunJobPlugin } from './plugins/serverless/cloud-run-job.plugin';
import { CloudFunctionsPlugin } from './plugins/serverless/cloud-functions.plugin';
import { AppEnginePlugin } from './plugins/serverless/app-engine.plugin';

// ── Messaging ──
import { PubsubTopicPlugin } from './plugins/messaging/pubsub-topic.plugin';
import { PubsubSubscriptionPlugin } from './plugins/messaging/pubsub-subscription.plugin';
import { CloudTasksQueuePlugin } from './plugins/messaging/cloud-tasks-queue.plugin';

// ── Analytics ──
import { BigqueryDatasetPlugin } from './plugins/analytics/bigquery-dataset.plugin';
import { BigqueryTablePlugin } from './plugins/analytics/bigquery-table.plugin';
import { DataflowJobPlugin } from './plugins/analytics/dataflow-job.plugin';
import { DataprocClusterPlugin } from './plugins/analytics/dataproc-cluster.plugin';
import { ComposerEnvironmentPlugin } from './plugins/analytics/composer-environment.plugin';

// ── AI / ML ──
import { VertexAiEndpointPlugin } from './plugins/ai-ml/vertex-ai-endpoint.plugin';
import { VertexAiDatasetPlugin } from './plugins/ai-ml/vertex-ai-dataset.plugin';

// ── Security ──
import { ServiceAccountPlugin } from './plugins/security/service-account.plugin';
import { ProjectIamMemberPlugin } from './plugins/security/project-iam-member.plugin';
import { KmsKeyRingPlugin } from './plugins/security/kms-key-ring.plugin';
import { KmsCryptoKeyPlugin } from './plugins/security/kms-crypto-key.plugin';
import { SecretManagerSecretPlugin } from './plugins/security/secret-manager-secret.plugin';

// ── DevOps ──
import { CloudbuildTriggerPlugin } from './plugins/devops/cloudbuild-trigger.plugin';
import { ArtifactRegistryRepositoryPlugin } from './plugins/devops/artifact-registry-repository.plugin';

// ── Monitoring ──
import { MonitoringAlertPolicyPlugin } from './plugins/monitoring/monitoring-alert-policy.plugin';
import { MonitoringNotificationChannelPlugin } from './plugins/monitoring/monitoring-notification-channel.plugin';
import { MonitoringUptimeCheckPlugin } from './plugins/monitoring/monitoring-uptime-check.plugin';
import { LoggingMetricPlugin } from './plugins/monitoring/logging-metric.plugin';

@Injectable({ providedIn: 'root' })
export class PluginRegistryService {
    private readonly plugins = new Map<ResourceKind, ResourcePlugin>();

    constructor() {
        // ── Compute ──
        this.register(new ComputeInstancePlugin());
        this.register(new ComputeDiskPlugin());
        this.register(new ComputeSnapshotPlugin());
        this.register(new ComputeImagePlugin());
        this.register(new ComputeInstanceTemplatePlugin());
        this.register(new ComputeInstanceGroupManagerPlugin());
        this.register(new ComputeAutoscalerPlugin());

        // ── Network ──
        this.register(new ComputeNetworkPlugin());
        this.register(new ComputeSubnetworkPlugin());
        this.register(new ComputeFirewallPlugin());
        this.register(new ComputeAddressPlugin());
        this.register(new ComputeRouterPlugin());
        this.register(new ComputeRouterNatPlugin());
        this.register(new ComputeVpnGatewayPlugin());
        this.register(new ComputeVpnTunnelPlugin());
        this.register(new ComputeInterconnectAttachmentPlugin());
        this.register(new DnsManagedZonePlugin());
        this.register(new DnsRecordSetPlugin());
        this.register(new VpcAccessConnectorPlugin());

        // ── Load Balancing ──
        this.register(new ComputeGlobalAddressPlugin());
        this.register(new ComputeForwardingRulePlugin());
        this.register(new ComputeGlobalForwardingRulePlugin());
        this.register(new ComputeTargetPoolPlugin());
        this.register(new ComputeHealthCheckPlugin());
        this.register(new ComputeBackendServicePlugin());
        this.register(new ComputeBackendBucketPlugin());
        this.register(new ComputeUrlMapPlugin());
        this.register(new ComputeTargetHttpProxyPlugin());
        this.register(new ComputeTargetHttpsProxyPlugin());
        this.register(new ComputeSslCertificatePlugin());

        // ── Storage ──
        this.register(new StorageBucketPlugin());
        this.register(new FilestoreInstancePlugin());

        // ── Kubernetes ──
        this.register(new ContainerClusterPlugin());
        this.register(new ContainerNodePoolPlugin());

        // ── Database ──
        this.register(new SqlDatabaseInstancePlugin());
        this.register(new SqlDatabasePlugin());
        this.register(new SpannerInstancePlugin());
        this.register(new SpannerDatabasePlugin());
        this.register(new BigtableInstancePlugin());
        this.register(new RedisInstancePlugin());
        this.register(new FirestoreDatabasePlugin());

        // ── Serverless ──
        this.register(new CloudRunServicePlugin());
        this.register(new CloudRunJobPlugin());
        this.register(new CloudFunctionsPlugin());
        this.register(new AppEnginePlugin());

        // ── Messaging ──
        this.register(new PubsubTopicPlugin());
        this.register(new PubsubSubscriptionPlugin());
        this.register(new CloudTasksQueuePlugin());

        // ── Analytics ──
        this.register(new BigqueryDatasetPlugin());
        this.register(new BigqueryTablePlugin());
        this.register(new DataflowJobPlugin());
        this.register(new DataprocClusterPlugin());
        this.register(new ComposerEnvironmentPlugin());

        // ── AI / ML ──
        this.register(new VertexAiEndpointPlugin());
        this.register(new VertexAiDatasetPlugin());

        // ── Security ──
        this.register(new ServiceAccountPlugin());
        this.register(new ProjectIamMemberPlugin());
        this.register(new KmsKeyRingPlugin());
        this.register(new KmsCryptoKeyPlugin());
        this.register(new SecretManagerSecretPlugin());

        // ── DevOps ──
        this.register(new CloudbuildTriggerPlugin());
        this.register(new ArtifactRegistryRepositoryPlugin());

        // ── Monitoring ──
        this.register(new MonitoringAlertPolicyPlugin());
        this.register(new MonitoringNotificationChannelPlugin());
        this.register(new MonitoringUptimeCheckPlugin());
        this.register(new LoggingMetricPlugin());
    }

    private register(plugin: ResourcePlugin): void {
        this.plugins.set(plugin.kind, plugin);
    }

    getPlugin(kind: ResourceKind): ResourcePlugin | undefined {
        return this.plugins.get(kind);
    }

    getAllPlugins(): ResourcePlugin[] {
        return Array.from(this.plugins.values());
    }

    getPluginsByCategory(): Map<string, ResourcePlugin[]> {
        const order = ['Compute', 'Network', 'Load Balancing', 'Storage', 'Kubernetes', 'Database', 'Serverless', 'Messaging', 'Analytics', 'AI / ML', 'Security', 'DevOps', 'Monitoring'];
        const grouped = new Map<string, ResourcePlugin[]>();
        for (const cat of order) grouped.set(cat, []);
        for (const plugin of this.plugins.values()) {
            const list = grouped.get(plugin.category) ?? [];
            list.push(plugin);
            grouped.set(plugin.category, list);
        }
        for (const [key, val] of grouped) {
            if (val.length === 0) grouped.delete(key);
        }
        return grouped;
    }
}
