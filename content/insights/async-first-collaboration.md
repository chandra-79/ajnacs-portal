---
title: "Async-First Engineering: Collaboration Design for Teams That Don't Share a Clock"
description: "Distributed teams fail by importing office habits into time zones that can't hold them. Writing as the collaboration substrate, the sync-time budget, decision latency engineering, and the artifacts — RFCs, ADRs, updates — that replace presence with legibility."
date: 2028-09-18
tags: ["Engineering Leadership", "Remote Work", "Developer Experience", "Engineering Practice", "Team Topologies"]
format: article
---

Distributed engineering organizations can struggle when they import synchronous habits into asynchronous realities: the decision that waits for a meeting that can't be scheduled across nine time zones for eleven days; the context that lives in a hallway that no longer exists; the junior engineer who can't tap a shoulder and instead loses an afternoon; the meeting held at someone's 6 AM forever because the calendar won once. Async-first is not "remote work" (plenty of remote teams run synchronous cultures over video, exhaustingly) it's a *collaboration architecture* built on a different substrate: **writing, artifacts, and designed decision paths** in place of presence. And like every architecture in this series, it has load-bearing components that fail predictably when skipped.

## Writing is the infrastructure

The async organization runs on documents the way the sync organization runs on meetings, and the document genres map to the decision types:

- **RFCs/design docs** for the consequential-and-reversible tier (proposal written, circulated with an explicit comment window, decided by a named owner — the advice-process model from governance practice: input is gathered, but the decision has one accountable name and a deadline, because async's characteristic failure is the proposal that gathers comments forever while nobody owns closing it).
- **ADRs** for the record (the archaeology-prevention layer, doubly valuable when the author sleeps while the reader works).
- **Written weekly updates** replacing status meetings (broadcast, skimmable, linkable — the update that took fifteen minutes to write replaces the meeting that took ten people-hours to hold; the discipline is enforced structure — what shipped, what's blocked, what's decided — not diary prose).
- **The question-answer commons** (decisions and answers land in searchable, public-by-default channels and docs, with restricted channels for confidential material — because the async organization's knowledge compounds only if answers are *findable*; a reusable answer can help later readers when it is maintained and shared with the appropriate audience, and the culture that defaults to public threads is doing knowledge management as a side effect of existing).

The skill investment this implies is real and underfunded: **writing quality is engineering leverage** in an async organization — the ambiguous paragraph that spawns three clarifying round-trips costs a day per round-trip at time-zone latency (the queueing math applied to conversation: each exchange is a queue traversal, and the wait dominates the service time). Teams that treat "communicates precisely in writing" as a first-class engineering competency (hired for, reviewed on, coached) are buying latency reduction at the source. (The AI-era note cuts both ways: assistants make drafting cheaper and volume higher, which raises the premium on *concision and curation* — the context-engineering insight that attention is the scarce resource applies to human readers first.)

## The sync-time budget: scarcity as design principle

Async-first doesn't mean sync-never — it means synchronous time is the *expensive, budgeted resource*, spent deliberately on what genuinely needs bandwidth: conflict resolution, ambiguous design exploration, relationship formation (the trust that makes later async candor survivable — new teams and new members need *more* sync early, front-loaded deliberately), and incident response (the incident-command structure is explicitly synchronous, and that's correct — the severity tier *is* the sync-override switch). The design rules for what remains:

- **Overlap hours as shared contract:** An agreed window where working hours intersect, when one exists, protected for the high-bandwidth work — and honestly assessed: a team spanning zones with zero overlap needs explicit handoffs and an honest assessment of the work that still requires shared hours.
- **Meetings with artifacts or not at all:** Pre-read documents, decisions recorded, notes posted for the absent — a meeting that leaves no artifact didn't happen for half the organization.
- **Rotation of the pain:** The recurring meeting's time slot alternates so no region owns the 6 AM permanently — the fairness discipline from on-call practice, applied to calendars.

## Decision latency: the metric async lives or dies on

The steelman objection to async is speed ("everything takes a week"), and it's true exactly when decision paths are undesigned. The engineering response is to treat **decision latency like the SLO it is**: classify decisions by reversibility (the two-way-door tier is decided by whoever owns it, immediately, documented after — importing consensus ceremony into reversible decisions is where async organizations rot into slow ones; the one-way-door tier gets the RFC treatment with explicit windows and named deciders), instrument the flow (time-from-proposal-to-decision, per tier — the flow-metrics discipline pointed at governance; a two-week median on reversible decisions is a process bug with an owner), and design the escalation valve (the decision stuck past its window escalates automatically to the named tiebreaker — because async's pathological case is the polite deadlock where everyone's waiting for someone else's time zone, and the valve converts it into a bounded delay).

Pair it with the **blocked-work protocol**: the engineer blocked at their 10 AM doesn't wait for your 10 AM — the norm is post-the-blocker-publicly-and-switch-tasks, which requires the WIP hygiene from flow practice (a limited, explicitly prioritized alternative task when switching is useful) and turns time-zone latency from idle time into parallelism.

The closing frame mirrors the series' oldest theme: async-first is Conway's Law embraced at the temporal dimension — communication structure *is* system structure, and a team distributed across time will produce artifacts, decisions, and systems shaped by how deliberately that distribution was designed. Done lazily, it's the office's meetings at worse hours with longer waits. Done as architecture (writing as substrate, sync as budget, decisions as instrumented flows, knowledge as searchable commons) it produces the thing co-located teams quietly envy: an organization whose reasoning is *written down*, whose decisions are findable, and whose best engineers can live anywhere the talent is.

## An operating contract for a distributed team

Start with availability, decision authority, and urgency rather than a new documentation tool. Availability means the hours during which someone is contracted and reasonably expected to respond. It does not mean their chat presence. Publish team coverage, local holidays, and the path for urgent operational problems. A reply window spanning a weekend is different from a window spanning two working days. State which clock an agreement uses so that a Friday proposal does not silently expire before another region returns on Monday.

Decision authority deserves its own field. A proposal can identify a decision owner, required reviewers, optional advisers, and the people who will implement it. Those roles are different. Security approval may be mandatory for a credential change; a broad invitation for feedback does not give every reader a veto. Conversely, a deadline does not authorize the owner to bypass a required control because the reviewer was absent. The escalation path must provide a qualified substitute or delay the change explicitly.

Urgency is also separate from importance. An important migration can tolerate a written review over several days. A live availability incident may need a coordinated call immediately. Reserve the incident channel for an actual operational condition and keep its timeline visible to the next shift. A calendar preference is not an incident. Repeated use of emergency channels for ordinary work is evidence that the normal decision path needs repair.

## Worked example: count waiting separately from work

Consider a hypothetical API proposal passing between two regions. In the initial process, three clarifications each wait sixteen elapsed hours for the next response window. Drafting and review consume four active hours in total. The simple sequential model therefore takes 3 × 16 + 4 = 52 elapsed hours. A revised proposal includes a request example, compatibility constraints, an explicit recommendation, and a named reviewer. It requires one clarification with the same sixteen-hour wait and the same four hours of active work: 20 elapsed hours.

The accompanying chart compares 52 and 20 elapsed hours. Its arithmetic reduction is 32 hours, or approximately 61.5% of the initial duration. These are invented inputs for a worksheet, not observed customer results or a prediction for remote teams. The model assumes the waits do not overlap and excludes weekends, reviewer absence, and implementation. It does not claim that writing more always reduces delay. A much longer proposal could increase review time enough to erase the benefit.

A real study would record proposal-ready time, first substantive response, each request for clarification, decision time, and implementation-ready time. Use timestamps with an explicit time zone. Preserve unfinished proposals in the dataset; excluding them produces an attractively fast distribution by hiding the slowest work. Split urgent operational decisions from ordinary design choices, then inspect both the median and the slow tail. A small sample supports local improvement discussions, not a universal service-level promise.

## A proposal worksheet that reduces round trips

Write the decision in one sentence: for example, whether to maintain both old and new event schemas for a migration window. State what must remain true, including compatibility, data retention, and rollback constraints. Provide a concrete request or event sample. List the plausible alternatives and explain the actual tradeoff: retaining both formats costs storage and testing effort, while switching immediately may break an older consumer. A reader should be able to disagree with the recommendation without first reconstructing the system.

Then identify missing information. If no one has established which consumers still use the old schema, say so and assign an inventory task. A proposal should not turn unknowns into confident prose. Separate evidence from assumptions in the document itself. Link the test run or dependency inventory rather than copying a summary that loses its date and scope. Explain which new evidence would change the proposed choice.

Close with a comment deadline, decision owner, required approvals, and escalation route. After a decision, update the document with the outcome and reasons. Preserve the rejected alternatives because a future engineer may reasonably ask the same question. Link implementation work to the decision, and link any later reversal back to the original record. This creates a navigable history without requiring readers to search through a long chat conversation.

## Accessibility, confidentiality, and participation

Written collaboration can help people who need time to process a proposal, but it can also disadvantage people reading in a second language or using assistive technology. Prefer short paragraphs, descriptive links, and text alternatives for diagrams. Do not encode the only distinction between accepted and rejected options in color. Offer a short explanation session when the writing is unclear, then improve the document so that later readers receive the benefit too.

Public-by-default means visible to the appropriate authorized audience. Personnel matters, customer data, security weaknesses, and commercial negotiations require access boundaries. Summarize a restricted decision safely where broader teams need the outcome, while preserving the detailed evidence in the correct location. Searchability is not a reason to publish a secret or widen permissions without review.

Silence is particularly ambiguous. It can mean agreement, absence, overload, uncertainty, or that the person did not know their response was required. Record acknowledgment from required reviewers. For optional feedback, explain beforehand how a lack of comment will be treated. Never turn an unread message into evidence of consent for a decision that requires explicit approval.

## Run a bounded collaboration experiment

Choose one recurring decision class for a short trial, such as backwards-compatible API additions. Keep incident response and sensitive personnel processes outside the experiment. Sample recent decisions to establish where delays occurred. Introduce the worksheet and coverage agreement, then compare similar decisions over the next review period. Ask participants whether they could find the outcome and whether the process respected their working hours.

Watch for displacement. Fewer meetings may coexist with longer documents, more private messages, or hidden evening work. Measure the total review effort as well as the elapsed decision time. If people are producing status updates solely to prove activity, simplify the reporting requirement. If questions keep returning, improve the artifact that should answer them. The useful outcome is a team that can make sound decisions with predictable participation, not a record number of documents or an empty calendar.

## Sources and further reading

- [Google · Technical writing courses](https://developers.google.com/tech-writing/overview)
- [Architectural Decision Records · Motivation and definitions](https://adr.github.io/)
- [Google SRE Workbook · Incident Response](https://sre.google/workbook/incident-response/)
