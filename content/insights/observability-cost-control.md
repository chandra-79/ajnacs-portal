---
title: "The Observability Bill: Controlling the Cost of Knowing What Your Systems Do"
description: "Telemetry can cost as much as the systems it watches. How metrics, logs and traces are priced, why cardinality causes surprise bills, what a telemetry pipeline can cut, and how to decide what to keep."
date: 2027-07-28
tags: ["Observability", "FinOps", "Reliability", "Cloud Architecture", "Engineering Leadership"]
format: article
---

For some organizations, the bill for telemetry now rivals the bill for the systems it watches. "Instrument everything and keep it forever" met pricing that charges for exactly those things.

Cutting visibility is a poor answer, because one long incident can cost more than it saves. A better one is to treat **observability as a managed cost**, starting with the fact that metrics, logs and traces are priced in very different ways.

## Metrics, logs and traces cost money in different ways

**Metrics** are cheap per data point. What makes them expensive is *cardinality*, the number of unique time series. The upper bound is the product of every label's distinct values. `http_requests` labeled by 50 endpoints, 10 status codes and 5 regions gives up to 2,500 series, which is fine. Add `user_id`, `request_id` or a raw URL and it can reach millions. That **cardinality explosion** is a common cause of a surprise bill, and it can overload the metrics backend at the same time. Put identifiers in traces and logs, which are built to carry them.

To keep it under control:

- Treat labels like a schema, with bounded values and reviewed additions. A pull request that adds `customer_id` deserves a second look.
- Monitor the series count itself, and alert on it before the bill arrives.
- Remove forgotten debug labels on a regular schedule.

**Logs** are cheap to write and expensive to *ingest and index*. Three controls help:

- **Sample routine traffic.** Keep every error and a fraction of the ordinary messages.
- **Use retention tiers.** Index a few days for search, keep some weeks in slower storage, and archive the rest cheaply. Data kept for audit does not need to be searchable.
- **Ask who queries each type of event.** A handful of types usually makes up most of the volume, and some of them serve no query at all.

**Traces** are priced by the number of spans and controlled by sampling. Head sampling drops routine requests at the source. Tail sampling decides after the request, so it can keep errors and slow outliers. Derive metrics from spans *before* sampling, so the totals stay accurate while full traces are kept only where an investigation would start.

## Process telemetry before you pay for it

A **telemetry pipeline**, such as the OpenTelemetry Collector, sits between your services and the expensive backend. It lets you act before you pay:

- **Drop** what nobody needs: health-check spans, debug logs left on in production, redundant labels.
- **Aggregate early.** If you only count certain log lines, turn them into a metric and discard the text.
- **Sample** as described above.
- **Route by value.** Send audit logs to cheap compliant storage, debug data to short retention, and critical service metrics to the premium backend.
- **Separate instrumentation from the vendor.** With OpenTelemetry in your code, changing the backend is a much smaller project, which also helps when the contract comes up for renewal.

The cost then depends less on how much you instrument and more on how much you *keep at full detail*, which you can decide deliberately.

## Give the cost an owner

The rest is ownership:

- **Attribute the cost.** Report telemetry spending per team and service. A team that produces 40% of the log volume usually does not know it.
- **Ask what each signal earns.** Look for the metric no dashboard shows and no alert uses, and for traces kept longer than any investigation reaches back.
- **Defend what incidents need.** Before removing a signal, ask whether you would have wanted it in the last three incidents. Some expensive telemetry is insurance.
- **Review it every quarter,** alongside capacity and cloud spending: cardinality trends, cost per service, and retention compared with what people query.

A large telemetry bill usually means the instrumentation got ahead of its governance. Keep instrumenting, process the data before you pay for it, store full detail only where it earns its place, and make sure each team can see what it spends.

## Find the savings in one week

You can usually make a first cut without a new tool or a migration:

1. **List the largest sources.** Pull last month's bill or usage report and break it down by signal, then by service. A few services probably account for most of it.
2. **Find the top ten log events.** Count volume by event type or message template. For each one, ask the owning team who reads it and when they last did.
3. **Find the widest metrics.** Sort metric names by series count and inspect the labels on the top twenty. Look for user IDs, raw URLs, container IDs and version strings.
4. **Compare retention with use.** Check how far back people searched during the last few incidents. If nobody looked past ten days, thirty days of indexed logs is hard to justify.
5. **Change one thing at a time.** Drop or sample a single source, then watch the bill and the on-call feedback for a week before the next change.

Keep a short record of what you removed and why. When someone later asks for a signal back, you can restore it quickly and note the question it answers, so the next review does not cut it again.

Agree on two protections before you begin. Audit and security logs with a retention requirement are out of scope for cuts until their owner approves a change. Any signal that feeds an alert stays until the alert has a replacement, because removing the data can silence the alert without anyone noticing.

Finish by setting a budget per team from the new baseline, with an alert at a modest margin above it. Growth is then discussed when it starts, while the cause is still easy to find.

## Make the operating contract explicit

Start an instrumentation review with a question that a responder must answer. Which operation failed? Which dependency consumed the request budget? Did the change affect every tenant or one cohort? Metrics, events and traces can each contribute. The familiar three-signal model is a useful organization, not a guarantee that installing three products makes those questions answerable.

Bound dimensions deliberately. A request identifier is useful for locating one execution but usually inappropriate as an unbounded label on a continuously aggregated metric. A route template is often more useful than the raw URL for request-rate charts. Cardinality estimates should be based on combinations that occur; multiplying every label's theoretical range is an upper bound rather than a promise that all combinations exist. Histogram buckets and other instrument details add their own series cost.

Preserve correlation without leaking information. Trace context can join events across services, but it should not become a place to store secrets or unreviewed personal attributes. Sampling and collection failures can leave partial traces, so a missing span is not proof that a dependency was never called. Include sampling policy, clock behavior and collector health in the investigation. Cost controls are successful only when the retained information still supports the questions that justified collection.

## Prove the retained data can answer a real question

Choose a recent class of failure or construct a harmless equivalent. For example, add a controlled delay to one dependency in an isolated environment. Ask a responder to identify the affected operation, time interval and dependency using the proposed telemetry. Record which query or pivot they used and what remained uncertain. This tests the information path rather than the number of dashboards or the volume of collected data.

Now repeat the exercise after the proposed cost reduction. If a sampling change removes the only evidence of rare failures, the saving has changed the operational capability. A different design may preserve all selected error cases while sampling routine successes, but that policy needs a clear selection rule and a bounded data budget. Error status alone may not identify every important request: a slow successful request or a semantically incorrect response can also matter.

Tail-based sampling has operational costs of its own. A collector must retain enough trace information to decide which traces to keep, and distributed collection can make those traces incomplete. Head-based sampling decides earlier and is simpler to bound, but it may miss rare events. Neither approach guarantees a complete record of every relevant execution. Keep audit obligations on a separately defined path when completeness is required.

Metric aggregation needs equally clear semantics. An average of instance averages can misrepresent the population when instances handle different volumes. A p95 calculated on each instance cannot generally be averaged into a fleet p95. Use the instrument and backend's supported aggregation representation, and retain the observation window and units. When presenting a service-level result, explain whether it covers requests, users, jobs or some other population.

Finally, make telemetry ownership visible. A service team should know which high-volume events it emits, which labels it adds and what retention it receives. A central budget alone cannot identify whether a particular signal is valuable. Pair cost review with investigation exercises so that removal decisions are grounded in actual use.

Query performance is part of usability. A retained signal that takes longer to retrieve than the incident's decision window may need an index, a smaller operational view or a better starting query. Test the common investigation with a realistic time range and retention tier. Record the query cost and access requirements as well as the answer. This keeps a storage-saving change from quietly moving all its cost into responder time and delayed mitigation.

Maintain a tested starting query for each urgent investigation rather than relying on remembered dashboard filters.

## Work through an illustrative scenario

A fictional request metric uses twenty route templates, five status classes and three regions. If every combination occurs, it has 20 × 5 × 3 = 300 label combinations before accounting for instrument-specific series. Adding a customer dimension with 200 values raises that upper bound to 60,000. Restricting that dimension to ten explicitly approved service tiers gives an upper bound of 3,000. The chart compares potential combinations, not a measured memory footprint or a bill.

| Observation | Value (possible label combinations) |
| --- | ---: |
| Route status region | 300 |
| Plus customer ID | 60000 |
| Plus service tier | 3000 |

**Calculation and limits.** Synthetic cardinality upper bounds: twenty routes times five status classes times three regions, multiplied by 200 customers or ten tiers. Real observed combinations and histogram series counts must be measured separately.

## Build the evidence worksheet

**Investigation question.** Name the decision the signal must support and the responder who will use it.

**Signal contract.** Specify units, timestamps, service identity and the meaning of success or failure.

**Dimension budget.** List bounded labels and estimate observed combinations before adding a high-cardinality dimension.

**Correlation.** Use stable trace or event identifiers where appropriate and document sampling boundaries.

**Retention tiers.** Separate operational query needs from audit-retention obligations and avoid sampling required evidence.

**Collection health.** Monitor exporter errors, queue pressure, dropped data and arrival delay so silence is interpretable.

## Rehearse the failure boundary

1. **Add a high-cardinality label.** Observe series creation and query behavior in a bounded test before considering wider rollout.

2. **Drop a trace segment.** Ensure responders can distinguish incomplete telemetry from an absent dependency call.

3. **Delay log delivery.** Verify that receipt time and event time remain distinguishable in the investigation view.

4. **Reduce retained volume.** Repeat the original investigation exercise and compare answer quality as well as storage cost.

## Sources for the mechanisms

- [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/)
- [Google SRE monitoring](https://sre.google/sre-book/monitoring-distributed-systems/)
