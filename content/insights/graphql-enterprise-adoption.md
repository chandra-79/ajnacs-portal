---
title: "GraphQL in the Enterprise: Where It Earns Its Complexity and Where REST Should Stay"
description: "When GraphQL is worth its extra work and when REST is the better choice: many clients, federation, N+1 queries, cost limits, authorization and caching."
date: 2027-09-17
tags: ["API Design", "GraphQL", "Programming", "Architecture", "Distributed Systems"]
format: article
---

GraphQL was once going to replace REST, and later it was called a mistake. Neither was right. It is a way for clients to ask for exactly the data they need, gathered from several sources. That is valuable in some situations and extra work in others. The skill lies in telling them apart.

## The problems it solves

The client describes the data it wants, and the server assembles it in one response. That helps with three real problems.

**Many clients that need different things.** A web app, two mobile apps, partners and an internal tool may all use the same orders and customers, each in a different shape. With REST you often end up with one of two problems: clients that make several calls and receive more than they need, or a growing pile of special endpoints such as `/orders-for-mobile-v3`.

GraphQL lets each client choose its own shape. Facebook created it for this kind of problem in its mobile apps. Compare it with the main alternative, a small dedicated backend for each frontend.

**Many teams behind one API.** In a large company, dozens of services may feed one screen. With **federation**, each team owns its part of the schema, called a subgraph, and a router combines the parts into one graph.

Ownership is clear, and automated checks can catch some incompatible changes before release. Frontend teams see a single API, and no central team has to build all of it. For large organizations, this is often the strongest reason to adopt GraphQL.

**A contract that tools can read.** The schema generates client code and documentation, and it can mark a field as deprecated. It does not tell you who still uses that field, so collect usage data separately.

## The work it adds

Each benefit comes with work that REST does not ask of you in the same way.

**Repeated queries.** A request for 100 orders, each with its customer, can trigger 101 database calls: one for the orders and one per customer. This is called the N+1 problem, and it follows naturally from how fields are resolved one at a time. Batching and per-request caching fix it. Plan for them early, or you may discover the problem as a database incident.

**Queries of any size.** Clients can write queries you never imagined: deeply nested, very wide or repeating an expensive field under different names. You need limits:

- maximum depth and page size
- an estimated cost per query, with a budget per client
- time limits on the work behind each field
- for your own apps and partners, a list of approved operations, with everything else rejected

The last one is called *trusted documents*. It is the strongest of the four, because an open query language becomes a known list again.

**Authorization on every path.** The same customer can be reached through an order, a search or a direct lookup. Check permissions where the data is loaded, not at the endpoint. Decide too whether outsiders may explore your schema.

**Harder caching.** Queries are often sent with POST, which browsers and content delivery networks do not normally cache. GET requests and stored queries bring some of that back. Client libraries such as Apollo and Relay cache well inside the app. For public data that is read constantly, such as a product catalog, plain REST is simpler.

**Different monitoring.** Everything goes through one URL, so measuring by URL tells you nothing. Record the operation name, and trace individual fields when you need more detail.

## How to choose

**GraphQL is a good fit when:**

- several kinds of client need overlapping data in different shapes
- frontend teams are often held up waiting for new endpoints
- many teams contribute to one API and need clear ownership
- clients follow relationships in the data in ways you cannot predict

**REST, or gRPC between services, is usually better when:**

- services call each other with stable, known requests
- the API is public, and simple onboarding, HTTP caching and predictable cost matter most
- a small team serves a single web app

Many large companies use both: GraphQL in front of their own apps, with REST or gRPC underneath and for public APIs. Three mistakes are worth avoiding:

- **Do not expose your database tables as the schema.** Model the business instead. Otherwise every client depends on how you store things.
- **Do not skip the supporting work.** Batching, cost limits, approved operations and tracing are part of the price.
- **Do not federate early.** With three services and one team, a router adds work and solves nothing.

GraphQL is not a better REST. It moves flexibility to the client and complexity to the server. Choose it when you have the problems it solves.

## Try it in one place first

You do not need a company-wide decision to learn whether GraphQL helps. Choose one screen that needs data from at least two services and changes often. Build it over your existing APIs, and leave everything else alone.

Set the limits on the first day: a page size, a depth limit, a timeout and batching for every lookup by ID. Name every operation, so that you can see it in your monitoring.

After a few weeks, ask the frontend team whether changes got easier, and ask the backend team what the server cost them to run. If only one side is happy, find out why before you add a second screen.

## Evaluate one operation before adopting an organizational pattern

A GraphQL schema offers a typed selection language. It does not decide storage access, authorization, transaction boundaries, or the availability of the services behind the fields. Begin an evaluation with one real screen and list the data it needs, the sources that own that data, and the latency and freshness requirements. Implement the same user-visible result with the existing API approach and with a small GraphQL prototype.

Compare more than the number of client requests. Measure total downstream calls, bytes returned, database rows examined, backend CPU, partial-failure behavior, and the effort required to change the screen safely. A single client round trip can fan out to dozens of backend calls. Conversely, a well-designed REST endpoint can aggregate related data in one request. The protocol label alone cannot establish which implementation is cheaper or easier to maintain.

Treat federation as a separate decision. A single-team graph does not require a multi-team ownership and composition system. Federation can help teams publish compatible portions of a shared schema, but it introduces query planning, entity identity, dependency coordination, and operational responsibility. A composed schema that passes validation can still contain slow resolvers, inconsistent authorization, or unavailable dependencies.

## A hypothetical N+1 experiment

Suppose a fictional query returns 40 orders. Each order includes its customer name, and these orders reference ten distinct customers. A naive resolver issues one query for orders and one customer query for every order, producing 41 database calls. A request-scoped cache without batching reduces customer lookups to ten, producing 11 calls. A single compatible batch lookup for those ten customers produces two calls total: one for orders and one for customers.

The chart compares 41, 11, and two calls. It assumes all customer lookups can share the same authorization context and batch, that no additional fields issue queries, and that the backing store can retrieve the relevant customers together. It is an invented example, not a performance benchmark. Two queries could still be slower than 11 if they select excessive data or use poor plans. Record latency and work alongside call count.

A loader must return results in the expected correspondence with requested keys, including missing and unauthorized records. Do not assume database output order matches input order. Scope memoization to the request or to an explicitly safe principal-aware cache. A global cache keyed only by customer ID can leak data or reuse an authorization-dependent result across users. Invalidate request-local entries when a mutation changes data that later fields may read.

## Bound cost at more than one layer

Depth limits block some deeply nested requests, but a shallow query can still request a very large list or repeat an expensive field under many aliases. Set maximum page sizes and validate arguments. Estimate cost using the schema's actual resolver behavior, then compare the estimate with observed work. Complexity units are an admission-control model; they are not automatically equivalent to milliseconds or currency.

Trusted documents can reduce the accepted operation surface when the server rejects unregistered operations. Automatic persisted queries that allow a client to submit a new document after a hash miss are a transport optimization, not necessarily an allowlist. State which behavior is configured. Even an approved document can be expensive with extreme variable values, so validate variables and enforce resource limits too.

Apply time budgets to the complete request and downstream calls, and propagate cancellation when supported. Returning a timeout to the client does not necessarily stop the database or remote service. Include concurrency caps so a small number of expensive operations cannot monopolize the graph. Rate limits should consider the relevant user or tenant as well as operation cost; one shared IP is often a poor identity for a business workload.

## Make partial failure a product decision

GraphQL responses can contain both data and errors. A failed field may become null, and a non-null violation can propagate upward to a nullable boundary. Schema nullability therefore affects how much useful data survives a dependency failure. Marking every field non-null can turn an optional recommendation outage into a missing parent object if the schema and resolver behavior are not designed carefully.

Create a response policy for each screen. An order page might display the order while showing that shipment tracking is temporarily unavailable. A payment action may require an unambiguous failure state rather than a partial success presentation. The client must inspect the response body and understand the operation's semantics; a transport-level success code alone does not mean every requested field succeeded.

Record operation names or stable document identifiers in telemetry. Avoid logging entire variables or returned objects by default, because they may contain identifiers, credentials, or personal information. Field-level tracing can help locate a bottleneck, but unrestricted labels for arbitrary documents create cardinality and privacy problems. Aggregate deliberately and sample detailed traces within a documented access policy.

## A small adoption lab

Build a graph with orders, customers, and an optional shipment field over synthetic fixtures. Test two users with different tenant scopes. Issue the same entity lookup through a direct field, a nested relationship, and a batch path. All paths should enforce the same business authorization. Disabling introspection does not substitute for this test: a client can know or infer field names and still attempt unauthorized operations.

Run the 40-order experiment with naive resolution, request-local memoization, and batching. Save query text, variables, fixture size, database call counts, and timing methodology. Inject a missing customer and a failed shipment service. Verify the exact data and error shape and the client's resulting display. Repeat with a larger requested page than the documented maximum and with an unregistered document if trusted documents are required.

Then make a schema change in the prototype. Remove a used field, add an optional field, and change nullability in separate experiments. Observe what schema compatibility tooling detects and what only an executing client test reveals. Usage telemetry can inform removal decisions, but unknown clients, offline apps, and incomplete collection make absence of recent traffic weaker than proof of no consumers.

The adoption record should contain a concrete benefit, measured costs, an owner for resolver infrastructure, and a fallback plan. It can conclude that GraphQL fits one client-facing area while other interfaces remain unchanged. A coherent boundary and an operationally tested graph matter more than uniform protocol adoption across the company.

## Further reading and source boundaries

- [GraphQL: demand control and security](https://graphql.org/learn/security/)
- [GraphQL: response and error semantics](https://graphql.org/learn/response/)
- [GraphQL: authorization](https://graphql.org/learn/authorization/)
- [DataLoader: batching and request caching](https://github.com/graphql/dataloader)
