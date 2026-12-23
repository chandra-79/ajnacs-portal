---
title: "Conway's Law as a Design Tool: Team Topologies and the Architecture You'll Ship Anyway"
description: "How team boundaries shape software, and how to use that on purpose: four team types, three ways of working together, cognitive load and a workshop to try."
date: 2027-09-06
tags: ["Engineering Leadership", "Architecture", "Team Topologies", "Platform Engineering", "Engineering Practice"]
format: article
---

Conway's Law says that organizations tend to design systems that mirror how their people communicate. If three teams build a compiler, you are likely to get a compiler in three parts.

It is a tendency, not a certainty. But it is common enough that ignoring it is risky: you draw one architecture, and the org chart quietly builds another. The practical response is to design the teams and the software together. This is often called the **inverse Conway maneuver**, and the book *Team Topologies* gave it a useful vocabulary.

## Why it happens, and how big a team's share should be

The cause is the cost of talking. Inside a team, changing an interface takes a short conversation. Between teams, it takes a meeting, a ticket and a place in someone else's plan. So interfaces inside a team keep changing, interfaces between teams harden, and components drift toward team boundaries whatever the diagram says.

That leads to **cognitive load**: a team can only look after what its members can understand, including the business rules, the operations and the tools. When a team has too much, decisions slow down, shortcuts appear and maintenance is skipped.

This gives a first design rule: **size a team's share of the system to what the team can understand and run.** One team that builds, deploys and supports a service keeps ownership, release and communication in the same place.

Counting services does not tell you whether the load is right. Forty services across six teams is about seven each. That may be easy with good tooling and simple services, or far too much without them. Look at the work itself before deciding that a team is overloaded.

## Four team types, three ways of working together

*Team Topologies* describes four kinds of team:

**Stream-aligned teams** are the default, and most teams should be this kind. Each one owns a product area or customer journey from end to end: it builds it, ships it and runs it. The other three kinds exist to help these teams.

**Platform teams** provide internal products such as deployment, monitoring and data infrastructure. Judge them by how many teams choose to use the platform and how much work it saves them, not by a rule that everyone must.

**Enabling teams** help other teams learn a skill, such as reliability or security, and then move on. If one can never leave, the skill has not been transferred.

**Complicated-subsystem teams** own the few parts that need deep specialist knowledge, such as a pricing engine or a video codec. They make sense when the specialism is real and the interface can stay small.

The book also names three ways for teams to work together:

- **X-as-a-service:** one team uses what another provides, with little discussion. This suits steady, well-understood work.
- **Collaboration:** two teams work closely for a while. It is powerful and expensive, so use it to discover something, then stop.
- **Facilitating:** one team coaches another. This is how enabling teams work.

Mismatches are useful clues. Two teams that never stop collaborating may have a boundary in the wrong place. A platform you can only use by filing tickets is not self-service yet. A team blocked every quarter by the same shared service has a dependency that nobody designed.

## Using it on purpose

Sketch the architecture you want and the teams that would own it side by side. Then ask whether the proposed teams could change their parts without constant coordination.

Suppose you want to split a monolith by business capability. Teams organized around those capabilities will help, but a new reporting line does not separate a shared database or make releases independent. Try one boundary first and measure the cost before reorganizing everyone.

The classic mistake is a microservices program run by a frontend team, a backend team and a database team. Every feature still crosses all three, so you end up with distributed layers instead of independent services.

Keep three things in mind.

**A reorganization is an architecture change.** Each one leaves half-finished boundaries behind. Do it rarely and deliberately, with the architecture diagram on the table.

**Write ownership down.** Say who approves changes, owns the data contracts, answers incidents and pays for maintenance. A separate operations team can work well, as long as those answers are clear.

**Channels and meetings are structure too.** A shared chat channel, a mandatory design review and an architecture guild all influence decisions. Keep the ones that help. Invest in clear interfaces, such as API contracts and service-level agreements, so that teams need fewer conversations about routine matters and have time for the ones that count.

In short, treat the org chart as part of the architecture. List your team boundaries as carefully as you list your services. When two teams keep running into friction, look at the boundary between them before you look at the people. Ask what each team is waiting for, how often it happens and whether a clearer interface would remove the wait. The answers usually point to one or two boundaries that are worth changing first.

## Use the law as a hypothesis, not a prediction engine

Conway's original argument connects communication structures and system design. It does not establish that every organizational boundary creates a service or that every shared database proves poor ownership. Regulation, inherited technology, economics, product history, and deliberate coordination also shape architecture. Treat the relationship as a useful diagnostic hypothesis: where communication is repeatedly required, inspect whether the technical and organizational boundaries fit the work.

Start with a real change rather than an idealized organization chart. Trace a customer-facing request from discovery through design, implementation, review, deployment, and support. Mark where another team must act, what information crosses the boundary, and why that participation is necessary. A security review may be a valuable control. A repeated request for an undocumented deployment parameter may be avoidable friction. Counting both as identical handoffs would obscure the decision.

Map runtime dependencies separately from delivery dependencies. Two services may communicate at runtime while their teams release independently through a stable contract. Conversely, two modules in one repository may require synchronized planning because ownership or testing is unclear. Repository count, service count, and team count are not interchangeable measures of autonomy.

## Worked example: reduce a specific coordination burden

Consider a hypothetical product area that makes ten similar changes per month. Each change requires three external coordination steps, giving thirty external steps monthly. A boundary redesign and an automated compatibility check remove two routine approvals while preserving one necessary security review. The same ten changes now require ten external steps. The chart compares thirty and ten coordination steps, a reduction of twenty, or approximately 66.7%.

That calculation does not demonstrate a 66.7% improvement in delivery speed. The removed steps might have been fast, the retained review might dominate waiting, or the new automation might introduce maintenance work. The measure is deliberately narrow: required external coordination steps for a defined class of change. Record elapsed waiting and active effort separately if the goal is to understand delivery time.

A pilot should verify that the change class really remained comparable. If the later sample contains only easy work, the apparent improvement is selection bias. Retain examples of exceptions and failed attempts. Inspect whether the receiving team now handles work that previously belonged elsewhere, and whether that transfer is staffed. A reduced handoff count can conceal an overloaded team rather than a better boundary.

## Distinguish ownership from isolation

A team owning a service needs authority to make routine decisions, access to the relevant evidence, and a route to obtain specialist support. It does not need to perform every task alone. Central security, database, network, or compliance expertise can remain valuable. The question is whether the interaction is explicit and proportionate, with predictable responsibilities and escalation, rather than an informal dependency on whoever happens to answer a message.

Create a responsibility map for incidents, deployment, data changes, access review, and lifecycle decisions. Include the shared infrastructure underneath the service. If application engineers own the service-level objective while another group owns the database, define how the groups investigate failures and prioritize capacity work together. A slogan about end-to-end ownership does not resolve a contested operating boundary.

A good service interface also includes operational expectations. Document supported requests, error behavior, versioning, rate limits, and the contact path for an incident. If a consumer must join a weekly meeting simply to learn whether an endpoint is safe to use, the contract may be incomplete. However, collaboration during an uncertain discovery phase can be entirely appropriate. The goal is to choose the interaction deliberately, not to eliminate human communication.

## Assess cognitive load through concrete work

Cognitive load is useful vocabulary, but a manager cannot infer it reliably from service count alone. Ask engineers which changes require unfamiliar knowledge, which runbooks are hard to follow, and which responsibilities compete during an incident. Observe whether people can make routine changes without reconstructing several unrelated domains. Pair those reports with evidence such as support requests, onboarding obstacles, and recurring operational errors.

Separate inherent domain complexity from avoidable tool friction. A specialist pricing algorithm may remain difficult even with excellent deployment tooling. An undocumented build command is a different problem and likely needs a different intervention. A platform team can standardize the latter without pretending to remove the former. Avoid turning a subjective survey into a precise ranking of teams; it is evidence for a discussion, not a calibrated unit of mental effort.

Before moving ownership, inventory the skills and capacity required by the receiving team. A new boundary that transfers incidents without training or staffing creates an operational gap. Plan a transition period with joint work, a named support contact, and an explicit exit condition. The exit condition should demonstrate independent operation of representative tasks rather than merely the arrival of a calendar date.

## A boundary-design workshop

Choose one recurring change and gather the teams involved. Draw the current sequence using actual artifacts: tickets, pull requests, deployments, and incident records. Ask each participant what they need from the previous step and what they produce for the next. Identify the handoff whose purpose is least clear. Propose one change to that boundary, such as a self-service interface, a shared contract test, or a narrower responsibility split.

Write an architecture decision record explaining the expected benefit and the risks. Name the measurement that would support the proposal and the observation that would disprove it. For example, removing a manual deployment approval might reduce waiting but increase failed releases; both outcomes need monitoring. Agree on a limited pilot and a rollback path for the process itself.

Review the result with the people who do the work. A topology that looks elegant on a slide may still impose awkward support boundaries. Keep the design that makes the chosen workflow safer and easier, and revise the parts that do not. Organizational design is a continuing constraint-management activity. Conway's observation helps ask better questions; it does not remove the need to test the answers against delivery and operational evidence.

## Sources and further reading

- [Melvin Conway · The original design and communication thesis](https://www.melconway.com/Home/Conways_Law.html)
- [Team Topologies · Key concepts](https://teamtopologies.com/key-concepts)
- [Architectural Decision Records · Motivation and definitions](https://adr.github.io/)
