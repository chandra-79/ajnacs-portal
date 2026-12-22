---
title: "Architecture Governance: Decision Rights, Supported Paths and Evidence"
description: "Use decision records, automated checks and timely review to make architectural obligations explicit without unnecessary waiting."
date: 2027-06-18
tags: ["Architecture", "Engineering Leadership", "Platform Engineering", "Engineering Practice"]
format: article
---

Architecture governance tends to fail in one of two ways:

- **The review board.** A monthly committee, staffed by architects far from delivery, must pass every significant design. It adds weeks of delay, and teams learn to describe what they were already building in whatever words get approved.
- **Full autonomy.** Teams decide everything. A couple of years later the estate has eleven message brokers, five half-adopted frontend frameworks, no shared security posture, and integration costs that grow with every hire.

**Governance exists to keep decisions coherent over time at the lowest cost to delivery.** The committee makes the cost too high, and full autonomy gives up on coherence.

A practical approach can combine four mechanisms, with required review retained where the decision's consequences justify it.

## Principles and decision records

Governance starts with intent that is written down and explained. Keep a **small set of architecture principles** that decide something. "We value scalability" does not. These do:

- Services own their data; no shared databases across team boundaries.
- Buy what is generic, build what sets us apart.
- Everything can be deployed independently.

Give each principle its reason and admit its price. A principle with a hidden cost is dropped the first time someone meets that cost.

Beneath the principles sit **architecture decision records**, which do most of the work. An ADR captures one significant decision on about a page: the context, the options weighed, the choice and its consequences. It lives in the repository next to the code it governs.

ADRs help in two ways. They answer "why is it like this?" in minutes, long after the people involved have moved on. They also make decisions **reviewable without a gate**: anyone can read, comment and challenge in their own time, and writing the context forces the author to think it through.

Three rules keep ADRs alive:

- **Write them when the decision is made**, not from memory a year later.
- **Never rewrite them.** A reversed decision gets a new record that points back to the old one, so the history survives.
- **Define "significant" by reach:** hard to reverse, crosses team boundaries, or sets a precedent. Choosing a message broker needs a record; choosing a local helper library does not.

A useful record can be this short:

- **Context:** two services need the same customer address, and one copies it nightly.
- **Options:** keep the copy, call the owning service, or subscribe to its change events.
- **Decision:** subscribe to change events.
- **Consequences:** the copy can lag by a few seconds; the team now runs a consumer and must handle replays.
- **Revisit when:** a feature needs the address to be exact at the moment of use.

The last line is easy to leave out. It tells a future team when the decision no longer applies, so they do not have to guess whether it still holds.

## Paved roads and automated checks

Enforcement works best when the preferred way is also the easy way. A **paved road** is a supported stack with templates, CI, observability, security and deployment already connected. Teams may leave it, but then they own what it was providing. The question shifts from "is this allowed?" to "is leaving worth it to you?" The people who will pay for the choice answer it, and an ADR records why.

Some rules must hold everywhere: security floors, data-protection obligations, contracts between systems. Enforce those with **automation, not meetings**:

- **Policy as code** in pipelines rejects the unencrypted bucket, the unpinned dependency, or the schema change that breaks the previous version.
- **Fitness functions** check that architectural properties still hold, such as dependency direction, service boundaries and latency budgets.
- **Scorecards** show each service's position on a dashboard its owners can see.

Automated checks can evaluate declared properties often. Deployed behavior, and obligations nobody has modeled, still need other evidence.

## Advisory review: people where judgment is needed

Human review remains, as a service rather than a gate. A standing advice forum (weekly, open, with notes) is a place teams bring designs early because it helps them. They get senior perspective, a pointer to another team's ADR on the same problem, and early warning when two teams are on a collision course.

Three rules keep it advisory:

- **Attendance is invited, not required,** except for the high-reach decisions the principles define.
- **Advice is recorded in the team's ADR, and the team decides.** Accountability stays with the owners.
- **The architects are practitioners on rotation** from delivery teams, not a separate group.

This keeps the one thing the old board did well, which was seeing patterns across the estate, without its delay. Watch voluntary demand. When teams bring early drafts, the forum is working. When they arrive with finished designs looking for a blessing, it has become the board again.

## Running it: the portfolio view and useful metrics

The remaining leadership work covers the whole portfolio:

- **A technology radar** with adopt, trial and hold entries. Include the deprecated technologies still in use, with migration dates.
- **A review of exceptions as a trend.** Three teams leaving the paved road in the same direction means the road needs a new lane. The exception log is one of the platform team's best sources of requirements.
- **Measures of the governance itself:** time from idea to recorded decision, paved-road adoption, the number and direction of exceptions, and how often "why is it like this?" has an answer someone can find.

Leave out compliance percentages for mandated patterns. They reward teams for looking compliant.

In short: write down the intent, make the supported path easy, keep people where judgment is needed, and measure what it all costs. When this works, teams barely notice it. Decisions keep moving, and the important ones have a reason someone can look up.

## Distinguish a principle from a mandatory control

A principle guides tradeoffs; a mandatory control defines a requirement that a team cannot waive on its own. Mixing them creates confusion. “Prefer supported database services” can allow a justified exception. “Protect customer data according to the applicable access policy” requires evidence and an authorized decision process. Label the difference so teams know what they can decide locally.

Decision rights should follow the effect of the change. A local implementation choice can remain with the owning team. A shared protocol change requires affected consumers. A new data-processing arrangement may require security, privacy, and contractual review. A lightweight process does not mean every review is optional; it means the required review has a clear reason, scope, and response time.

Create an escalation path for disagreement. An advisory forum is useful, but a team needs to know who resolves a conflict when two services require incompatible contracts or an exception shifts cost to another owner. Record the decision and its consequences rather than leaving unresolved disagreement disguised as consensus.

## A hypothetical decision-latency model

Consider an invented review workflow with three elapsed components: three days preparing an unnecessarily large document, four days waiting for a meeting, and one day resolving the actual decision. Total elapsed time is eight days. A revised workflow assumes one day of focused preparation, two days waiting for asynchronous feedback, and the same one day of resolution, totaling four days.

The chart compares eight and four days. These are planning assumptions, not observed productivity gains. The model does not claim that less documentation always halves review time or that every decision should be rushed. Its purpose is to separate preparation, waiting, and substantive decision work so a team can measure the actual source of delay.

In a real review, record when a sufficiently complete request arrived, when feedback was provided, and when the decision was made. Otherwise a team can appear slow because it includes weeks before requirements existed, while another appears fast by starting the clock at approval. Publish the start and stop rules alongside any metric.

## Give exceptions a lifecycle

An exception record should name the unmet requirement, why the supported path is unsuitable, compensating measures, owner, review date, and exit condition. The exit condition may be migration back to the supported path, acceptance of a new supported option, or retirement of the workload. An exception with no review mechanism becomes undocumented permanent policy.

Do not make exception count a target to minimize without context. A falling count can mean the platform improved, or that teams stopped reporting deviations. A cluster of similar exceptions can reveal a missing capability. Review the reasons and outcomes, not just the total.

Cost ownership must be explicit when a team chooses an unsupported tool. Who patches it, operates it during leave, restores its data, and handles provider changes? A small trial can have a lighter bar than a business-critical production service. Define the promotion threshold before the experiment quietly becomes indispensable.

## Automated checks need evidence of coverage

A dependency rule can detect forbidden imports. A policy check can reject an unapproved configuration. A compatibility test can exercise known consumer expectations. Each check has a scope and blind spots. Describe those limits and test that a deliberate violation is detected.

Avoid equating a green pipeline with complete architectural conformance. Runtime permissions, manual configuration, data flows, and emergency changes can diverge from the repository. Reconcile selected deployed properties with the declared configuration and investigate drift. The check should protect an important obligation rather than merely enforce a naming preference.

False positives also have an operating cost. A rule that repeatedly blocks legitimate work without a clear repair path trains teams to bypass it. Provide an actionable message, a documented exception mechanism, and an owner who maintains the rule. Review whether the rule still reflects the architecture decision it was created to support.

## Make supported paths measurable services

A platform template is useful when a team can deploy and operate a representative workload through it. Test onboarding from a fresh account, with the permissions and knowledge a new team has. Include observability, rollback, dependency updates, and incident ownership rather than stopping at a successful first deployment.

Measure task completion, support effort, and the reasons teams depart from the path. A high adoption percentage can hide coerced use of a poor workflow. A lower percentage can be reasonable when the supported path intentionally covers only a subset of workloads. State the eligible population before reporting adoption.

Keep the supported path versioned and maintained. Teams need migration guidance when the template changes; copying a repository once does not make downstream services inherit future fixes automatically. Decide whether updates are pulled, generated, or centrally delivered, and test that mechanism on an existing service.

## A governance tabletop exercise

Bring one hypothetical proposal: a team wants a new message broker because the current platform cannot meet a required delivery pattern. Identify the requirement, two alternatives, affected consumers, operating owner, data lifecycle, and recovery obligations. Decide which checks can be automated and which require judgment.

Run the proposal through the documented decision process with a time limit for feedback. Record missing information and unnecessary steps. Then introduce an urgent security issue in the preferred option and determine who can change the decision. This tests the governance system under changing evidence rather than only under an orderly presentation.

The output should be a concise decision record, an implementation owner, validation criteria, and a revisit trigger. Retain the rejected options and their relevant tradeoffs without producing a transcript of every conversation. A future engineer should be able to understand why the choice made sense and what changed when it was superseded.

Governance earns its place by making consequential decisions clearer and obligations easier to fulfill. It should reduce hidden dependency and ownership problems while keeping review effort proportional to the decision. Neither a committee nor an automated gate is inherently sufficient; the evidence, decision rights, and operating feedback determine whether the process works.

## Further reading and source boundaries

- [Michael Nygard: architecture decision records](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
- [ArchUnit: automated architecture checks](https://www.archunit.org/userguide/html/000_Index.html)
- [C4: architecture review checklist](https://c4model.com/diagrams/checklist)
