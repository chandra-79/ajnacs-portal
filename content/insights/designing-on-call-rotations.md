---
title: "Designing Sustainable On-Call: Coverage, Load, and Feedback"
description: "Design on-call so people can live with it: limits on pages, rotation structure, fair compensation, cross-time-zone coverage and reviews that fix causes."
date: 2027-10-20
tags: ["Reliability", "Engineering Leadership", "On-Call", "Platform Engineering"]
format: article
---

Many companies describe themselves as sustainable places to work, and then run on-call rotations in which the same two people take every alert and nobody remembers why half the alerts exist.

It happens when on-call is treated as a hardship to share out. It is better understood as a **system you design**. Its load, structure, pay and feedback are choices, and someone should be responsible for them.

Here are the choices, with a sensible starting point for each.

## Set a limit on pages

Start with a number that few teams write down: **how many pages per shift are acceptable?** Agree on it together, for example a small number of pages per shift and very few at night. When a shift goes over the limit, something has to follow: a review of the alerts, reliability work or more people.

Two rules support the limit:

- **Every page needs an action.** If the response is "keep an eye on it" or "pass it to another team", it should be a ticket, not a page.
- **Record the load.** Count pages, interrupted nights and weekend work for each shift. If you do not measure it, the most conscientious person quietly absorbs it.

In many organizations, the quickest improvement is to delete or downgrade alerts. Start with the ones that nobody acts on.

## Decide the structure

**How many people?** Work it out from the hours you must cover, the backup role, holidays and recovery time. No single number is right for every team. If your team is too small, share a rotation with a neighboring team, or ask whether the service really needs to wake anyone.

**Who is the backup?** Have a primary and a secondary. If the primary does not respond within, say, five or ten minutes, the secondary is paged. The secondary role is also a good way to train newcomers. After that, escalate to a named person, not to "whoever is around".

**Who should be paged?** When the people who build a service also answer its alerts, they have both the knowledge and the reason to fix the cause. A separate operations team can make sense for shared infrastructure that needs specialists. What works badly is a split in which developers ship, someone else is woken up, and the people who could fix the problem never hear about it.

**Can other time zones help?** If you have full teams about eight hours apart, passing the duty between them can remove most night work. It takes shared documentation, equal access and careful handovers. One lone engineer in another time zone is not a team. That only moves the burden to one person.

## Look after the people

These details decide whether people accept the rotation or try to escape it.

**Pay for it.** Being on call limits a person's life even when nothing happens. They cannot travel freely, and they sleep near a phone. Payment per shift, time off after a bad night or extra recovery days all recognize that. If you offer nothing, you may pay in resignations instead.

**Make shifts easy to live with.** Let people swap without asking a manager. Do not schedule someone for the week they return from vacation. After a hard night, the next morning off should be automatic, not a favor.

**Give them what they need.** A page should link to instructions, a dashboard and the latest changes. Access should work from a laptop at home without a struggle. One command should be enough to declare an incident and call for help.

## Turn pages into improvements

A rotation that only responds will respond to the same problems forever. Two habits prevent that:

- **A short handover after every shift.** Ten minutes: what fired, what was noise and what is still unresolved.
- **A regular review with real authority.** It looks at trends and noisy alerts, and it can put reliability work ahead of features.

Offer the person who took the 3 a.m. page the first chance to fix its cause, during working hours.

Watch for early signs of trouble:

- alerts that are acknowledged and then ignored
- pages that keep landing on the same few people
- experienced people trading away their shifts
- instructions that nobody has updated for months

Each has a simple remedy, and all of them cost less than losing a senior engineer.

No one will ever enjoy a page at 3 a.m. But it can be rare, useful, fairly shared, properly paid and followed by a fix. That is the goal of the whole design.

## A one-page agreement to start from

Write the arrangement down before anyone's first shift. One page is enough if it answers these questions:

- **Hours.** When is the service covered? Is that every night, or only working hours?
- **Response.** How quickly should someone acknowledge a page, and how quickly should they be at a keyboard?
- **Limit.** How many pages per shift are acceptable, and what happens after that?
- **Backup.** Who is second, and who comes after them?
- **Authority.** What may the responder do alone, such as roll back a release, turn off a feature or switch regions?
- **Pay and rest.** What is a shift worth, and how does recovery time work after a bad night?
- **Swaps.** How do people trade shifts, and where is the current calendar?
- **Review.** When does the team look at the numbers, and who can act on them?

Ask everyone in the rotation to read it and object before it takes effect. The objections are useful. If three people say that they could not respond within ten minutes on their commute, the rule is wrong, not the people.

Then test the page itself. Send an alert at an agreed time and check that it arrives, makes a noise on a silenced phone and escalates when nobody answers. Repeat the test after every change of phone, app or phone number. Many missed pages are simply notifications that never arrived.

Look at the agreement again after three months. By then you will know which parts were guesses. Change those, keep what works, and note the date and the reason, so that newcomers understand why the rules look the way they do.

## Calculate coverage before announcing a rotation

A rotation schedule is a coverage model with people in it. Define service hours, primary and backup responsibilities, maximum response expectations, and who has authority during a severe incident. Then account for leave, training, illness, holidays, and the work required after an interrupted shift. A roster that works only when nobody is absent is not fully staffed, however balanced its calendar appears.

For a fictional 24-week planning horizon with one primary shift per week, eight equally available qualified responders would each cover three primary weeks. Six would cover four; four would cover six. The chart shows these arithmetic results. They are not medically validated staffing thresholds or evidence that eight people automatically makes a rotation sustainable. Secondary coverage is additional: if it requires similar restrictions, count it separately rather than pretending it is free capacity.

Suppose the eight-person team has two people unavailable for six of those weeks. An equal annual average can hide a concentrated run of duties for the remaining six. Build the actual calendar and inspect the maximum consecutive coverage, nights, and recovery time for each person. Distinguish willing swaps from swaps made because the scheduled person cannot safely respond. Coverage fairness is a conversation supported by a schedule, not a score generated from shift count alone.

## Define the response that a page buys

A page should state what is happening, why immediate action matters, and the first safe step. An acknowledgment is confirmation that someone is taking responsibility, not proof that the service is repaired. Escalation timers should fit the service's response requirement and realistic access time. A responder must be able to escalate uncertainty before becoming trapped in a private investigation.

Separate incident coordination from technical investigation once the situation needs both. The investigator should not simultaneously diagnose a failing database, update stakeholders, and recruit help. Define who can declare an incident, restrict changes, request specialist support, and decide that a service should remain degraded while data integrity is checked. These roles can be combined for a small incident and separated as complexity grows.

The runbook's first action should be safe under incomplete information. Restarting an overloaded worker may help one failure and worsen another if it discards a useful queue or initiates a replay storm. Describe the observation that justifies the action, its expected effect, and when to stop. Include a path for an alert that does not match its runbook. A responder who follows the written procedure and still cannot resolve the issue has found a system gap, not failed a character test.

## Measure interruptions without turning people into telemetry

An alert count hides duration and timing. Ten duplicate notifications from one incident differ from ten independent investigations. Track incident grouping, actionable versus informational pages, approximate handling time, and whether the interruption occurred outside the responder's agreed working hours. Collect only the personal information needed to improve the rotation, and agree on access and retention with the team.

Do not infer sleep quality, health, commitment, or individual performance from acknowledgment speed. The purpose of these records is to identify an excessive operating burden and fix the service or staffing model. A delayed acknowledgment may reflect a delivery failure, unavailable access, ambiguous ownership, or a reasonable human circumstance. Test the notification path before attaching a personal explanation.

For a simple review worksheet, take a fictional week with 12 notifications grouped into four incidents. Two incidents needed immediate action, one should have been a daytime ticket, and one was a duplicate escalation caused by a faulty acknowledgment integration. The useful backlog contains a service repair, alert reclassification, and integration repair. A single objective to reduce notifications from 12 to six would not specify which change makes the service safer.

## A rehearsal before the first primary shift

Give a new responder a disposable service with realistic dashboards and a known, reversible fault. Ask them to receive a test page, locate the runbook, identify the affected user operation, and contact the secondary. The mentor observes where the tooling or documentation creates friction. This is a readiness exercise for the operating system, not a timed competition between people.

Include a broken assumption: an expired permission, a dashboard link that opens the wrong environment, or a mitigation that does not work. The desired behavior is to recognize the boundary and escalate safely. Record the missing access or explanation and repair it before independent coverage. A successful rehearsal includes asking for help when the evidence is incomplete.

Next practice a handover with an unresolved incident. The outgoing responder provides current impact, timeline, attempted actions, known hazards, open hypotheses, and the next decision. The incoming responder repeats their understanding and explicitly accepts responsibility. A calendar boundary alone does not transfer context. For cross-time-zone coverage, leave enough overlap for this exchange and a fallback when the next person is unexpectedly unavailable.

## Give the review authority to reduce the burden

After a shift, identify which work can prevent recurrence and which merely makes the next interruption easier. A better runbook matters, but it should not permanently normalize a repair that can be automated or a defect that can be removed. Put repeated operational work in the same planning process as feature work, with a named owner and a decision date.

Choose a load threshold with the people who will carry it and explain what happens when it is exceeded. The response might be temporary extra coverage, reduced nonessential changes, alert cleanup, or a specific engineering commitment. A threshold that only generates another warning does not protect anyone. Review the policy after unusual events rather than treating a number chosen during a quiet month as permanent truth.

Compensation, rest arrangements, and working-hour obligations depend on employment terms and jurisdiction. Have the responsible people confirm the applicable rules; this article offers an operating-design worksheet, not a legal standard. Whatever the arrangement, document it before assigning coverage and make the process for recovery time predictable. Asking an exhausted responder to negotiate individually is a weak operating procedure.

## Evaluate follow-the-sun by capability, not longitude

Three offices on a map do not automatically provide three equivalent response teams. Each needs sufficient service knowledge, permissions, language support where needed, and access to specialists. Handoffs add coordination work and can obscure ownership if several teams assume another is responsible. Test the same incident in each coverage period and compare missing context rather than ranking the people.

If a small service cannot support continuous skilled response, reconsider its availability promise, escalation arrangement, or architecture. A shared rotation can work when its scope and training are realistic; it can also overwhelm generalists with unrelated systems. Map the services, common failure modes, and specialist backup before merging rosters. The decision should be explicit enough that a responder knows what they are expected to diagnose and what they should escalate immediately.

A quarterly rotation review can end with three concrete outputs: an updated coverage calendar, a short list of recurring interruptions to remove, and evidence that access and escalation still work. Ask the team whether the written arrangement matches lived work, then correct mismatches. A well-designed schedule cannot guarantee that nobody leaves, but it can make responsibility visible and give people a credible route to improve how the service is operated.

## Primary references

- [Google SRE: Being On-Call](https://sre.google/sre-book/being-on-call/)
- [Google SRE Workbook: On-Call](https://sre.google/workbook/on-call/)
