---
title: "Real-Time Architecture: WebSockets, SSE, and Recoverable State"
description: "Choosing between WebSockets, Server-Sent Events, and polling is the easy part. The hard parts are what long-lived connections do to load balancing, deployment, scaling, and state — the operational architecture of real-time systems."
date: 2027-07-14
tags: ["Programming", "Distributed Systems", "API Design", "Performance", "Architecture"]
format: article
---

Dashboards, collaborative editing, chat, notifications and streamed AI responses usually start with one question: "WebSockets or something else?" The transport turns out to be the smallest part of the problem.

**Long-lived connections go against the assumptions most HTTP infrastructure is built on:** statelessness, short requests, cheap retries and balancing load by request. Most of the architecture work lies in handling that difference. This article covers the transport first, then the parts that cause incidents.

## Choose the transport

**Server-Sent Events (SSE)** stream in one direction, from server to client, over plain HTTP. The browser API supports reconnection and a last-event identifier, while the server must implement retention and replay. Proxy buffering and idle timeouts still need testing.

If the server is only pushing updates (feeds, notifications, dashboards, AI responses arriving token by token), SSE does the job with much less to operate than WebSockets. It is often overlooked.

**WebSockets** give full two-way messaging over a persistent connection. Use them when clients also *send* frequently: chat, collaborative editing, multiplayer state, terminal sessions. They cost more to run:

- They have their own lifecycle: an opening handshake, ping and pong keepalives, and close codes.
- Every intermediary must support the handshake you use and the connection lifetime. HTTP/1.1 Upgrade differs from extended CONNECT in HTTP/2 and HTTP/3.
- Standard HTTP tools for authentication, caching and per-request observability no longer apply directly.

**Long polling** remains a fallback where proxies block the alternatives. **WebTransport** is a newer option based on HTTP/3 for demanding low-latency uses. As a starting point: *SSE for push, WebSockets for true two-way traffic, and a managed service if you would rather buy the next sections than build them.*

## What long-lived connections break

**Load balancing stops balancing.** Requests are distributed as they arrive, but a connection is placed once and stays put. A restarted server comes back empty while its former clients crowd the others, and new capacity receives only *new* connections. Least-connections balancing can help, though it misjudges connections with unequal work, so test your policy against both connection count and message load. Plan for **draining and rebalancing** too: servers that can tell clients to reconnect elsewhere, and clients that do so.

**Every deployment disconnects people.** Replacing a process that holds connections ends them, and a rolling restart across a fleet causes a wave of reconnections. Three things help:

- Shut down gracefully: stop accepting, notify clients, and drain over minutes.
- Size each deployment wave to what the rest of the fleet can absorb.
- **Keep the servers that hold connections thin and rarely deployed.** A gateway tier holds sockets and forwards messages, while the business logic behind it deploys freely. You gain stability and take on another service boundary.

**Reconnections arrive all at once.** A load-balancer failover or a brief network fault sends thousands of clients back at the same moment. Each needs a handshake, authentication and a state resync, which costs far more than an ordinary message. Clients must use **exponential backoff with jitter**, and servers need a cheap way to resync.

**Messages are missed during a disconnection.** A client that was offline for 40 seconds missed whatever was sent. A client that reconnects to a *different* server also misses anything the old one had queued. A robust answer to "what did I miss?" has four parts:

1. a sequence number for each stream or channel
2. recent messages kept on the server, in a log, a Redis stream or a ring buffer
3. resuming from the client's last position on reconnect
4. a full state resync when the gap is longer than the retained history

Without this, the interface silently loses messages. Treat live delivery as a faster view of a stream the client can always resume.

## Who is connected where

On one server, "broadcast to room X" is a loop. With several, each server knows only its own connections: a user on server 3 sends to a room whose members are on servers 1, 4 and 9. The usual answer is a **publish/subscribe backplane**, with Redis at modest scale and Kafka or a purpose-built broker beyond it. Each server subscribes to the channels its connections need and delivers locally. Three choices decide whether it scales:

- **Channel granularity.** A channel per user multiplies the load on the broker, while a channel per room groups it. Topic hierarchies sit between the two.
- **Presence.** "Who is online" is distributed state with heartbeats and expiry. A lease-based, eventually consistent design is often appropriate, and some uses justify stronger coordination.
- **Fan-out.** One message to a channel with 50,000 subscribers is 50,000 sends. Give very large rooms their own path and batching.

Whatever you choose, deduplicate by message ID on the client, make handlers idempotent, and order messages within a channel rather than across all of them.

## Operate it, or buy it

Watch measurements that suit long-lived connections:

- concurrent connections per node
- connects and disconnects per second, which show a reconnection wave
- latency from publishing to delivery, not just server processing time
- backplane lag, and fan-out cost per channel

Plan capacity on *memory and file descriptors per connection*, and on *how many reconnections per second* you can absorb, since that limit appears during incidents. Test the bad days on purpose: kill a node, deploy under load, and partition the backplane.

Compare the cost of buying as well. Managed services such as Pusher, Ably and the cloud providers' WebSocket offerings sell the hard parts: connection fleets, resuming, presence and fan-out. Weigh their total cost against the staff and operations a custom build needs. Building makes more sense as scale, latency needs or data-location rules become more demanding.

In short:

- Choose SSE unless you need two-way traffic.
- Separate the servers that hold connections from the business logic.
- Make reconnection resumable, with sequence numbers and retained history.
- Route through a backplane with channels sized on purpose.
- Plan capacity for the reconnection wave, not just the steady state.

## Separate live delivery from the recoverable record

A fictional order-status dashboard makes the requirements concrete. Users need new states within a second while connected, but a temporarily offline browser must eventually show the current state. They do not need to observe every transient progress animation. A collaborative editor has a different requirement: operations must merge according to its editing model, not merely arrive quickly. Select the delivery contract before selecting the transport.

Assign an event identifier within a defined stream, such as one account's order feed. A reconnect request presents its last applied identifier. The server authorizes the subscription, checks whether that position remains in retained history, and either replays subsequent events or asks the client to obtain a fresh snapshot. The snapshot needs a position that defines where replay begins. Without that relationship, an update between snapshot creation and subscription can be missed, or applied twice in the wrong order.

For SSE, the browser's last-event identifier supports this exchange but does not create a replay store. For WebSockets, define an equivalent application message. Neither transport makes database state and event publication atomic. If a state change commits and the publisher crashes before emitting its event, a live connection cannot repair the missing publication. Consider a transactional outbox or a reconciliation path appropriate to the data store, then test that failure boundary independently of socket connectivity.

## Size fan-out and slow consumers explicitly

Use the following synthetic workload for the chart. A channel publishes two messages per second, each with a 500-byte application payload. With 100 subscribers, payload fan-out is 100,000 bytes per second; with 1,000, it is 1,000,000; with 5,000, it is 5,000,000. The chart expresses these as 0.1, 1, and 5 decimal megabytes per second. Protocol framing, TLS, compression, broker traffic, acknowledgments, and retransmissions are excluded. These are planning inputs, not measured capacities.

The cost grows with delivered copies, not just published events. A gateway serving many subscribers might serialize a common payload once, but it still maintains connection state and writes to each recipient. A subscriber consuming only 200 bytes per second cannot keep up with a 1,000-byte-per-second stream. Its queue grows by approximately 800 bytes per second before overhead. An unbounded per-client buffer turns a temporarily slow browser into server memory growth.

Choose a slow-consumer policy by event meaning. Replace older cursor positions with the newest position when intermediate values are disposable. Disconnect and resume from a durable position when every event matters. Bound queue bytes as well as message count, because one large message can dominate memory. Explain when the client should show a stale-data indicator instead of a misleadingly live screen.

Do the same arithmetic for the connections themselves. If each open connection needs 40 KB for buffers and session state, 50,000 of them need about 2 GB before the application does any work, and each one also uses a file descriptor. Measure your own per-connection figure with realistic subscriptions, then leave room for the clients that arrive when a neighboring node fails.

## Rehearse reconnect as a separate workload

Imagine 6,000 clients disconnected by a failed gateway. Uniformly spreading their first retry over 30 seconds produces an expected 200 initial attempts per second, not a guarantee of exactly 200 in each second. Random clustering and repeated failures still create bursts. Each attempt may require authentication, subscription reconstruction, and replay. Benchmark that path separately from the cheap steady-state heartbeat.

Backoff should have a cap and jitter, and a successful connection should not immediately erase all caution if it repeatedly fails during startup. Resume retention must cover the disruption the product claims to tolerate. If history lasts ten minutes and a browser returns after an hour, a snapshot path is necessary. Rate-limit replay so recovering clients do not starve already connected clients, and show recovery progress when rebuilding state is noticeable.

A rolling deployment needs a bounded drain period, not an infinite wait for every connection to close naturally. Stop admitting new connections to the draining instance, advertise an appropriate reconnect behavior, and retain enough capacity elsewhere for the moving population. Compare graceful replacement with sudden termination: the sudden case is the actual resilience requirement, while the graceful case reduces routine disruption.

## A protocol test worksheet

Build a small service with one stream and a deterministic sequence of 20 events. Record the identifiers the client applies, not just the frames the server sends. Disconnect after event eight, publish events nine through twelve, then reconnect. Verify that the final client state matches applying all 20 events once in order. Deliberately repeat event twelve and ensure the application effect is not duplicated. The deduplication store or cursor must survive the lifecycle your product promises, including page reload if necessary.

Next expire the replay position before reconnecting. Confirm that the client receives an explicit resynchronization response and obtains a consistent snapshot. Test a snapshot arriving while new events continue. If order is per stream, do not assert global order across independent streams. If clients can send commands, include a command identifier and reconcile its result after the connection drops before the acknowledgment; sending it again blindly can repeat a side effect.

Run the same tests through the actual reverse proxy. Check buffering, idle timeouts, maximum message size, maximum connection duration and deployment behavior. A test on localhost will not reveal an intermediary that buffers SSE up to a threshold or closes an idle connection. Heartbeats can keep a path active, but overly frequent heartbeats across many clients become a workload of their own.

## Security continues after the handshake

An authenticated connection is not permission to subscribe to every channel forever. Validate the requested resource and tenant for each subscription and relevant command. Decide how logout, account suspension, role changes, and token expiry affect an already open connection. A periodic reauthorization or revocation mechanism needs a tested upper bound; otherwise removing access may leave a live stream active far longer than intended.

For browser WebSockets, validate origins according to the application's trust model. Cookies may accompany a handshake, so relying only on cookie possession can create cross-origin risks. Do not put reusable credentials into URLs that may enter logs. SSE's native EventSource interface has authentication constraints that differ from a general fetch request; choose a supported cookie or token design and assess its consequences. TLS protects transport confidentiality but does not authorize a channel.

## Decide what the managed service must prove

A managed service evaluation should use the same failure worksheet. Ask which delivery guarantees apply to live connections, retained history, and reconnect separately. Measure latency from committed application state to rendered client state; provider ingress latency is only one segment. Check history retention, regional placement, export paths, payload limits, and the cost of fan-out and reconnect traffic.

The resulting architecture record should name the stream boundary, ordering scope, duplication behavior, replay window, snapshot protocol, slow-consumer policy, authorization lifecycle, and deployment drain limit. A transport diagram is incomplete until those state transitions are described. With them, a reader can test whether the feature remains correct when the connection is no longer real-time.

## Primary references

- [WebSocket protocol specification](https://www.rfc-editor.org/rfc/rfc6455.html)
- [HTML Server-Sent Events standard](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [WebSockets over HTTP/2, RFC 8441](https://www.rfc-editor.org/rfc/rfc8441.html)
- [WebSockets over HTTP/3, RFC 9220](https://www.rfc-editor.org/rfc/rfc9220.html)
