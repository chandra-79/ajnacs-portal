---
title: "The Twelve-Factor App, Reread for the Platform Era: What Held, What Evolved, What's Missing"
description: "The 2011 manifesto that taught a generation to build cloud-ready services deserves a modern audit — which factors became platform defaults, which need reinterpretation for Kubernetes and serverless, and the factors a new edition would add."
date: 2027-07-09
tags: ["Cloud Architecture", "Architecture", "Platform Engineering", "Engineering Practice"]
format: article
---

The Twelve-Factor App was published in 2011, drawn from the experience of running apps on Heroku. Most engineers now follow most of it without having read it. Its core ideas (stateless processes, configuration kept outside the code, fast startup and shutdown) became assumptions that Kubernetes and serverless platforms are *built on*.

That success makes it easy to follow without question. Several factors deserve a new reading, and a few gaps have opened, on platforms the authors could not have seen.

## The factors platforms now handle

Five factors won so thoroughly that the platform now supplies much of the work:

- **Codebase:** one codebase per app, many deploys. Monorepos changed the layout but kept the principle: each deployable has one *source of truth*.
- **Build, release, run:** container images and GitOps promotion now enforce the separation.
- **Processes:** stateless and share-nothing. This is what makes horizontal scaling, autoscaling and per-request billing possible, with state kept in backing services.
- **Disposability:** fast startup and graceful shutdown. Autoscalers and spot instances remove nodes routinely, so an app must handle SIGTERM, drain and exit.
- **Dev/prod parity:** containers closed most of the environment gap. The gap that remains is in *data and scale*, and that is where staging can still mislead you.

These need little revision. Check that your platform enforces them.

## The factors that need reinterpretation

**Config.** The insight still holds: configuration varies by deploy and code does not, so never bake it into a build. Environment variables as the *mechanism* have aged less well. Secrets in them can leak through introspection, crash dumps and child processes, and a running process needs a restart or an explicit refresh to pick up a new value. Current practice uses three layers:

- **Ordinary settings** come from platform objects such as ConfigMaps or a parameter store.
- **Secrets** come from a dedicated manager, with short-lived credentials where possible.
- **Settings that change at runtime** come from a feature-flag service with its own governance.

In short, configuration is external, versioned and supplied by the platform, and secrets travel separately with an audit trail.

A quick test: could you publish the repository today without exposing a credential, and could you deploy the same image to a new environment by changing only its settings? If either answer is no, start there.

**Logs.** Writing to stdout and letting the platform route the stream is still right. That covers how logs travel, while today's questions are about what they contain: structured events, correlation context and cost. The modern factor is **observability**, with logs, metrics and traces as first-class outputs and OpenTelemetry as the common standard.

**Port binding and concurrency.** Platforms now manage processes, and serverless goes further: you export a handler, and the platform binds, scales and bills. What lasts is that an app should be self-contained and scale by running more copies of itself.

**Admin processes.** One-off tasks should run in the same environment as the app. Today that means migration jobs, idempotent and ordered database changes, and automated runbooks rather than a shell on a production host.

## What a modern edition would add

The original looks at one app at a time. Five additions cover what it leaves out:

- **API contracts:** many failures now happen *between* apps, so schemas and compatibility rules need the same care as code.
- **Security and identity:** workload identity, least privilege and supply-chain provenance are baseline today. Attach backing services through short-lived, platform-issued identity rather than long-lived credentials in config.
- **Resilience:** timeouts, retries with jitter, idempotency and backpressure keep a fleet stable when part of it fails.
- **Cost and capacity:** resource requests should state what the app really needs, because the autoscaler and the bill both act on them.
- **Delivery telemetry:** measure the path to production, including lead time and failure rate.

## How to actually use it now

It depends on what you have in front of you:

- **A new service.** Your paved road should implement the factors already. Use the document to explain *why* the road is built that way, and ask for a reason when a team departs from it.
- **A legacy estate.** The twelve questions make a cheap audit. Configuration baked into builds, state on local disks, sticky sessions, logs written to files and admin work done over SSH are your modernization backlog. Start with whatever blocks containers or platform adoption.
- **Code that people and AI assistants will change.** External configuration, explicit dependencies and clean boundaries make an app easier for either to modify safely.

The details have been partly absorbed and partly replaced. The method has lasted: *name the practices that make software uneventful to run, write them down so they can be tested, and have the platform enforce them.* Use it to add your own factors.

## Run the audit in an afternoon

Pick one service and check it against evidence rather than opinion. These questions cover the factors that most often block a move to a modern platform:

- **Build:** can you name the exact image running in production and the commit it came from?
- **Dependencies:** does a clean machine build the app from the lockfile alone, with no package installed by hand?
- **Config:** does any setting differ between environments because of a code branch such as `if production`?
- **Processes:** what is lost if you delete a running instance? Look for uploads, sessions and scheduled work held in memory.
- **Disposability:** how long does the app take to start serving, and what happens to a request in flight when it receives SIGTERM?
- **Admin work:** who last ran a command against production by hand, and is there a record of it?

Write the answers as pass, fail or unknown. An unknown usually means nobody has looked, so treat it as the next thing to test. Ask the people who carry the pager as well as the people who wrote the code, because they often know about the manual steps nobody documented. Then fix the failures in the order that they block deployment, starting with state held on local disk and configuration compiled into the build.

## Make the operating contract explicit

The twelve-factor approach is most useful as a set of boundaries to inspect. Build artifacts should be distinguishable from deployment configuration, processes should not rely on local durable state, and external dependencies should be explicit. These are design prompts rather than proof that an application is secure or reliable. A process can satisfy a packaging convention and still corrupt data during a retry.

Configuration deserves classification. A database endpoint, a feature setting and a private key are not interchangeable merely because all can be supplied at runtime. Keep sensitive values behind an appropriate identity and secret-delivery mechanism. Environment variables may be a suitable delivery interface, but their exposure through process inspection, debugging or accidental logging still needs consideration. Avoid treating a configuration style as a complete secrets lifecycle.

The disposability principle makes shutdown behavior testable. A process should stop taking new work, finish or safely release work already accepted, and exit within the platform's grace period. Queue consumers need acknowledgments tied to completed side effects. Web services need connection-draining behavior. A container restart policy is not a substitute for these contracts; it can repeatedly restart a process that leaves ambiguous work behind.

## Extend the deployment contract beyond packaging

Reproducible builds require more than a source revision. Record dependency versions, toolchain inputs and the artifact digest. A dependency that resolves differently tomorrow can produce a different binary from the same source. Build the artifact once and promote that same artifact through the intended environments, while keeping environment-specific configuration outside it. If an environment requires a different artifact, document the reason rather than quietly rebuilding during promotion.

Process-local state needs a lifetime classification. A cache can be disposable when the application can reconstruct it and tolerate the reconstruction cost. A user's uploaded document is not disposable merely because it currently resides on the container filesystem. A temporary file can become operationally important when a background task expects to read it after a restart. Inventory those assumptions and move durable state to a supported storage boundary with an appropriate recovery plan.

Logs as event streams also need a delivery contract. Writing to standard output can simplify collection, but the platform still decides buffering, backpressure, retention and access. If the application emits required audit evidence, verify that the collection path meets that requirement rather than assuming the ordinary debug-log path is sufficient. Keep secrets out of both streams. A useful diagnostic should identify a failure without exposing the credential that authorized the request.

Development and production parity should focus on behavior that can invalidate a test. Matching the database engine and important configuration may matter more than reproducing the entire production fleet. Record known differences in scale, topology, identity and external integrations. Use controlled production verification for risks that cannot reasonably be reproduced elsewhere, with bounded exposure and a tested rollback. The parity principle is a guide to reducing surprises, not a demand to duplicate every expensive resource.

Administrative tasks need the same artifact and authority discipline as ordinary processes. A one-off database migration should have an identifiable version, a bounded target and a record of its result. Running an ad hoc command from an engineer's laptop can introduce a different dependency environment and access scope. Prefer a controlled execution path that can be reproduced and reviewed, while keeping the ability to stop and recover from partial progress.

Finally, separate application health from process existence. A process that has started may still be loading data, unable to reach a required dependency or incapable of serving the promised operation. Define readiness and shutdown behavior around useful work. Liveness checks should avoid restarting a healthy process merely because a shared dependency is briefly unavailable; otherwise, the health system can amplify the original failure. Test these choices using deliberate startup and dependency delays.

Include resource limits in the process contract. A worker that assumes unlimited memory can fail differently under the deployment platform than on a developer machine. Exercise the intended limits with representative work and distinguish graceful rejection from abrupt termination and partial side effects.

## Work through an illustrative scenario

A fictional worker has a thirty-second shutdown grace period. It needs five seconds to stop new admissions, eighteen to finish the longest allowed in-flight task and four to flush required state. The modeled sequential shutdown takes twenty-seven seconds, leaving three seconds of margin. If the task can take forty seconds, the same process cannot meet the grace period without a cancellation, checkpoint or redelivery design. The chart makes the shutdown budget explicit.

| Observation | Value (seconds) |
| --- | ---: |
| Stop admission | 5 |
| Finish in-flight work | 18 |
| Flush required state | 4 |
| Remaining margin | 3 |

**Calculation and limits.** Synthetic sequential shutdown under a thirty-second grace period. Five plus eighteen plus four equals twenty-seven seconds; three remain. This assumes one bounded in-flight completion path and excludes unbounded external waits.

## Build the evidence worksheet

**Build artifact.** Identify the immutable artifact and its dependency versions independently of environment-specific configuration.

**Configuration class.** Separate ordinary settings, secrets and runtime policy with appropriate access and change ownership.

**Backing dependency.** Record the service endpoint, identity and failure behavior for each external stateful dependency.

**Admission cutoff.** State when the process stops accepting new requests or queue messages during shutdown.

**Completion contract.** Define what makes a task complete and when it is acknowledged or safely made available for redelivery.

**Grace-period budget.** Allocate time to draining, completion and required cleanup with measured margin.

## Rehearse the failure boundary

1. **Restart during a task.** Verify whether the work completes once, resumes safely or is explicitly reconciled.

2. **Change deployment configuration.** Confirm the same build artifact runs without a hidden rebuild or embedded credential.

3. **Remove local disk state.** Check that durable business state survives through the intended external storage boundary.

4. **Delay shutdown completion.** Observe the platform kill behavior and improve cancellation or checkpointing before increasing retries.

## Sources for the mechanisms

- [The Twelve-Factor App](https://12factor.net/)
- [Kubernetes production considerations](https://kubernetes.io/docs/setup/production-environment/)
