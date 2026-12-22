import { simulateChaos } from '../engine/chaos';
import type { BoundaryType, CanvasEdge, CanvasNode, ComponentKind, Design } from '../types/entities';
import { effectiveSpec } from './technologies';
import { problems } from './problems';
import { designChallenges } from './design-tracks';
import { devsecopsChallenges } from './design-devsecops';

/**
 * Reference architectures for the built-in problems, drawn with the same components as the canvas.
 * They are one reasonable answer, not the only one. Replicas are sized by the chaos capacity model.
 */

export interface ReferenceSolution {
  design: Pick<Design, 'nodes' | 'edges'>;
  /** Why the architecture looks like this. */
  decisions: string[];
}

/** id, kind, column, row, label, technology, what the component is there for. */
type NodeRow = [id: string, kind: ComponentKind, column: number, row: number, label: string, tech: string, note: string];
type BoundaryRow = [type: BoundaryType, label: string, members: string];

export interface Source {
  nodes: NodeRow[];
  /** "a>b" is a synchronous call, "a~b" asynchronous; an optional ":text" labels the connection. */
  edges: string[];
  boundaries: BoundaryRow[];
  decisions: string[];
}

const COLUMN = 290;
const ROW = 250;
const NODE_WIDTH = 230;
const NODE_HEIGHT = 150;
const PADDING = 24;
const HEADER = 30;
const NEST = 22;

const sources: Record<string, Source> = {
  'url-shortener': {
    nodes: [
      ['client', 'client', 0, 0, 'Browser / App', 'web-browser', 'Creates links and follows short URLs.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Spreads redirects across stateless instances.'],
      ['api', 'service', 2, 0, 'Shortener API', '', 'Generates base62 aliases from allocated counter ranges; answers 301/302.'],
      ['cache', 'cache', 3, -1, 'Link Cache', 'redis', 'Cache-aside for alias to URL, so viral links never reach the store.'],
      ['db', 'nosql', 3, 0, 'Links Store', 'dynamodb', 'alias (partition key), long URL, owner, expiry (TTL).'],
      ['clicks', 'stream', 3, 1, 'Click Events', 'kafka', 'Analytics leave the redirect path here.'],
      ['agg', 'worker', 4, 1, 'Analytics Worker', '', 'Aggregates clicks per link.'],
      ['olap', 'data-warehouse', 5, 1, 'Analytics Store', 'clickhouse', 'Eventually consistent reporting.'],
    ],
    edges: ['client>lb:HTTPS', 'lb>api', 'api>cache', 'api>db', 'api~clicks:click', 'clicks~agg', 'agg~olap'],
    boundaries: [['service-domain', 'Redirect path', 'lb api cache db'], ['service-domain', 'Analytics', 'clicks agg olap']],
    decisions: ['Counter ranges plus base62 avoid collisions without a check-then-insert.', 'The read path is cache first; the store only sees misses.', 'Clicks go to a stream, so analytics can lag or fail without slowing redirects.'],
  },
  'rate-limiter': {
    nodes: [
      ['client', 'client', 0, 0, 'API Clients', 'partner-service', 'Identified by API key.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-nlb', 'Spreads traffic over the gateway fleet.'],
      ['limiter', 'rate-limiter', 2, 0, 'Gateway Rate Limiter', 'envoy-ratelimit', 'Token bucket per key; returns 429 with Retry-After.'],
      ['redis', 'cache', 3, -1, 'Counters', 'redis', 'Shared buckets updated atomically by a Lua script.'],
      ['api', 'service', 3, 0, 'Backend API', '', 'Only sees admitted requests.'],
      ['rules', 'sql', 3, 1, 'Limit Rules', 'postgresql', 'Tiers and limits, pushed to gateways without redeploy.'],
    ],
    edges: ['client>lb', 'lb>limiter', 'limiter>redis:EVAL', 'limiter>api', 'limiter~rules:refresh'],
    boundaries: [['auto-scaling-group', 'Gateway fleet', 'limiter']],
    decisions: ['Counters live in a shared store so the limit holds across the fleet.', 'Check-and-decrement is one atomic script.', 'If the store is unreachable, fail open with a conservative local bucket.'],
  },
  'twitter-feed': {
    nodes: [
      ['client', 'client', 0, 0, 'Mobile / Web', 'mobile-app', 'Posts and reads the timeline with a cursor.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Entry point of the API.'],
      ['timeline', 'service', 2, -1, 'Timeline Service', '', 'Merges the precomputed timeline with celebrity posts.'],
      ['post', 'service', 2, 1, 'Post Service', '', 'Stores the tweet and publishes a fan-out event.'],
      ['cache', 'cache', 3, -1, 'Timeline Cache', 'redis', 'Per-user list of tweet ids, trimmed.'],
      ['db', 'nosql', 3, 0, 'Tweets & Graph', 'cassandra', 'Tweets by id, follows by user; sharded.'],
      ['queue', 'stream', 3, 1, 'Fan-out Events', 'kafka', 'Buffers bursts of posts.'],
      ['worker', 'worker', 4, 1, 'Fan-out Workers', '', 'Push post ids to followers; skip celebrities.'],
      ['media', 'object-storage', 3, 2, 'Media', 's3', 'Images and video, served through a CDN.'],
    ],
    edges: ['client>lb', 'lb>timeline', 'lb>post', 'timeline>cache', 'timeline>db', 'post>db', 'post~queue:tweet.created', 'queue~worker', 'worker~cache', 'post~media'],
    boundaries: [['service-domain', 'Read path', 'timeline cache'], ['service-domain', 'Write and fan-out', 'post queue worker']],
    decisions: ['Hybrid fan-out: push for normal accounts, pull for very large ones.', 'Timelines are bounded lists of ids, hydrated in batch.', 'Fan-out is asynchronous so posting stays fast.'],
  },
  chat: {
    nodes: [
      ['client', 'client', 0, 0, 'Chat App', 'mobile-app', 'Keeps one WebSocket open.'],
      ['lb', 'load-balancer', 1, 0, 'L4 Load Balancer', 'aws-nlb', 'Balances long-lived connections.'],
      ['ws', 'websocket', 2, 0, 'Chat Gateway', 'socketio', 'Holds connections and delivers messages and receipts.'],
      ['registry', 'cache', 3, -1, 'Session Registry', 'redis', 'User to gateway, presence with TTL, pub/sub between gateways.'],
      ['svc', 'service', 3, 0, 'Message Service', '', 'Assigns per-conversation sequence numbers and persists.'],
      ['db', 'nosql', 4, -1, 'Message History', 'cassandra', 'Partitioned by conversation, ordered by sequence.'],
      ['queue', 'queue', 4, 1, 'Offline Delivery', 'sqs', 'Store and forward for offline recipients.'],
      ['push', 'worker', 5, 1, 'Push Workers', '', 'Send push notifications.'],
      ['apns', 'external', 6, 1, 'APNs / FCM', 'fcm-apns', 'Platform push providers.'],
    ],
    edges: ['client>lb:WebSocket', 'lb>ws', 'ws>registry', 'ws>svc', 'svc>db', 'svc~queue:offline', 'queue~push', 'push~apns'],
    boundaries: [['service-domain', 'Offline', 'queue push']],
    decisions: ['A connection registry tells which gateway holds each user.', 'Sequence numbers per conversation give ordering without global clocks.', 'A message is acknowledged only after it is stored.'],
  },
  'video-streaming': {
    nodes: [
      ['client', 'client', 0, 0, 'Creators / Viewers', 'web-browser', 'Upload with signed URLs; play HLS/DASH.'],
      ['cdn', 'cdn', 1, -1, 'CDN', 'cloudfront', 'Serves manifests and segments.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Metadata and upload API.'],
      ['origin', 'object-storage', 2, -1, 'Video Segments', 's3', 'Renditions; origin of the CDN.'],
      ['api', 'service', 2, 0, 'Video API', '', 'Issues signed URLs and serves metadata.'],
      ['db', 'sql', 3, -1, 'Metadata DB', 'postgresql', 'Titles, owners, processing status; read replicas.'],
      ['raw', 'object-storage', 3, 0, 'Raw Uploads', 's3', 'Resumable multipart uploads.'],
      ['jobs', 'queue', 3, 1, 'Transcode Jobs', 'sqs', 'One job per segment and resolution.'],
      ['workers', 'worker', 4, 1, 'Transcoders', 'k8s-worker', 'Scale with queue depth; write renditions.'],
    ],
    edges: ['client>cdn:video', 'cdn>origin', 'client>lb:API', 'lb>api', 'api>db', 'api~raw:signed URL', 'api~jobs', 'jobs~workers', 'workers~origin'],
    boundaries: [['service-domain', 'Processing pipeline', 'jobs workers']],
    decisions: ['Video bytes never pass through the API.', 'Transcoding is split by segment, so retries are cheap.', 'Cold renditions move to cheaper storage classes.'],
  },
  'notification-service': {
    nodes: [
      ['client', 'client', 0, 0, 'Internal Services', 'partner-service', 'Send requests with an idempotency key.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Entry point.'],
      ['api', 'service', 2, 0, 'Notification API', '', 'Deduplicates, applies preferences and quiet hours.'],
      ['prefs', 'nosql', 3, -1, 'Preferences & Status', 'dynamodb', 'Opt-outs, idempotency keys, delivery status.'],
      ['high', 'queue', 3, 0, 'Critical Queue', 'sqs', 'OTP and alerts never wait behind marketing.'],
      ['bulk', 'queue', 3, 1, 'Bulk Queue', 'sqs', 'Marketing bursts; dead-letter queue attached.'],
      ['workers', 'worker', 4, 0, 'Channel Workers', '', 'Retry with exponential backoff and jitter.'],
      ['providers', 'external', 5, 0, 'Push / SMS / Email', 'twilio', 'Third parties behind circuit breakers.'],
    ],
    edges: ['client>lb', 'lb>api', 'api>prefs', 'api~high:critical', 'api~bulk', 'high~workers', 'bulk~workers', 'workers~providers', 'workers~prefs:status'],
    boundaries: [['service-domain', 'Delivery', 'high bulk workers']],
    decisions: ['Accept quickly, deliver asynchronously.', 'Separate queues by priority.', 'At-least-once plus idempotency keys avoids double sends.'],
  },
  'ride-sharing': {
    nodes: [
      ['client', 'client', 0, 0, 'Rider / Driver Apps', 'mobile-app', 'Drivers send GPS; riders request trips.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-nlb', 'Routes by city to a regional cell.'],
      ['ws', 'websocket', 2, 0, 'Location Gateway', 'socketio', 'Ingests locations and pushes updates.'],
      ['match', 'service', 3, 0, 'Matching Service', '', 'Finds nearby drivers and reserves one.'],
      ['geo', 'cache', 4, -1, 'Geo Index', 'redis', 'Live positions by H3 cell.'],
      ['trips', 'nosql', 4, 0, 'Trips & Driver State', 'dynamodb', 'Conditional writes prevent double matching.'],
      ['events', 'stream', 3, 1, 'Location & Trip Events', 'kafka', 'History, pricing and analytics.'],
      ['proc', 'worker', 4, 1, 'Event Consumers', '', 'Fares, ETA models, archive.'],
    ],
    edges: ['client>lb', 'lb>ws', 'ws>match', 'match>geo', 'match>trips', 'ws~events', 'events~proc'],
    boundaries: [['region', 'City cell', 'ws match geo trips events proc']],
    decisions: ['Live locations stay in memory; only trips need durability.', 'Cells make "nearby" a key lookup.', 'Each region is isolated from the others.'],
  },
  'web-crawler': {
    nodes: [
      ['seed', 'scheduler', 0, 0, 'Recrawl Scheduler', 'quartz', 'Seeds and re-enqueues by change frequency.'],
      ['frontier', 'queue', 1, 0, 'URL Frontier', 'sqs', 'Priority queues split per host.'],
      ['fetch', 'worker', 2, 0, 'Fetchers', 'k8s-worker', 'Respect robots.txt and per-host delays.'],
      ['seen', 'cache', 3, -1, 'Seen URLs & DNS', 'redis', 'Bloom filter, DNS and robots cache.'],
      ['raw', 'object-storage', 3, 0, 'Raw Pages', 's3', 'Content for the indexer.'],
      ['meta', 'nosql', 3, 1, 'URL Metadata', 'cassandra', 'Last fetch, checksum, SimHash.'],
    ],
    edges: ['seed~frontier', 'frontier~fetch', 'fetch>seen', 'fetch>raw', 'fetch>meta', 'fetch~frontier:new links'],
    boundaries: [['auto-scaling-group', 'Crawler fleet', 'fetch']],
    decisions: ['The frontier owns politeness and priority.', 'A Bloom filter keeps the seen check cheap.', 'Unacknowledged URLs return to the queue when a worker dies.'],
  },
  'payment-system': {
    nodes: [
      ['client', 'client', 0, 0, 'Checkout', 'web-browser', 'Retries with the same idempotency key.'],
      ['gw', 'api-gateway', 1, 0, 'API Gateway', 'aws-api-gateway', 'Authentication and validation.'],
      ['pay', 'service', 2, 0, 'Payment Service', '', 'Payment state machine with an outbox.'],
      ['ledger', 'sql', 3, -1, 'Payments & Ledger', 'postgresql', 'Unique idempotency key; append-only double entry.'],
      ['outbox', 'queue', 3, 0, 'Payment Commands', 'sqs-fifo', 'Fed by the transactional outbox.'],
      ['exec', 'worker', 4, 0, 'PSP Executor', '', 'Calls the PSP; a timeout means "unknown".'],
      ['psp', 'external', 5, 0, 'PSPs', 'stripe', 'Card processors.'],
      ['recon', 'scheduler', 3, 1, 'Reconciliation', 'k8s-cronjob', 'Compares settlement files with the ledger.'],
    ],
    edges: ['client>gw', 'gw>pay', 'pay>ledger', 'pay~outbox', 'outbox~exec', 'exec~psp', 'exec~ledger', 'recon~ledger', 'recon~psp'],
    boundaries: [['private-network', 'Cardholder data scope', 'pay ledger outbox exec recon']],
    decisions: ['The idempotency key is committed before any PSP call.', 'Unknown outcomes are resolved by querying, never by blind retry.', 'The ledger is the source of truth and is reconciled daily.'],
  },
  pastebin: {
    nodes: [
      ['client', 'client', 0, 0, 'Browser', 'web-browser', 'Creates and reads pastes.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'nginx', 'Entry point.'],
      ['api', 'service', 2, 0, 'Paste API', '', 'Random ids; checks expiry on read.'],
      ['cache', 'cache', 3, -1, 'Hot Pastes', 'redis', 'Popular content.'],
      ['meta', 'sql', 3, 0, 'Metadata DB', 'postgresql', 'Id, owner, expiry, blob key.'],
      ['blob', 'object-storage', 3, 1, 'Paste Content', 's3', 'Up to 10 MB each.'],
      ['gc', 'scheduler', 2, 1, 'Expiry Cleanup', 'k8s-cronjob', 'Deletes expired pastes.'],
    ],
    edges: ['client>lb', 'lb>api', 'api>cache', 'api>meta', 'api>blob', 'gc~meta'],
    boundaries: [],
    decisions: ['Content in object storage, metadata in a database.', 'Expiry is enforced on read; cleanup only reclaims space.'],
  },
  leaderboard: {
    nodes: [
      ['client', 'client', 0, 0, 'Game Client', 'mobile-app', 'Submits results and reads rankings.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Entry point.'],
      ['api', 'service', 2, 0, 'Score Service', '', 'Validates the match result server-side.'],
      ['board', 'cache', 3, -1, 'Sorted Set', 'redis', 'ZADD, ZREVRANK, ZRANGE per season.'],
      ['db', 'sql', 3, 0, 'Scores DB', 'postgresql', 'Durable scores; rebuilds the set.'],
    ],
    edges: ['client>lb', 'lb>api', 'api>board', 'api>db'],
    boundaries: [],
    decisions: ['A sorted set answers rank queries in O(log n).', 'The database is the source of truth.', 'Each season is a new key.'],
  },
  autocomplete: {
    nodes: [
      ['client', 'client', 0, 0, 'Search Box', 'web-browser', 'Debounces and caches prefixes.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Nearest region.'],
      ['api', 'service', 2, 0, 'Suggest Service', '', 'Prefix lookup with a blocklist filter.'],
      ['index', 'cache', 3, -1, 'Prefix → Top 10', 'redis', 'Precomputed, in memory.'],
      ['snap', 'nosql', 3, 0, 'Index Snapshots', 'dynamodb', 'Versioned builds.'],
      ['logs', 'stream', 3, 1, 'Query Logs', 'kafka', 'Every search event.'],
      ['build', 'worker', 4, 1, 'Ranking Builder', 'spark-batch', 'Aggregates with recency decay and swaps the snapshot.'],
    ],
    edges: ['client>lb', 'lb>api', 'api>index', 'api>snap', 'api~logs', 'logs~build', 'build~snap'],
    boundaries: [['service-domain', 'Offline pipeline', 'logs build']],
    decisions: ['Top-k is precomputed, never ranked per keystroke.', 'The build pipeline is separate from serving.'],
  },
  'distributed-cache': {
    nodes: [
      ['client', 'client', 0, 0, 'App Servers + Cache Client', 'partner-service', 'Consistent hashing with virtual nodes inside the library; coalesces misses.'],
      ['cache', 'cache', 1, 0, 'Cache Nodes', 'memcached', 'LRU and TTL; replicated shards.'],
      ['db', 'sql', 1, 1, 'Source Database', 'aurora', 'Only misses arrive here.'],
      ['coord', 'service', 1, -1, 'Cluster Coordinator', '', 'Health checks nodes and publishes the ring; off the request path.'],
      ['config', 'nosql', 2, -1, 'Membership Config', 'dynamodb', 'Ring membership watched by clients.'],
    ],
    edges: ['client>cache:GET / SET', 'client>db:miss', 'coord>config', 'coord~cache:health'],
    boundaries: [['boundary', 'Cache cluster', 'cache coord config']],
    decisions: ['Consistent hashing remaps about 1/N of keys.', 'Leases stop a herd on a popular miss.', 'Replicas avoid a cold shard when a node dies.'],
  },
  ticketmaster: {
    nodes: [
      ['client', 'client', 0, 0, 'Fans', 'web-browser', 'Wait, pick seats, pay.'],
      ['cdn', 'cdn', 1, 0, 'CDN', 'cloudflare', 'Event pages and the waiting room.'],
      ['lb', 'load-balancer', 2, 0, 'Load Balancer', 'aws-alb', 'Admits only requests with a queue token.'],
      ['api', 'service', 3, 0, 'Booking Service', '', 'Holds seats with a conditional update.'],
      ['seats', 'cache', 4, -1, 'Seat Map & Holds', 'redis', 'Holds with a 10 minute TTL.'],
      ['db', 'sql', 4, 0, 'Bookings DB', 'postgresql', 'Unique constraint per seat.'],
      ['queue', 'queue', 4, 1, 'Post-purchase', 'sqs', 'Tickets and e-mail.'],
      ['worker', 'worker', 5, 1, 'Fulfilment', '', 'Delivers tickets.'],
    ],
    edges: ['client>cdn', 'cdn>lb', 'lb>api', 'api>seats', 'api>db', 'api~queue', 'queue~worker'],
    boundaries: [['service-domain', 'Booking core', 'api seats db']],
    decisions: ['The database constraint is what forbids double booking.', 'The waiting room turns a spike into a steady flow.', 'Seat maps may be slightly stale.'],
  },
  'file-sync': {
    nodes: [
      ['client', 'client', 0, 0, 'Sync Clients', 'web-browser', 'Chunk and hash files; transfer only changes.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-alb', 'Entry point.'],
      ['api', 'service', 2, 0, 'Metadata Service', '', 'File versions to chunk lists; detects conflicts.'],
      ['db', 'sql', 3, -1, 'Metadata DB', 'postgresql', 'Sharded by user or namespace.'],
      ['chunks', 'object-storage', 3, 0, 'Chunk Store', 's3', 'Content addressed; signed URLs.'],
      ['events', 'queue', 3, 1, 'Change Events', 'sqs', 'One event per committed version.'],
      ['notify', 'websocket', 4, 1, 'Notification Gateway', 'socketio', 'Tells other devices to pull.'],
    ],
    edges: ['client>lb', 'lb>api', 'api>db', 'api>chunks:signed URL', 'api~events', 'events~notify'],
    boundaries: [['service-domain', 'Sync notifications', 'events notify']],
    decisions: ['Content-addressed chunks give deduplication and resume.', 'Metadata is strongly consistent; blobs are immutable.', 'Conflicts keep both copies.'],
  },
  'metrics-monitoring': {
    nodes: [
      ['client', 'client', 0, 0, 'Agents', 'iot-device', 'Buffer locally and push every 10 s.'],
      ['lb', 'load-balancer', 1, 0, 'Load Balancer', 'aws-nlb', 'Spreads hosts across collector shards.'],
      ['ingest1', 'service', 2, -1, 'Collectors A', '', 'Stateless: validate and append to the log.'],
      ['ingest2', 'service', 2, 0, 'Collectors B', '', 'Stateless: validate and append to the log.'],
      ['ingest3', 'service', 2, 1, 'Collectors C', '', 'Stateless: validate and append to the log.'],
      ['log', 'stream', 3, 0, 'Metrics Log', 'kafka', 'Absorbs bursts.'],
      ['writer', 'worker', 4, 0, 'Writers & Downsampler', '', 'Persist raw points and roll-ups.'],
      ['tsdb', 'nosql', 5, 0, 'Time-series Store', 'cassandra', 'Compressed, with tag index and roll-ups.'],
      ['query', 'service', 5, -1, 'Query API', '', 'Dashboards read here, apart from ingest.'],
      ['alerts', 'stream-processor', 4, 1, 'Alert Evaluator', 'flink', 'Windowed threshold rules.'],
      ['notify', 'external', 5, 1, 'Pager / Chat', 'sendgrid', 'Alert delivery.'],
    ],
    edges: ['client>lb', 'lb>ingest1', 'lb>ingest2', 'lb>ingest3', 'ingest1~log', 'ingest2~log', 'ingest3~log', 'log~writer', 'writer~tsdb', 'query>tsdb', 'log~alerts', 'alerts~notify'],
    boundaries: [['auto-scaling-group', 'Collector shards', 'ingest1 ingest2 ingest3']],
    decisions: ['A log decouples ingest from storage.', 'Alerts are evaluated on the stream, not by polling the store.', 'Old data is downsampled; monitoring runs in its own failure domain.'],
  },
};

function build(problemId: string, source: Source): ReferenceSolution {
  const position = (row: NodeRow) => ({ x: row[2] * COLUMN, y: row[3] * ROW });
  const nodes: CanvasNode[] = source.nodes.map((row) => {
    const [id, kind, , , label, tech, notes] = row;
    return { id, type: 'component', position: position(row), data: { kind, label, replicas: 1, notes, ...(tech ? { tech } : {}) } };
  });
  const edges: CanvasEdge[] = source.edges.map((text) => {
    const [, from, arrow, to, label] = /^([\w-]+)([>~])([\w-]+)(?::(.+))?$/.exec(text)!;
    return { id: `${from}-${to}`, source: from, target: to, ...(label ? { label } : {}), ...(arrow === '~' ? { async: true } : {}) };
  });
  sizeReplicas(problemId, nodes, edges);
  // A boundary that holds other boundaries grows around them, one nesting level at a time, so frames and titles never share an edge.
  const memberSets = source.boundaries.map(([, , members]) => new Set(members.split(' ')));
  const level = (index: number): number => {
    const inner = memberSets.flatMap((set, other) => other !== index && set.size < memberSets[index].size && [...set].every((id) => memberSets[index].has(id)) ? [level(other)] : []);
    return inner.length ? 1 + Math.max(...inner) : 0;
  };
  const boundaries: CanvasNode[] = source.boundaries.map(([type, label, members], index) => {
    const inside = source.nodes.filter((row) => members.split(' ').includes(row[0])).map(position);
    const grow = level(index) * NEST;
    const left = Math.min(...inside.map((point) => point.x)) - PADDING - grow;
    const top = Math.min(...inside.map((point) => point.y)) - PADDING - HEADER - grow - (level(index) ? HEADER : 0);
    return {
      id: `boundary-${index}`, type: 'boundary', position: { x: left, y: top },
      width: Math.max(...inside.map((point) => point.x)) + NODE_WIDTH + PADDING + grow - left,
      height: Math.max(...inside.map((point) => point.y)) + NODE_HEIGHT + PADDING + grow - top,
      data: { label, boundary: type },
    };
  });
  return { design: { nodes: [...boundaries, ...nodes], edges }, decisions: source.decisions };
}

/** Gives every component enough instances for the problem's peak, with at least two for redundancy. */
function sizeReplicas(problemId: string, nodes: CanvasNode[], edges: CanvasEdge[]): void {
  const problem = problems.find((item) => item.id === problemId)!;
  for (const node of nodes) if (node.data.kind !== 'client') node.data.replicas = 2;
  for (let pass = 0; pass < 3; pass += 1) {
    const result = simulateChaos({ nodes, edges }, problem, { scenarioId: 'traffic-spike', magnitude: 1 }, { skipSpofAnalysis: true });
    for (const report of result.nodes) {
      const node = nodes.find((item) => item.id === report.id)!;
      if (node.data.kind === 'client') continue;
      const needed = Math.ceil((report.load * 1.25) / effectiveSpec(node.data).capacityPerReplica);
      node.data.replicas = Math.min(100, Math.max(node.data.replicas ?? 2, needed));
    }
  }
}

const cache = new Map<string, ReferenceSolution>();

export function referenceSolution(problemId: string): ReferenceSolution | null {
  const source = sources[problemId] ?? [...designChallenges, ...devsecopsChallenges].find((item) => item.problem.id === problemId)?.solution;
  if (!source) return null;
  let solution = cache.get(problemId);
  if (!solution) cache.set(problemId, solution = build(problemId, source));
  return solution;
}
