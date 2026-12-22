---
title: "Backups That Restore: The Engineering Between 'We Have Backups' and 'We're Back'"
description: "Backup is the control everyone has and the capability few have tested — the gap is where companies end. The 3-2-1 rule modernized for ransomware, point-in-time recovery mechanics, the restore-time math nobody does, and rehearsal as the only proof."
date: 2027-04-30
tags: ["Reliability", "Disaster Recovery", "Security", "Data Engineering", "Cloud Architecture"]
format: article
---

Every organization answers "do you have backups?" with yes, and the question that actually determines survival goes unasked: *have you restored, recently, at production scale, under time pressure, and did the result pass integrity checks?*

The gap between those two questions holds backup jobs that succeeded while copying the wrong things, faithful snapshots of corrupted data, archives whose restore takes four days against a four-hour RTO, and backups that were lost along with production when ransomware arrived with admin credentials.

Backup is not a checkbox control; it's a **recovery capability** with its own architecture, and the architecture is testable.

## The modernized 3-2-1: independence is the point

The classic rule (three copies, two media, one offsite) survives translation to cloud with its *intent* sharpened: the copies must fail **independently**, and the failure modes that matter have changed. The modern additions:

- **One copy logically air-gapped or immutable:** This is the ransomware update. Use object-lock (WORM) retention on the backup tier, so an attacker holding your admin credentials can encrypt production but *cannot* purge the backups. Size the immutability window to detection lag, because attackers often dwell before they strike.
- **One copy in a separate trust domain:** Replicate across *accounts*: a compromised production account must not reach the backup copy; separate credentials, separate administrators, deletion requiring separate compromise.
- **Zero copies whose restore path depends on the thing being restored:** Look for circular dependencies: the backup catalog inside the database it backs up, the backup encryption key managed by the compromised account, the runbook wiki on the cluster being recovered. Each can be found by tracing the restore path on paper before you need it.

**A snapshot is only as useful as its isolation.** It can form part of a backup strategy. Evaluate its consistency, retention, account isolation and dependencies against the failure in question; a copy that shares the threatened failure domain is insufficient for that scenario.

## Point-in-time and the corruption problem

Hardware loss is the easy case; the hard cases are **logical**: the bad deploy that wrote garbage for six hours, the fat-fingered DELETE, the application bug corrupting records slowly for weeks. Against these, the nightly full backup offers a brutal choice (lose the day, or restore the corruption), and the answer is **point-in-time recovery**: base backups plus continuous log archiving (WAL/binlog shipping, per the database-replication mechanics), restorable to *any* moment ("11:42, right before the deploy").

Three disciplines make PITR real:

- **Monitor log-archive continuity.** A gap in the WAL archive is a hole in your recovery timeline, so alert on missing segments.
- **Size retention for detection lag.** Slow corruption means "restore to three weeks ago" must be possible.
- **Rehearse a restore to a chosen point.** Recovery targets and timeline management are rarely exercised, and rarely exercised procedures fail the first time they are needed.

The corruption case also mandates **verification beyond job-success**: backup jobs report that bytes moved, not that data is sound. A verification tier restores to an isolated environment on a schedule and checks that the database opens, the row counts reconcile and the application's smoke tests pass. That proves the backup *and* keeps the restore procedure practiced. Automated restore verification is one of the highest-value practices in this domain: it converts "we believe" into "we measured it on Tuesday."

## The restore-time math nobody does

RTO promises are made in meetings; restores happen at physics speed. At a sustained 1 GB/s, a 40 TB database takes about 11 hours just to transfer from cross-region object storage. Then come log replay (which grows with the amount of log to apply), index rebuilds, cache warmup and the human steps between.

The engineering responses:

- **Tier restore paths by scenario.** Local snapshots cover the fast common cases, cross-account copies cover account compromise more slowly, and an archive tier covers compliance depth more slowly still. Document the expected time for each.
- **Use replicas first for infrastructure failure.** Promoting a replica handles a dead primary quickly. Backups exist for the cases replication *faithfully replicates*: corruption, deletion and ransomware.
- **Load-test the restore path.** Restore throughput is a number you can measure quarterly for the cost of one rehearsal, and it's the number your RTO rests on.

## The program: scope, ownership, rehearsal

The remaining failures are inventory failures. The backup program covers the databases, while object storage, message-queue state, the CI system, IaC state files, the secrets manager and SaaS data go unprotected. The fix is a backup *scope review* against the same criticality inventory your DR program uses, with RPO and RTO written down per system and a named owner per backup pipeline.

The proof is rehearsal. Run quarterly restore drills that rotate through scenarios: a single database to a point in time, a full-account compromise from the isolated copy, and a regional loss. Time each drill against the written RTO and feed the findings into fixes.

### Check what the backup leaves out

A database backup is rarely the whole service. Before each drill, walk through the pieces a restore will need and confirm where each one comes from:

- **Users, roles and settings:** a logical dump of one PostgreSQL database does not include cluster-wide roles. Capture them separately, for example with `pg_dumpall --globals-only`.
- **Lifetime of automatic backups:** some managed services delete automated backups along with the instance unless you choose to retain them. Check the setting, and test it on a disposable instance.
- **Software versions:** a physical backup usually needs the same major version of the database engine. Record it, along with extensions and collations.
- **Data stored elsewhere:** files, search indexes and queues have their own recovery points. Decide which are restored, which are rebuilt, and in what order.
- **Certificates and DNS:** a restored system may need new endpoints before any client can reach it.

The maturity test compresses to one sentence: *the organization knows, from measurement within the last quarter, exactly how long its worst realistic restore takes*.

## Make the operating contract explicit

A recovery design starts with the failure you intend to survive. A local snapshot can be an excellent backup mechanism when it has the required consistency, retention and isolation. It is insufficient for a threat that destroys both the snapshot and its source. The word snapshot does not decide the answer; the storage, account, key and administrative failure domains do. Draw those dependencies before declaring any copy independent.

Database recovery also has a consistency boundary. Restoring a database to 10:00 while a payment provider and object store retain later actions can leave the application internally inconsistent. The recovery procedure therefore needs reconciliation for external side effects, immutable identifiers and duplicate processing. A database that starts successfully has passed only one stage of service recovery. Business checks may reveal missing attachments, orphaned payments or jobs that should not be replayed.

Separate the recovery objective from the measured result. Recovery time includes detection and decision time if the business promise is measured from loss of service. A stopwatch started only when the restore command begins answers a narrower question. Recovery point is established by the last verified recoverable business event, not by the timestamp of a backup file. Keep both definitions visible when discussing whether a rehearsal passed.

## Establish what the restored system is allowed to do

Keep a restored copy isolated until its identity and external integrations have been reviewed. A database recovery environment that immediately sends customer notifications, settles payments or consumes the production queue can create new harm while being tested. Substitute harmless endpoints or disable outbound actions, and document those substitutions so the rehearsal is not mistaken for a complete end-to-end production test.

Choose validation queries that test business relationships. A row count can match while references are broken or recent updates are missing. For an order service, verify that a sample of completed orders has the expected line items, monetary totals and external transaction identifiers. Include records near the recovery target because boundary mistakes often appear there. A checksum can establish byte identity with a known artifact; it cannot establish that the artifact contains the intended business state.

Recovery access should survive the failure scenario. Check the location of encryption keys, recovery secrets, package repositories and infrastructure definitions. If restoring the service requires an identity provider inside that service's failed environment, prepare an appropriately controlled alternative. Test its permissions and record its use. Merely storing a password in a runbook creates a new security problem without proving the recovery route works.

After a rehearsal, retain a small evidence bundle: backup identifier, requested target, actual recoverable point, command and tool versions, elapsed stages, validation results and cleanup confirmation. Compare the result with the objective using the declared clock. If a stage was skipped, state that explicitly. A rehearsal that proves data restoration but omits traffic restoration is still useful, provided its conclusion remains limited to the capability exercised. Use the uncovered dependency to define the next test instead of changing the objective after the result is known.

Include cleanup in the rehearsal. Restored copies may contain sensitive production data and may incur significant storage cost. Confirm their intended retention, restrict access while the exercise runs, and remove temporary credentials when the exercise ends. Retain the evidence needed to reproduce the result without retaining an unnecessary duplicate of the entire dataset. If an exercise uses masked or reduced data, record that limitation: it may validate the procedure while leaving production-scale transfer, replay and application validation time unmeasured. The next rehearsal can then target the missing scale evidence deliberately.

Keep backup verification and recovery authorization as separately assigned responsibilities.

## Work through an illustrative scenario

A fictional restore rehearsal uses a 180 GB database and an observed effective transfer rate of 150 MB/s, using decimal units. The idealized data-transfer component is 180,000/150 = 1,200 seconds, or twenty minutes. The rehearsal also spends eight minutes authorizing recovery, twelve replaying logs and ten validating application behavior. Total modeled recovery time is fifty minutes. The chart shows these components separately. It is not a performance promise: throttling, decompression, storage contention and replay volume can change the result.

| Observation | Value (minutes) |
| --- | ---: |
| Decision and access | 8 |
| Restore data | 20 |
| Replay logs | 12 |
| Validate service | 10 |

**Calculation and limits.** Synthetic sequential recovery stages. Restore time uses 180,000 MB divided by 150 MB/s and sixty seconds per minute. Sum all four stages for fifty minutes. Parallel work would require a critical-path calculation instead.

## Build the evidence worksheet

**Failure scenario.** State whether the rehearsal represents accidental deletion, corruption, account compromise or a regional outage.

**Recovery point.** Record the last business event proved present after restoration and the latest event known before failure.

**Restore dependency.** List the account, keys, backup catalog, network route and credentials needed while production is unavailable.

**Data size and rate.** Use an observed effective transfer rate and consistent units; provisioned bandwidth alone is not a restore benchmark.

**Business validation.** Choose invariant checks across databases, object stores and external side effects before reopening writes.

**Measured clock.** Preserve detection, declaration, transfer, replay, validation and traffic-restoration timestamps separately.

## Rehearse the failure boundary

1. **Remove production access.** Restore using the recovery identity and documentation without borrowing production-only credentials.

2. **Select an earlier target.** Prove that archived logs cover the target and that replay stops at the intended consistent point.

3. **Make one archive unavailable.** Confirm that the tool reports the missing dependency and that the procedure does not declare success.

4. **Replay a completed job.** Verify that external side effects are reconciled or deduplicated before normal processing resumes.

## Sources for the mechanisms

- [PostgreSQL point-in-time recovery](https://www.postgresql.org/docs/current/continuous-archiving.html)
- [AWS recovery planning](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/plan-for-disaster-recovery-dr.html)
