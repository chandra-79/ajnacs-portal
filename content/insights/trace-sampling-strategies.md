---
title: "Trace Sampling: Keeping the Traces That Matter When You Can't Keep Them All"
description: "Distributed tracing at production volume is a sampling problem wearing an instrumentation costume — head vs tail sampling, the consistency rules that keep traces whole, error-and-latency-biased retention, and the cost architecture of an honest tracing pipeline."
date: 2025-09-23
tags: ["Observability", "Distributed Systems", "Reliability", "Performance", "Cloud Architecture"]
format: article
---

Distributed tracing's pitch (every request's journey across services, reconstructible on demand) collides at production scale with arithmetic nobody escapes: a mid-size estate serving 50k requests/sec, each touching a dozen services with a handful of spans apiece, generates *billions of spans daily*, and storing them all costs more than the incidents they'd explain. Tracing at scale is therefore a **retention-policy problem**: which traces do you keep, decided by what logic, enforced where, and the quality of those decisions determines whether the tracing system answers the 3 AM question ("show me a trace of the failure") or delivers its most demoralizing failure mode: perfect instrumentation, 1% sampling, and *no trace of the incident anyone is debugging*, because uniform randomness keeps mostly the healthy majority.

## What to measure

**Retention across error and normal cohorts.** If 180 of 200 error traces and 980 of 9,800 normal traces survive, cohort retention is 90% and 10%, respectively. Keep the full denominators for verification, and measure late spans and collector memory at the configured decision delay.

*Illustrative measurement. Any numbers in this example are hypothetical.*

## The consistency rule that everything rests on

Before strategy: a partial trace is a lie — spans sampled independently per service produce journeys with missing legs that mislead worse than no trace. The foundational mechanism is **consistent, propagated sampling decisions**: the decision made once (typically at the ingress span) and carried in the trace context (the W3C traceparent's sampled flag — the same propagation rails as every context discipline), so every downstream service honors the same verdict and traces arrive *whole or not at all*. Every strategy below is a policy about *where and on what information* that decision gets made, which is the entire design space.

## Head vs tail: deciding early and cheap, or late and smart

**Head sampling** decides at trace start with what's knowable then — essentially nothing about how the trace will turn out — so its policies are rate-shaped: probabilistic percentages, rate limits per service, per-route overrides (checkout at 100%, health checks at 0% — the criticality tiering from every SLO discipline). Its virtues: trivially cheap (unsampled traces cost near-zero — the spans are never exported, or never created), simple, and *predictable* in cost. Its structural flaw: it cannot know the future — the error, the 30-second outlier, the interesting anomaly all look identical to the boring median at decision time, so head sampling keeps them at the same rate as everything else, which at 1% means missing 99% of exactly what you wanted.

**Tail sampling** inverts the timing: buffer every trace's spans (in a collector tier), decide *after completion* with full knowledge — keep all errors, keep everything over the latency threshold, keep traces touching flagged tenants or routes, downsample the healthy fast majority to a token rate. This is the policy that matches what humans actually query for ("show me slow," "show me failed"), and it's what the OpenTelemetry collector's tail-sampling machinery and the vendor pipelines implement.

The bill: the buffering tier is real infrastructure (every span held in memory for the decision window — the capacity math scales with trace volume and duration, and long-running traces strain the window), decisions require *all* the spans to converge on one collector (trace-ID-based routing in the collector fleet — the consistent-hashing pattern, again), and cost predictability degrades (an incident producing 100% errors is also producing 100% keep-decisions at your worst moment — the sampling policy needs its own rate cap, per the protect-the-protector instinct).

The mature architecture is layered, as usual: **head sampling as the volume governor** (drop the health checks and the known-noise at the source — the cheapest span is the one never created), **tail sampling as the intelligence layer** (error/latency/attribute-biased retention on what survives), and — the piece that makes relaxed sampling tolerable — **metrics and exemplars carrying the aggregate truth**: the span-derived RED metrics are computed *before* sampling (so dashboards and SLO math see 100% of reality regardless of trace retention — the histogram-sketch machinery from observability practice), with **exemplars** linking metric buckets to retained trace IDs (the "click the p99 bucket, land on a real slow trace" workflow that makes sampled tracing feel unsampled exactly where investigation starts).

## The operational rim

The details that separate working pipelines from aspirational ones:

- **Sample-rate metadata on every kept trace:** The decision and its rate recorded as span attributes, so analytical queries can re-weight — a kept-at-1% trace represents a hundred; count-style analysis over traces without rate-awareness is silently wrong arithmetic.
- **Per-signal budgets with owners:** Trace volume by service on the same FinOps-style dashboards as log ingestion — the cardinality-and-cost review from logging practice, applied to spans; the service exporting 40% of the estate's spans for no queried benefit is this pipeline's unused-index equivalent.
- **Dynamic and per-tenant overrides:** The debug-sampling toggle — crank a route/tenant to 100% during investigation without a deploy, per the runtime-toggle disciplines; and the whale tenant's traces rate-capped per the fairness rules.
- **Retention tiers matching query patterns:** Hot full-fidelity days for incident work, downsampled/aggregated weeks for trends — the lifecycle economics, as everywhere.

And the honesty check that keeps the whole system accountable: periodically, during a real incident review, ask *"did we have the trace?"* — the tracing pipeline's single meaningful SLO is trace-availability-for-investigated-incidents, and a quarter of misses is the signal to rebalance policies toward the tail.

The closing frame: sampling isn't the compromise tracing makes with cost — it's the design surface where an observability team encodes *what questions the organization has committed to answering*. Keep the errors, keep the outliers, keep whole traces or none, let metrics carry the aggregates, link them with exemplars, and cap the volume everywhere else, and 1% storage delivers 95% of the answers, which is the trade every honest telemetry budget was always going to make. The only unacceptable policy is the accidental one.

## Decide whether operators need a signal or a particular trace

Write down what the telemetry system must answer. An alert about failing requests needs a trustworthy numerator and denominator. An investigation of a particular customer issue needs evidence from the exact operation, when policy permits it. A quarterly capacity review may need an unbiased estimate over ordinary traffic. These are different uses. A sample enriched for errors is valuable for investigation and is a poor substitute for the aggregate request counters that establish the error rate.

Use independent counters and histograms at the serving boundary for service-level reporting. Verify that they count requests that can be represented even when their traces were dropped. If they are generated from spans after source sampling, the missing spans are already gone. Keep the aggregate aggregation path before the sampling decision or instrument dedicated metrics. Define how retries, health checks, and aborted requests enter the measurements. Confirm that a change to sampling preferences cannot reduce the measured number of errors without a corresponding change in the application outcome.

For an illustrative cohort, 1,000,000 requests include 10,000 errors. The true error fraction in this example is 1%. Suppose a tail rule keeps all errors but only 1% of healthy requests. It retains 10,000 error traces and an expected 9,900 healthy traces. Approximately half of the retained traces then represent errors. That is the useful result of an investigative policy, not the service's error fraction. If the retention pipeline uses several overlapping rules or drops during overload, a uniform weight inferred from the last stage cannot repair the estimate. Keep decision metadata where available and use the full measurement path for the denominator.

## Budget memory for held spans and decisions

Estimate the size of the decision buffer from a traffic window and from the shape of individual traces. If a collector sees 2,000 new traces per second and typically waits 15 seconds to decide, the first-order count is 30,000 open traces. At an illustrative mean of 12 spans and 1.2 kilobytes of raw encoded span data per span, that is roughly 432 decimal MB of encoded span data alone. In-memory representation, queues, processor bookkeeping, retries, and exporters can raise resident memory substantially. A latency distribution with late spans and a few exceptionally large traces can increase it further. Measure memory in a rehearsal at stated trace sizes and export throughput. Leave room for the operating system and collectors sharing the host.

Change one dimension at a time in a controlled trace feed. Hold the decision interval fixed while raising span count per trace. Then keep span shape fixed while delaying a downstream service so that spans arrive after most decisions. Observe missing child spans or later records with an existing trace identifier. Repeat a test with a routing collector replica removed so the deployment can reveal how trace ownership changes. A design that appears correct at steady state may split a trace across workers during scaling. Verify the behavior for the collector release deployed and treat late-span handling as part of the operational contract.

## Rehearse overload with a designed retention policy

Test a scenario where the database slows, most requests fail, and operators enable increased detail for a selected operation. The retention rule for errors will now admit more spans just as trace completion times increase. A local process failure during this period leaves both the service and the evidence degraded. Decide ahead of time which classes preserve a bounded reserve and which are suppressed first. Define how a debug request is authorized, when it expires, and how it is prevented from changing the global budget. A trace field supplied by an external caller should not automatically grant unlimited recording. The W3C specification describes the sampled flag as part of the trace context and notes that the decision can have security implications.

Set several separate acceptance gates. Check the trace retention rate for a known set of failures and a baseline set of successes. Check that all selected request families retain enough recorded operations for the stated investigation. Confirm that requests omitted at the source are represented as sampling decisions where possible, while exported spans rejected by limits are represented as pipeline losses. Compare application latency in the exercise with increased recording and baseline recording. If important debugging instrumentation adds unacceptable latency during failure, cap that path or move expensive attributes to a carefully controlled environment.

## Verify usable evidence after a collector failure

Create a reusable test workload that emits a stable trace with known spans, identifiers, sequence, and expected outcome. Include an ordinary successful request, an unusually slow one, a failed one, and an incomplete trace caused by a worker interruption. Use the same event identifiers to inspect request counters, retained traces, and application logs. Failure to find a trace may indicate intentional filtering, a decision-window problem, broken propagation, an export error, or expired retention. Walk the evidence in order rather than adjusting policy first. Begin with whether the root span was recorded and reached the correct collector.

When you test recovery, stop sending more debug traffic before investigating collector resource pressure. Confirm that the regular system figures continue to match an independent workload count through collector restart. Record which traces were lost in flight so no one interprets the post-restart store as a continuous sample. Compare a warm restart with the behavior of a changed routing configuration. Save the inputs and the deployment's configuration version so a second team can reproduce the behavior.

Any retention plan has limits. Measurements derived from fully recorded tests may not carry over to heterogeneous SDKs, cross-account receivers, or workflows that last hours. Review those populations separately. Favor operational clarity over an ambitious promise that an arbitrary investigation will always find a complete trace.

[OpenTelemetry tail-sampling configuration example](https://opentelemetry.io/docs/demo/sample-configurations/tail-sampling-service-criticality/) and [W3C Trace Context](https://www.w3.org/TR/trace-context/)

Keep one dated baseline in version control. Compare each policy change with the baseline on the same known traces and workload segments.
