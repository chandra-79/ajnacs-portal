---
title: "Technical Due Diligence: Reading a Company's Engineering in Two Weeks"
description: "How to assess a company's technology in two weeks: what to look at, questions that work, how to weigh evidence and how to write findings a buyer can use."
date: 2027-10-01
tags: ["Engineering Leadership", "Technology Strategy", "M&A", "Architecture", "Technical Debt"]
format: article
---

Technical due diligence means judging years of engineering decisions in a few days, with limited access, while everyone you meet has prepared for the conversation. The buyer wants to know what the technology is worth, what it costs to run and what could go wrong. The seller wants the deal to close.

You cannot audit a whole company in two weeks. You can gather good evidence about the risks that matter most, and say honestly how sure you are.

## What to assess (mostly not the code)

The obvious question is "is the code any good?" It is rarely the most useful one. Quality varies within every codebase, and code can be fixed. Look instead at four things that are expensive to change.

**Does the architecture match its description?** A single, well-understood application can be a better asset than a set of "microservices" that must all be released together. Ask an engineer to describe what happens when a customer places an order: which systems, which teams, and what breaks. Then compare the answer with the slides.

**Can the team deliver?** Ask for raw data, not a summary: how often they release, how long a change takes to reach production and how many releases need a quick fix. Watch one deployment from start to finish. An afternoon of observation tells you more than the statement "we have automated pipelines".

**What obligations come with it?** This is where surprises hide:

- **Licenses.** Which open-source components are used, and on what terms? Lawyers should judge the consequences.
- **Security.** How are secrets stored, how quickly are known vulnerabilities patched, and what happened after the last penetration test?
- **Personal data.** Where is it kept, including in logs, and can it really be deleted?
- **Contracts.** Which vendor agreements expire soon, and which prices will jump?

**Who holds the knowledge?** Ask in several interviews, "Who would you call if this broke at 3 a.m.?" If the same two names keep coming up, you have found a risk. Check what is written down, and ask recent hires how long it took them to become productive.

## How to learn a lot in a short time

A few habits help you get past polished presentations:

- **Compare what people say with what the records show.** Code history, tickets and incident logs each tell part of the story. Repeated incidents show what past reviews failed to change.
- **Talk to people at different levels.** Leaders give you the vision. An engineer who has been there four years gives you the history. Ask what they would fix with a free quarter, and why it has not happened yet.
- **Notice openness.** A team that names its weak spots and explains past incidents in detail is usually in better shape than one with a smooth answer for everything.
- **Run simple scans, if you have permission.** Tools that list dependencies and look for exposed secrets give you concrete things to discuss.
- **Estimate the repair.** "One region only, about two quarters of work for a small team" is useful to a buyer. "Poor resilience" is not.

## Write findings that people can act on

Sort the findings by what the buyer can do with them:

- **They change the price.** Running costs, a rebuild that the roadmap quietly depends on, or license problems.
- **They change the terms.** Agreements to keep key people, or fixes that must be finished before closing.
- **They shape the integration.** Merging sign-in systems, matching customer data, or combining teams that release at very different speeds.
- **They undermine the deal.** The "AI platform" is an outsourced demo, or the design cannot reach the scale the plan assumes. Raise these at once, with evidence. Do not save them for the report.

State how confident you are in each finding, and why. A two-week review that sounds certain about everything should make its readers suspicious.

If you lead technology in a company that nobody is buying, the same list still works as a health check. Does your documentation match reality? Could someone else run each system? Do you know what you depend on? Good answers are worth having whether or not anyone comes to look.

## A plan for ten working days

- **Days 1 and 2.** Agree on scope and access. Read the documents. Write down the three beliefs that the deal depends on.
- **Days 3 to 5.** Interview leaders and engineers. Ask for the raw release, incident and cost data.
- **Days 6 and 7.** Watch a deployment and a restore. Run the scans you have permission for.
- **Day 8.** Follow up on whatever did not match.
- **Days 9 and 10.** Write the findings, estimate the repairs, and check the facts with the target's team before the report goes out.

If something serious appears on day 3, report it on day 3.

## Agree the assessment boundary before collecting evidence

Technical diligence should begin with an engagement scope: the systems, entities, environments, and questions the assessment covers. Record who authorizes access and which activities are permitted. Read-only repository access, interviews, configuration review, and scanning have different operational implications. Do not run a scanner against a production service merely because someone supplied its URL. Agree the method, timing, credentials, data handling, and incident contact before any active testing.

State what the assessment cannot establish. A short review can identify documented risks and inspect selected controls, but it cannot guarantee that a company has no vulnerabilities or that every architectural claim is correct. Restricted access should appear as a limitation in the report. An unavailable artifact is not automatically evidence of misconduct; it is a constraint on confidence that may require follow-up.

Define the investment question. An acquirer integrating identity and billing systems needs different evidence from an investor evaluating whether a product can support a larger customer base. A generic checklist is useful for coverage, but the strongest work connects technical findings to the actual transaction thesis. Keep business assumptions visible so that a change in strategy can trigger a different interpretation of the same engineering evidence.

## Build an evidence register

For each finding, record the claim, the source artifact, the collection date, the environment, and the verification method. An architecture diagram is an assertion; a sampled request trace or configuration export may help test it. A successful restore demonstration is evidence about that specific backup and procedure, not all backups. Preserve the distinction between observation, inference, and an unverified management statement.

Use interviews to explain mechanisms and locate evidence. Ask an engineer to walk through a recent release or incident, then compare the account with timestamps and artifacts. Differences can reflect outdated documentation, terminology, or incomplete memory. Investigate before treating them as dishonesty. A respectful interview often produces more useful detail than an adversarial attempt to catch someone contradicting a slide.

Protect sensitive material. The report may contain vulnerabilities, customer data locations, contract details, and information about employees. Limit distribution to the authorized audience and agree retention and deletion rules. Do not paste raw secrets into a report to prove that a secret was found. Record enough evidence to support remediation while keeping the credential itself in an approved secure process.

## Worked example: remediation capacity as a planning input

Consider a hypothetical assessment that identifies three scoped work packages: eighty engineer-hours for dependency upgrades, forty for a restore rehearsal and documentation, and sixty for tightening deployment permissions. The estimated total is 180 engineer-hours. A named team can allocate thirty hours per week to this work, giving a simple capacity lower bound of six weeks if tasks can be sequenced without additional waiting.

The chart shows the three work-package estimates, not measured effort or a guaranteed completion schedule. The arithmetic excludes procurement, specialist availability, release windows, and newly discovered work. If the restore rehearsal depends on an environment available only next month, six weeks of effort divided by capacity does not establish a six-week calendar duration. State those dependencies separately.

Attach a range or scenario to estimates that remain uncertain. For example, a dependency upgrade may require only configuration changes or may expose an incompatible API. A focused compatibility test can reduce that uncertainty. Avoid presenting a large remediation number as precise merely because the spreadsheet sums its inputs exactly. Precision of arithmetic is not precision of evidence.

## Inspect recovery and delivery through demonstrations

Ask for a representative build and deployment demonstration in an approved environment. Record what is automated, what requires privileged intervention, and what happens when a step fails. A pipeline screenshot proves that a pipeline exists; it does not prove that the pipeline deploys the current product reliably. Inspect artifact identity and the connection between source revision, build output, and deployed version.

For recovery, choose a defined scenario and objective. A database restore may demonstrate data recovery while leaving application configuration, identity, or external dependencies unresolved. Measure from the agreed start event to usable service and identify the latest recoverable data point. Do not substitute backup completion logs for a restore test. Also avoid treating one successful rehearsal as proof of every disaster scenario.

Review incident records for recurrence and follow-through. A low incident count can reflect reliability, limited usage, weak detection, or incomplete reporting. Ask how incidents are defined and collected. A high count can similarly reflect excellent visibility rather than poor engineering. Interpret the records alongside service objectives, customer impact, and operational context.

## Security, licensing, and contracts need the right expertise

Automated dependency and secret scans are useful leads, not final determinations. Validate whether a component is deployed, reachable, and used in a way relevant to the finding. A scanner can miss custom code, runtime configuration, or a dependency outside its inventory. Document tool versions and coverage. Route urgent confirmed exposures through the agreed contact path rather than waiting for the final presentation.

License obligations depend on the specific license, use, distribution, and contractual context. Engineering can inventory components and describe how they are incorporated; qualified legal reviewers should determine obligations and transaction implications. Avoid classifying every copyleft component as a defect or treating a software composition report as a legal opinion. The same separation applies to privacy, employment, and commercial contract questions.

Assess key-person dependency through operational tasks, not personality judgments. Determine whether another authorized person can build, deploy, restore, and diagnose representative systems. Documentation, rehearsals, and access continuity can reduce the dependency. Do not speculate about an employee's intentions or infer likely departure from an interview style. Report the capability gap and the evidence supporting it.

## Produce findings that support a decision

A useful finding contains the condition, evidence, consequence, confidence, proposed response, owner, and unresolved questions. Distinguish a confirmed inability to restore from a restore capability that was not demonstrated. Both may matter to a buyer, but they are not the same claim. Explain which additional evidence would change the assessment.

Group actions by urgency and dependency. Some work can occur before integration, some must precede a particular migration, and some is an accepted ongoing risk. Keep the executive summary readable while linking to the evidence register and technical detail. The report should let a decision maker understand both the concern and its limits.

The final takeaway is disciplined uncertainty. A short assessment can make an investment decision better informed when its observations are traceable and its recommendations are feasible. It becomes misleading when confidence exceeds access or when generic maturity labels replace evidence about the systems that matter to the transaction.

## Sources and further reading

- [AWS · Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html)
- [NIST · Secure Software Development Framework](https://csrc.nist.gov/pubs/sp/800/218/final)
- [US GAO · Cost Estimating and Assessment Guide](https://www.gao.gov/products/gao-20-195g)
