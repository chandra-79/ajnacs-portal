---
title: "Reliable Batch Jobs: Reruns, Checkpoints, and Missing Intervals"
description: "Separate logical runs from attempts, publish complete output, test recovery, and reconcile expected intervals with verified results."
date: 2027-07-30
tags: ["Programming", "Reliability", "Data Engineering", "Architecture"]
format: article
---

Nightly reconciliations, hourly exports, weekly reports and the cleanup task from 2019 all run with nobody watching. Failures are often noticed only when something downstream is missing: "why is the report empty?" The interactive systems get objectives, dashboards and on-call attention, while batch often gets a cron expression.

Batch failures also behave differently. They *build up silently*, since each missed run deepens the backlog. They *corrupt quietly*, since a job that stops halfway can leave worse data than one that never started. A small set of practices prevents most of this.

## Design for the rerun

Every batch job will one day run twice for the same period, because of a retry, a person fixing something, or a scheduler fault. Whether that is safe is the most important property of its design:

- **Name the period; do not read the clock.** Pass "process orders for 2026-07-02" as a parameter. A job that computes `now() - 1 day` processes the *wrong* day when it is rerun, and cannot be backfilled.
- **Replace or upsert, never append.** Atomically replace a validated partition where supported, or merge on a stable key. Running twice then gives the same result.
- **Protect side effects.** A job that sends email or calls a partner needs an idempotency key for each effect. "Rerun the job" must not mean "invoice the customers again."

**Checkpointing** applies the same idea inside the job. A long job that fails in its third hour should resume, not restart. Split the work into independent chunks that commit separately and record progress at each boundary, which also makes it easier to run chunks in parallel.

Treat the two kinds of failure differently. Retry a chunk that failed for a temporary reason. For a chunk that will always fail, decide in advance whether to quarantine it or stop, raise an alert, and record what is missing from the output.

## Scheduling: missed runs, overlap and order

Cron decides when to start a job. Three questions are left for you:

**What happens to a run that was missed?** If the host was down at 02:00, basic cron says nothing. Decide for each job. Some must run eventually and need a backfill when the host recovers. Others only matter if they are current and should skip old periods. When nobody decides, "daily" data ends up with gaps.

**What prevents overlap?** A slow run may still be going when the next one starts, and both then process the same data. Choose to skip, queue, or stop the old run. Across several hosts this needs a lock or lease, with protection against an old worker that wakes up and writes late.

**What has to run first?** Many batch problems are really dependency problems: the export ran before the load finished. A timetable such as "load at 2, transform at 3, export at 4" works until the night the load is slow.

Use an orchestrator instead. It declares dependencies as a graph and starts each step when the previous one *completes*, or when the data it needs has arrived and passed its checks. Once one cron job's correctness depends on another's timing, you have outgrown cron.

## Monitor for silence

For batch, the worst failure is often *silence*, and silence looks like health on an ordinary dashboard. Four practices deal with it:

- **Alert on freshness first.** Fire when a job's last success is older than its period plus a tolerance. The same alert catches a crashed host, a disabled schedule and a stuck run, which an error-rate alert would miss.
- **Track duration over time.** A run that took 20 minutes last year and takes 3 hours now will eventually outgrow its window.
- **Record the result of every run:** rows processed, rejected and skipped. A "successful" run with unusually low volume may mean missing input or a quiet day, and someone should check which.
- **Give every job an owner.** List each scheduled job with its owner, purpose and last review. You will probably find one that nobody can explain. Investigate it, then retire it.

Nobody complains in real time when a batch job fails, so its reliability has to be designed in. Aim for jobs that take their period as a parameter, are safe to rerun, resume from a checkpoint, wait for their dependencies, raise an alert when they go quiet, and have an owner.

## Separate the logical run from each execution attempt

A daily reconciliation has a logical interval, input revision, and intended output. It may take several execution attempts to produce that output. Give the logical run a stable identity and give each attempt a separate identifier. This allows an operator to distinguish “the same day retried” from “a corrected calculation of that day using a new ruleset.” Both can be legitimate, but they should not silently overwrite each other's evidence.

Record interval boundaries explicitly, including time zone and whether the end is exclusive. A half-open interval such as start-inclusive and end-exclusive avoids counting a boundary event twice across adjacent periods when applied consistently. A civil day in a named time zone need not contain exactly 24 hours. Do not derive a business day by subtracting a fixed duration from the current clock unless that is the domain rule.

Input completeness is another separate state. The scheduled time can arrive before all upstream records have arrived. Define a watermark, readiness marker, or reconciliation check appropriate to the source. A directory's existence alone does not prove that its files are complete. Include source version or partition metadata so a rerun can explain why its output differs from the first attempt.

## A hypothetical checkpoint calculation

Imagine a fictional job processing 1,000 records in ten chunks of 100. Six chunks have committed their output and checkpoint atomically when the worker fails. Under a full-restart design, the next attempt examines all 1,000 records again, requiring idempotent writes to avoid duplication. Under a valid checkpoint design, the next attempt examines the remaining 400 records.

The chart compares 1,000 and 400 records examined after recovery. It assumes stable input membership and ordering, no partial seventh chunk, and no need to revalidate earlier output. It does not claim a 60% runtime reduction: startup, reading, validation, and external calls may dominate. If the source changes between attempts, simply resuming at an offset may skip or repeat records.

A checkpoint must describe committed work, not merely observed progress. Recording the checkpoint before output commits can lose data after a crash; recording it after output without an atomic relationship can replay work. Use an appropriate transaction, idempotent output key, or staged publication protocol for the stores involved. A progress bar is useful to people but is not automatically a recovery contract.

## Publish complete output deliberately

For a report or export, write to a versioned staging location, validate the result, and then update the authoritative pointer or marker. Readers should either see the previous complete result or the new complete result according to the chosen publication model. Deleting the old partition and slowly rewriting it can expose an empty or partial result if the storage system does not make that replacement atomic.

Validation should include more than process exit status. Check required columns, expected partitions, duplicate keys, rejected-record counts, and reconciled totals. Expected volume is a useful signal, but a naturally quiet business day is not automatically a failure. Define thresholds and exceptions with the data owner, and preserve the reason for accepting unusual output.

If some records are quarantined, make the resulting completeness contract explicit. A financial reconciliation may need to stop until every relevant record is resolved, while an analytical report may publish with an identified exclusion count. Sending a poison record to a dead-letter queue does not make the whole job semantically successful by itself. The downstream consumer must know what was omitted.

## A crash-and-rerun lab

Create a synthetic input set of 1,000 uniquely identified records and a transformation with a verifiable total. Process in chunks of 100, storing output under a logical run identifier. Introduce a controlled failure after the sixth committed chunk. Restart with the same run parameters and confirm that the final set has exactly the expected keys and aggregate, with no duplicate side effects.

Repeat the experiment with failures before output commit, after output commit, and before checkpoint persistence. Where the implementation cannot commit output and checkpoint together, verify the deduplication behavior that closes the gap. Then alter an input record between attempts and confirm that the job either uses the original snapshot or clearly creates a new input revision. Silent mixing of two source versions is not reproducible recovery.

Add a simulated external notification for each completed business item. The local output transaction cannot atomically include an unrelated provider's action. Use an outbox and a stable effect key where appropriate, and retain the ambiguous-send case when a provider lacks idempotency support. Rerunning the calculation should not casually resend every notification.

Finally, start two attempts for the same logical run. A scheduler's concurrency policy may prevent some overlaps, but manual execution or a second scheduler can bypass that policy. Use output uniqueness, ownership checks, or fencing suited to the actual store. A lease that expires while a paused worker is still alive needs protection against that old worker writing after a new owner takes over.

## Missing runs are a reconciliation problem

Maintain an expected-run calendar or derive expected intervals from the declared schedule. Compare it with successful logical runs, not merely the latest process heartbeat. A worker can keep sending heartbeats while making no progress, and one recent successful interval can hide an older gap. Report missing, running, failed, superseded, and deliberately skipped intervals distinctly.

When the scheduler recovers from an outage, choose catch-up behavior explicitly. Replaying six months of expensive jobs at once can overwhelm databases and delay current work. Limit backfill concurrency, prioritize current obligations, and show the remaining recovery backlog. Jobs whose output is obsolete may be skipped by policy, while reconciliation and accounting jobs may need every interval completed.

Time-based scheduling systems differ in their treatment of missed starts, time zones, overlap, and daylight-saving transitions. Kubernetes CronJob documentation explicitly describes cases where more than one Job or no Job may be created, so the workload still needs idempotent behavior. Workflow systems also have version-specific interval and trigger semantics. Test the configured scheduler instead of inferring its behavior from a familiar cron expression.

## Keep the runbook executable

A useful runbook states the exact logical parameters, input revision, output location, expected validations, retry command, and conditions for escalation. It should explain how to inspect a failed chunk and how to resume without changing the interval accidentally. Include rollback or publication reversal where the output supports it, and describe which external effects cannot simply be undone.

Measure deadline completion and output freshness from the consumer's perspective. A job that finishes successfully after the business cutoff may still miss its service objective. Retain attempt history, but make the logical run's status and data quality the primary story. Reliable batch processing is demonstrated by recovery and reconciliation, not by a long streak of green scheduler icons.

## Further reading and source boundaries

- [Kubernetes: CronJob limitations and concurrency](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)
- [Apache Airflow: DAG runs and data intervals](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html)
- [Microservices.io: transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
- [PostgreSQL: transaction isolation](https://www.postgresql.org/docs/16/transaction-iso.html)
