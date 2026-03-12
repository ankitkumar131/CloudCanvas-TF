export type ResourceKind =
    // ── Compute ──
    | 'google_compute_network'
    | 'google_compute_subnetwork'
    | 'google_compute_instance'
    | 'google_compute_firewall'
    | 'google_compute_address'
    | 'google_compute_disk'
    | 'google_compute_snapshot'
    | 'google_compute_image'
    | 'google_compute_instance_template'
    | 'google_compute_instance_group_manager'
    | 'google_compute_autoscaler'
    // ── Networking / Load Balancing ──
    | 'google_compute_router'
    | 'google_compute_router_nat'
    | 'google_compute_vpn_gateway'
    | 'google_compute_vpn_tunnel'
    | 'google_compute_global_address'
    | 'google_compute_forwarding_rule'
    | 'google_compute_global_forwarding_rule'
    | 'google_compute_target_pool'
    | 'google_compute_health_check'
    | 'google_compute_backend_service'
    | 'google_compute_backend_bucket'
    | 'google_compute_url_map'
    | 'google_compute_target_http_proxy'
    | 'google_compute_target_https_proxy'
    | 'google_compute_ssl_certificate'
    | 'google_compute_interconnect_attachment'
    | 'google_dns_managed_zone'
    | 'google_dns_record_set'
    | 'google_vpc_access_connector'
    // ── Storage ──
    | 'google_storage_bucket'
    | 'google_filestore_instance'
    // ── Kubernetes ──
    | 'google_container_cluster'
    | 'google_container_node_pool'
    // ── Database ──
    | 'google_sql_database_instance'
    | 'google_sql_database'
    | 'google_spanner_instance'
    | 'google_spanner_database'
    | 'google_bigtable_instance'
    | 'google_redis_instance'
    | 'google_firestore_database'
    // ── Serverless ──
    | 'google_cloud_run_v2_service'
    | 'google_cloud_run_v2_job'
    | 'google_cloudfunctions2_function'
    | 'google_app_engine_application'
    // ── Messaging ──
    | 'google_pubsub_topic'
    | 'google_pubsub_subscription'
    | 'google_cloud_tasks_queue'
    // ── Analytics ──
    | 'google_bigquery_dataset'
    | 'google_bigquery_table'
    | 'google_dataflow_job'
    | 'google_dataproc_cluster'
    | 'google_composer_environment'
    // ── AI / ML ──
    | 'google_vertex_ai_endpoint'
    | 'google_vertex_ai_dataset'
    // ── Security / IAM ──
    | 'google_service_account'
    | 'google_project_iam_member'
    | 'google_kms_key_ring'
    | 'google_kms_crypto_key'
    | 'google_secret_manager_secret'
    // ── DevOps / CI-CD ──
    | 'google_cloudbuild_trigger'
    | 'google_artifact_registry_repository'
    // ── Monitoring ──
    | 'google_monitoring_alert_policy'
    | 'google_monitoring_notification_channel'
    | 'google_monitoring_uptime_check_config'
    | 'google_logging_metric';

export type ResourceCategory =
    | 'Compute'
    | 'Network'
    | 'Load Balancing'
    | 'Storage'
    | 'Kubernetes'
    | 'Database'
    | 'Serverless'
    | 'Messaging'
    | 'Analytics'
    | 'AI / ML'
    | 'Security'
    | 'DevOps'
    | 'Monitoring';

export interface InfraNode {
    id: string;
    kind: ResourceKind;
    name: string;
    properties: Record<string, unknown>;
    tags?: string[];
    version: number;
    position: { x: number; y: number };
}

export type EdgeRelationship = 'depends_on' | 'network_attachment' | 'contains' | 'uses_template' | 'scales' | 'health_check' | 'target' | 'backend' | 'url_map' | 'ssl_certificate' | 'default_service' | 'bucket' | 'router_attachment' | 'gateway_attachment' | 'zone_attachment' | 'subscription' | 'notification';

export interface InfraEdge {
    id: string;
    from: string;
    to: string;
    relationship: EdgeRelationship;
}

export interface InfraGraph {
    nodes: InfraNode[];
    edges: InfraEdge[];
}

export interface Diagnostic {
    severity: 'error' | 'warning' | 'info';
    code: string;
    nodeId?: string;
    field?: string;
    message: string;
    remediation?: string;
}

export interface TerraformBlock {
    blockType: 'resource' | 'variable' | 'output' | 'provider' | 'terraform';
    resourceType?: string;
    name: string;
    attributes: Record<string, TerraformValue>;
    nestedBlocks?: TerraformNestedBlock[];
}

export type TerraformValue =
    | string
    | number
    | boolean
    | string[]
    | TerraformReference;

export interface TerraformReference {
    ref: string;
}

export interface TerraformNestedBlock {
    type: string;
    attributes: Record<string, TerraformValue>;
}

export interface GeneratedFile {
    filename: string;
    content: string;
}

export interface ProjectData {
    schemaVersion: number;
    graph: InfraGraph;
    metadata: ProjectMetadata;
}

export interface ProjectMetadata {
    name: string;
    createdAt: string;
    updatedAt: string;
    terraformVersion: string;
    providerVersion: string;
}

export const RESOURCE_CATEGORIES: Record<ResourceCategory, ResourceKind[]> = {
    Compute: [
        'google_compute_instance',
        'google_compute_disk',
        'google_compute_snapshot',
        'google_compute_image',
        'google_compute_instance_template',
        'google_compute_instance_group_manager',
        'google_compute_autoscaler',
    ],
    Network: [
        'google_compute_network',
        'google_compute_subnetwork',
        'google_compute_firewall',
        'google_compute_address',
        'google_compute_router',
        'google_compute_router_nat',
        'google_compute_vpn_gateway',
        'google_compute_vpn_tunnel',
        'google_compute_interconnect_attachment',
        'google_dns_managed_zone',
        'google_dns_record_set',
        'google_vpc_access_connector',
    ],
    'Load Balancing': [
        'google_compute_global_address',
        'google_compute_forwarding_rule',
        'google_compute_global_forwarding_rule',
        'google_compute_target_pool',
        'google_compute_health_check',
        'google_compute_backend_service',
        'google_compute_backend_bucket',
        'google_compute_url_map',
        'google_compute_target_http_proxy',
        'google_compute_target_https_proxy',
        'google_compute_ssl_certificate',
    ],
    Storage: [
        'google_storage_bucket',
        'google_filestore_instance',
    ],
    Kubernetes: [
        'google_container_cluster',
        'google_container_node_pool',
    ],
    Database: [
        'google_sql_database_instance',
        'google_sql_database',
        'google_spanner_instance',
        'google_spanner_database',
        'google_bigtable_instance',
        'google_redis_instance',
        'google_firestore_database',
    ],
    Serverless: [
        'google_cloud_run_v2_service',
        'google_cloud_run_v2_job',
        'google_cloudfunctions2_function',
        'google_app_engine_application',
    ],
    Messaging: [
        'google_pubsub_topic',
        'google_pubsub_subscription',
        'google_cloud_tasks_queue',
    ],
    Analytics: [
        'google_bigquery_dataset',
        'google_bigquery_table',
        'google_dataflow_job',
        'google_dataproc_cluster',
        'google_composer_environment',
    ],
    'AI / ML': [
        'google_vertex_ai_endpoint',
        'google_vertex_ai_dataset',
    ],
    Security: [
        'google_service_account',
        'google_project_iam_member',
        'google_kms_key_ring',
        'google_kms_crypto_key',
        'google_secret_manager_secret',
    ],
    DevOps: [
        'google_cloudbuild_trigger',
        'google_artifact_registry_repository',
    ],
    Monitoring: [
        'google_monitoring_alert_policy',
        'google_monitoring_notification_channel',
        'google_monitoring_uptime_check_config',
        'google_logging_metric',
    ],
};

export const RESOURCE_ICONS: Record<ResourceKind, string> = {
    // Compute
    google_compute_instance: '🖥️',
    google_compute_disk: '💿',
    google_compute_snapshot: '📸',
    google_compute_image: '🖼️',
    google_compute_instance_template: '📋',
    google_compute_instance_group_manager: '👥',
    google_compute_autoscaler: '📈',
    // Network
    google_compute_network: '🌐',
    google_compute_subnetwork: '🔗',
    google_compute_firewall: '🛡️',
    google_compute_address: '📍',
    google_compute_router: '🔀',
    google_compute_router_nat: '🔄',
    google_compute_vpn_gateway: '🔒',
    google_compute_vpn_tunnel: '🚇',
    google_compute_interconnect_attachment: '🔌',
    google_dns_managed_zone: '🌍',
    google_dns_record_set: '📝',
    google_vpc_access_connector: '🔗',
    // Load Balancing
    google_compute_global_address: '🌐',
    google_compute_forwarding_rule: '➡️',
    google_compute_global_forwarding_rule: '🌍',
    google_compute_target_pool: '🎯',
    google_compute_health_check: '💓',
    google_compute_backend_service: '⚙️',
    google_compute_backend_bucket: '🪣',
    google_compute_url_map: '🗺️',
    google_compute_target_http_proxy: '🔀',
    google_compute_target_https_proxy: '🔐',
    google_compute_ssl_certificate: '📜',
    // Storage
    google_storage_bucket: '🪣',
    google_filestore_instance: '📁',
    // Kubernetes
    google_container_cluster: '☸️',
    google_container_node_pool: '🏊',
    // Database
    google_sql_database_instance: '🗃️',
    google_sql_database: '🗄️',
    google_spanner_instance: '🌐',
    google_spanner_database: '💾',
    google_bigtable_instance: '📊',
    google_redis_instance: '⚡',
    google_firestore_database: '🔥',
    // Serverless
    google_cloud_run_v2_service: '🏃',
    google_cloud_run_v2_job: '⏱️',
    google_cloudfunctions2_function: '⚡',
    google_app_engine_application: '🚀',
    // Messaging
    google_pubsub_topic: '📨',
    google_pubsub_subscription: '📬',
    google_cloud_tasks_queue: '📋',
    // Analytics
    google_bigquery_dataset: '📊',
    google_bigquery_table: '📋',
    google_dataflow_job: '🌊',
    google_dataproc_cluster: '⚙️',
    google_composer_environment: '🎼',
    // AI / ML
    google_vertex_ai_endpoint: '🤖',
    google_vertex_ai_dataset: '🧠',
    // Security
    google_service_account: '🔑',
    google_project_iam_member: '👤',
    google_kms_key_ring: '🔐',
    google_kms_crypto_key: '🗝️',
    google_secret_manager_secret: '🤫',
    // DevOps
    google_cloudbuild_trigger: '🔨',
    google_artifact_registry_repository: '📦',
    // Monitoring
    google_monitoring_alert_policy: '🚨',
    google_monitoring_notification_channel: '📢',
    google_monitoring_uptime_check_config: '⏰',
    google_logging_metric: '📊',
};
