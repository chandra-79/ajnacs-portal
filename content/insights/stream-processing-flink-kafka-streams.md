---
title: "Stream Processing: Flink, Kafka Streams, and Thinking in Unbounded Data"
description: "Define event-time and lateness policies, scope processing guarantees, and measure how a synthetic stream changes as late events arrive."
date: 2027-09-29
tags: ["Data Engineering", "Distributed Systems", "Stream Processing", "Architecture"]
format: article
---

A batch job is comfortable: the data arrives, the job runs, and you have an answer. A stream has no end. There is never a moment when all the data is in, so the answer keeps changing.

Teams that bring batch habits to streaming tend to meet the same bugs: totals that change after they were reported, events that arrive too late to be counted, and double counting after a crash. The cure begins with a few ideas, before any choice of tool.

## Two ideas to understand first

**When it happened is not when you saw it.** *Event time* is when something took place. *Processing time* is when your system received it. A phone that was offline can send yesterday's events today.

A question such as "how many orders per hour?" is about event time. But then how long do you wait for late events before you call an hour complete? The answer is a *watermark*: the system's estimate that events up to a certain time have probably arrived. You choose the policy. A short wait gives faster results and misses more late events. A longer wait gives more complete results, later.

Decide what happens to events that arrive after that. You can send them to a separate output, or correct the earlier result. If the count can change from 1,042 to 1,047, everything that reads it has to expect the change.

**The processor has to remember things.** Joining two streams, counting per customer and removing duplicates all depend on earlier events. That memory is called *state*, and it must survive a crash.

Frameworks handle this by saving the state together with the position in the input. After a failure, the job goes back to the last saved point and replays from there. This is what "exactly once" usually means: each event affects the *state* once.

It does not automatically cover the outside world. An email or a write to another database can still happen twice, unless the destination joins the transaction or ignores repeats.

## Choose a tool by the kind of work

**Kafka Streams** is a library. Your job is an ordinary Java application that you deploy like any other service, with its state backed up to Kafka. It is a good default when data comes from Kafka and goes back to Kafka, and your team already runs services well. The limits are clear: it runs on the Java virtual machine and is built around Kafka.

**Flink** is a platform. A cluster, or a managed service, runs your jobs. It has rich support for event time, very large state and SQL. It suits demanding pipelines, such as joins across several big streams, or a central team that serves many others. Managed services remove much of the operating work.

**Streaming SQL** lets you describe the result and leaves the engine to keep it up to date. Many needs amount to "keep this total current" for a dashboard or a cache. Ask first whether a query like that would do, before you write a custom job.

**Micro-batch**, as in Spark Structured Streaming, processes small groups of events every few seconds or so. If that is fast enough and your team knows Spark, it is a perfectly good answer. Write down the delay you can accept before you compare tools.

## Running a job that never finishes

A streaming job is a service with a database inside it. Watch these five things:

- **Lag.** How far behind the input is each partition? This is the most important number.
- **Checkpoints.** Alert when saving state fails or slows down. The longer since the last good one, the more there is to replay.
- **State size.** New keys keep arriving, so set an expiry for old ones.
- **Backpressure.** Decide in advance what happens when input arrives faster than you can process it: queue it, drop some or add capacity.
- **Changes to the code.** A new version must be able to read the state that the old version saved. Test that before you deploy.

**Keep the ability to replay.** If the log still holds the events, you can fix a bug and process them again. For that to work, the job must rely on event time, the destination must handle repeats, and the log must keep data long enough. You will be glad of it the first time something goes wrong.

In short: streaming SQL to keep a result current, Kafka Streams for applications built around Kafka, Flink for heavy work across many streams, and micro-batch when its delay is acceptable. Whichever you choose, the rules about time, state and repeats stay the same.

## See it in twenty lines

You can try the central idea without a cluster. This Python script counts events per minute, using the time when each event happened. It closes a minute once the watermark passes its end:

```python
from collections import Counter

WINDOW, WAIT = 60, 10            # window length and allowed delay, in seconds
events = [(5, "a"), (42, "b"), (63, "c"), (58, "d"), (75, "e"), (30, "f"), (131, "g")]

counts, closed, late, newest = Counter(), {}, [], 0
for happened_at, name in events:
    start = happened_at // WINDOW * WINDOW
    if start in closed:
        late.append(name)        # too late: report it, do not lose it
        continue
    counts[start] += 1
    newest = max(newest, happened_at)
    watermark = newest - WAIT
    for s in [s for s in counts if s + WINDOW <= watermark]:
        closed[s] = counts.pop(s)

print("closed", closed, "open", dict(counts), "late", late)
# closed {0: 3, 60: 2} open {120: 1} late ['f']
```

Event `d` arrives after `c` although it happened earlier, and it is still counted. Event `f` arrives after its minute has closed, so it goes to the late list. Change `WAIT` to 20 and run it again: `f` is now counted, and each minute closes ten seconds later. That is the trade-off a watermark makes.

## Write down when an answer is allowed to change

For every streaming output, define its key, event-time interval, update semantics and finalization policy. A dashboard may accept an early estimate that is revised; an invoice workflow may require a settled interval with explicit later adjustments. The sink must support the chosen contract. Appending every revised aggregate as though it were a new independent event can double-count a window even when the processor's internal state is correct.

Event time is appropriate when the question concerns when events occurred, while processing time can legitimately describe operational arrival or processing behavior. Neither is universally correct for every metric. Preserve both when they answer different questions. Device timestamps can be wrong, so define validation and clock-skew handling rather than assuming embedded event time is unquestionable truth.

### A hypothetical lateness policy

Suppose a fixed one-minute window ultimately contains one hundred events. Ninety arrive before an initial publication point, eight arrive within the accepted correction interval and two arrive after the final cutoff. The initial count is ninety; the corrected live count becomes ninety-eight; an offline reconciliation against the complete fixture yields one hundred. The chart compares those three values.

This is a synthetic arrival schedule, not a measured completeness rate. A watermark and lateness policy determine when the system advances and what it does with stragglers. A more delayed watermark does not prove that all events have arrived if delay is unbounded. Publish whether late events update the live result, enter a side output or require a later restatement.

## Watermarks can stall on quiet inputs

An operator combining inputs commonly advances according to the minimum relevant input watermark. One idle partition can therefore hold back event-time progress even while other partitions are busy. Configure idleness handling according to the source behavior and test a partition that becomes active again. Marking an input idle changes the progress assumption; it does not make its future old events disappear.

Track watermark lag separately from record backlog and processing latency. A job can process all available records quickly while windows remain open because event-time progress is stalled. Conversely, a watermark can advance while a downstream sink is slow. These are different failures with different remedies.

A replay can process days of event time in minutes of wall-clock time. Timers and external calls that rely on current wall-clock behavior can make replay diverge from the original computation. Identify nondeterministic enrichment and preserve the reference-data version or event-time lookup needed for reproducibility.

## State retention changes correctness

Deduplication requires remembering identifiers for a defined horizon. If an identifier expires from state and an older event is replayed, it may be counted again. Choose retention from the maximum supported duplicate/replay interval and document what happens beyond it. A short TTL that reduces memory can weaken a correctness guarantee; that trade must be explicit.

Stream joins need bounded temporal relationships or another retention plan. Two unbounded streams joined without a meaningful time constraint can accumulate state indefinitely. Define how long each side waits, whether unmatched records are emitted and how late matches revise results. Test a missing counterpart rather than only neatly paired events.

State size depends on active keys, per-key data and retained windows. A hot key can concentrate processing even when the overall input is well partitioned. Salting a key can help some aggregations only if a correct recombination stage exists; it can change ordering or session semantics for other workloads. Model the operation before applying a distribution trick.

## Checkpoints are a recovery protocol

A completed checkpoint records a consistent recovery boundary under the framework's source, state and sink contracts. Checkpoint configuration, storage durability and connector support matter. A checkpoint file existing somewhere is not proof that the job can restore with the current code. Test restoration with the exact state serializers and operator identifiers used by the deployed topology.

Measure checkpoint duration, failures, age of the latest successful checkpoint and restore time. Long periods without successful checkpoints increase replay work and can exceed source retention. Backpressure can affect alignment and checkpoint behavior; framework features that address it have resource and configuration tradeoffs. Evaluate them with the actual topology rather than turning them on as an unexplained default.

External effects require coordination. A payment API call, email or arbitrary database mutation is not automatically included in a stream processor's checkpoint. Use a transactional sink, an idempotent operation identifier or a durable handoff protocol. Test a crash after the effect but before checkpoint completion. Exactly-once internal state does not excuse duplicate external actions.

### A runnable-concept fixture

Create a deterministic input file or test topic containing event identifiers, keys, event timestamps and a prescribed arrival order. Include a duplicate, an out-of-order event, an event after the cutoff, an idle partition and a missing join partner. Compute the expected window results by hand, including corrections and side outputs. Feed the same fixture through the chosen framework's test harness.

Interrupt a local job after partial processing, restore it and compare final results with an uninterrupted run. Repeat after an application upgrade that changes a state field. Verify that incompatible state changes are detected or migrated through the supported mechanism. Keep the fixture and expected results with the topology so future changes protect the output contract.

## Select a framework by demonstrated obligations

Kafka Streams is attractive for applications centered on Kafka topics and its library deployment model. Flink provides rich stateful processing and event-time capabilities across supported connectors. Streaming SQL can reduce custom code where the query and changelog semantics fit. Micro-batch systems can meet a range of latency requirements, including sub-minute cases in suitable configurations; measure the actual objective rather than assigning them a fixed minutes-only category.

Compare connector guarantees, state size, recovery behavior, team operations and total cost. Run a representative sustained load that includes skew and a recovery interval. Record whether the job catches up after failure while live traffic continues. A streaming platform is successful when its outputs remain understandable through lateness, replay and upgrades, not when a demo produces a count quickly.

### Figure methodology

Synthetic one-minute window has 100 eventual events: 90 before initial publication, 8 within the correction interval, 2 after the cutoff. Live counts become 90 then 98; offline full-fixture reconciliation yields 100. No observed completeness claim; cutoff policy controls treatment.

| Worked observation | events |
| --- | ---: |
| Initial publication | 90 |
| Live correction | 98 |
| Full reconciliation | 100 |

## Primary references and further study

- [Flink event time, watermarks and lateness](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/)
- [Flink checkpointing guarantees and configuration](https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/fault-tolerance/checkpointing/)
- [Kafka Streams core concepts](https://kafka.apache.org/44/streams/core-concepts/)
