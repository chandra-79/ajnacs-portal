---
title: "Implementing SLOs and Error Budgets: From Dashboard to Decision"
description: "Most SLO initiatives produce dashboards nobody consults and budgets nobody spends. How to pick SLIs that reflect users, set targets you can defend, wire burn-rate alerts that beat threshold paging, and make the error budget an actual decision instrument."
date: 2027-08-16
tags: ["Reliability", "Observability", "Platform Engineering", "Engineering Leadership"]
format: article
---

Many organizations have something called a service level objective (SLO). Often it is a dashboard from an old reliability project, showing 99.9% next to a graph nobody consults. Meanwhile the on-call rotation still pages on CPU, and arguments about releases versus reliability go to whoever is loudest.

The idea is simple. SLOs pay off only at the last step, when the error budget changes a real decision, and many implementations stop before that. This article covers the whole path.

## The terms

- **SLI (indicator):** a measurement of service health as users experience it, given as good events divided by all events. For example, successful requests divided by all requests.
- **SLO (objective):** a target for that ratio over a window, such as 99.9% over 28 days.
- **Error budget:** the remainder, here 0.1%. It is the amount of failure you have agreed to accept.

The budget turns reliability into something you can measure, spend on risky changes, and protect when it runs low.

## Step one: measure users, not servers

The usual mistake is to measure what is easy, such as host CPU, pod restarts or queue depth. Users do not experience your CPU. For each critical user journey, rather than each microservice, define good and bad from the user's side:

- **Availability:** successful eligible outcomes divided by eligible attempts, measured where users would notice a failure. State how you treat client errors and timeouts.
- **Latency:** requests faster than, say, 400 ms divided by all requests. A ratio works with the budget arithmetic; a p95 figure does not.
- **Freshness**, for data pipelines: reads that saw data younger than N minutes divided by all reads. Add **completeness** if missing records matter.
- **Quality:** where correctness matters, measure it, even with an approximation.

Start with a few indicators per journey. Ten per service is a metrics catalog. The most valuable part of the exercise is the conversation about which failures users really feel.

## Step two: set a target you can defend

Targets are often picked because they sound professional. 99.99% allows about four minutes of unavailability a month, which a single region and a 30-minute human response cannot meet. Set the target from two things:

- **What you measure today.** Run the indicator for a month first. If reality is 99.5%, compare that with what users need, and fund the gap before promising more.
- **What users need.** Checkout, search and an internal batch tool have different stakes.

More reliability costs money in redundancy, automation and faster detection, and the cost rises unevenly. Decide to buy it knowingly.

A **28-day rolling window** is one possible operating choice; calendar windows can also fit reporting or contractual needs. Define how the window affects decisions. In a simplified model requiring six independent successful calls, each with a 99.9% success probability, their product is about 99.4015%. That calculation is not a general prediction for a service graph: correlated failures, retries, optional dependencies and different populations change the relationship. Measure the user journey directly and use composition models only with stated assumptions.

## Step three: alert on burn rate

A simple threshold such as "page if the error rate is above 1%" fails in both directions. It wakes someone for a 90-second blip that used 0.1% of the budget. It also stays silent while a 0.9% error rate uses up the whole budget over a few days.

**Burn-rate alerting** watches how fast the budget is being used. At a burn rate of 1 you use exactly your budget over the window. At 14.4 a full 28-day budget lasts about 1.94 days, if the rate stays steady.

The usual design uses **several windows and burn rates**:

- **Page** on a fast burn over a short period, such as 14.4 over one hour.
- **Open a ticket** for a slow burn over a long period, such as 1 to 2 over three days.
- **Require a long and a short window to agree** before firing. This can reduce alerts for problems that have already passed, if the windows are chosen and tested carefully.

Check that the change gives you **fewer irrelevant pages and clearer actions**. People who are paged for things that do not matter stop trusting the pager, and then miss the page that does.

## Step four: let the budget decide

The budget should feed three standing decisions.

**Releases.** With a healthy budget, ship freely and use some of it for risky migrations or failure exercises. When it is burning, look harder at each release. When it is gone, pause feature releases in favor of reliability work. *Product and engineering leaders must agree this policy before the first breach*, because nobody negotiates well in the middle of one.

**Priorities.** Whatever repeatedly drains the budget goes to the top of the reliability backlog. The SLO shows which technical debt hurts users, which arguments about technical debt usually lack.

**Review.** Once a month, look at how the budget was used, the near misses, and whether the target still matches what users expect. A target that is always met, or never met, needs another look.

Start with **one critical journey, two indicators, a target you can defend, burn-rate paging and a signed budget policy**. Run it for a quarter, then expand. A company-wide mandate that creates four hundred objectives at once usually produces dashboards and no decisions.

Reliability then stops being an open-ended promise never to break anything. It becomes an agreed amount at a known cost, with a way to see how much is left.

A one-page budget policy is enough to begin with. Agree on these points in writing:

- **Who decides.** Name the product lead and the engineering lead who can pause releases, and a deputy for each.
- **What happens at each level.** For example: above 50% remaining, release normally. Between 50% and 10%, every risky change needs a rollback plan and a second reviewer. Below 10%, only fixes, security updates and reliability work go out.
- **What counts as an exception,** and who may approve one.
- **How the budget recovers.** In a rolling window it returns as old failures drop out, so say whether releases resume at once or after the cause is fixed.
- **When the policy itself is reviewed.**

The percentages are examples to argue about. What matters is that both leads agreed on them before they needed them.

## Write the denominator as carefully as the target

Consider a fictional checkout service. A qualifying event is a checkout attempt accepted at the public service boundary, excluding explicitly identified load-test traffic. A good event completes successfully within the agreed latency threshold and returns a usable result. The definition says how duplicate retries, client cancellations, malformed requests, and dependency failures are counted. Without these decisions, two teams can report different availability from the same traffic and both believe their queries are correct.

Do not exclude failures merely because they occurred outside the application process. A gateway timeout can be a user-visible failure even when the application never increments its request counter. Conversely, a deliberately rejected invalid request should not necessarily consume the same budget as a valid checkout that fails. Agree on eligibility and publish examples. Track excluded traffic separately so an instrument or policy change cannot silently make the service look healthier.

A request-based objective weights busy periods more heavily than quiet periods. A time-based availability objective weights equal time intervals equally. Neither is automatically wrong, but they answer different questions. State the measurement location, event population, window, threshold, and missing-data behavior in the SLI definition. A dashboard title containing only 99.9% cannot communicate these choices.

## A complete budget calculation

The chart uses a synthetic completed 28-day window with 2,000,000 eligible events and a 99.9% target. The allowed bad-event count is 2,000,000 × 0.001 = 2,000. Suppose 1,200 events were bad. Observed success is 99.94%; 60% of the error budget was consumed and 800 bad events remain relative to that fixed population. The chart compares 2,000 allowed, 1,200 consumed, and 800 remaining. These values are exercise inputs, not customer results.

In a live rolling window, both the event count and the historical failures change as events enter and leave. The remaining count is therefore not a fixed entitlement to cause 800 more failures tomorrow. A traffic surge changes the denominator, and an old incident aging out changes the consumed portion. Show the observation window and event volume alongside the percentage so readers understand the movement.

For a 99.9% objective, the allowed bad-event fraction is 0.001. A measured bad-event fraction of 0.0144 corresponds to a burn rate of 14.4. With steady traffic and a constant fraction, a full 28-day budget would be exhausted in 28 / 14.4 = about 1.94 days. This projection assumes comparable event volume over time; a request-based budget under strongly varying traffic needs event-volume context.

The commonly cited 14.4 threshold corresponds to consuming 2% of a 30-day budget in one hour under the usual steady-rate approximation. For a 28-day window, the analogous calculation is 0.02 × 28 × 24 / 1 = 13.44. Choose the consumption fraction and detection window first, then calculate the threshold. Copying a table without its window assumptions produces a policy that differs from its label.

## A worksheet for alert behavior

Create a small fixture with timestamped eligible and bad-event counts. Include steady healthy traffic, a short intense failure, a long mild failure, no traffic, and missing telemetry. Calculate the long-window and short-window burn rates independently, then apply the chosen conjunction. The short window helps confirm that the problem is still active; the long window establishes meaningful accumulated impact. It does not guarantee the absence of flapping.

Specify what zero eligible events means. Returning zero errors by dividing an empty population is not evidence of health. A low-traffic service may need synthetic checks, longer windows, or a separate alert for its critical operation. Missing monitoring data also needs its own state: treating it as success can hide the failure of the measurement system exactly when the service is unreachable.

Replay an incident fixture and record when each alert fires and resolves. Ask whether the responder still has time to change the outcome and whether the alert routes to someone with a safe action. A mathematically correct alert can be operationally useless if its runbook only says to watch a dashboard. Include a drill in which the dependency is unavailable and the application itself remains healthy, because ownership of mitigation may cross team boundaries.

## Make reliability policy specific enough to use

Write the policy before a breach. Identify the accountable service owner, product decision-maker, measurement source, and review cadence. Define which changes continue during an exhausted budget: an urgent security repair, a reliability fix, and a routine feature release need not have the same treatment. A blanket freeze that prevents repairing the service can be counterproductive. Record exceptions and their rationale rather than negotiating them invisibly.

Budget health is one input to risk decisions. A large remaining budget does not authorize unsafe experiments, data loss, or disregard for individual users. A service can meet a global ratio while one tenant or region experiences unacceptable harm. Inspect meaningful segments and separate data-integrity or security obligations that cannot be expressed as an expendable count of failed requests.

Use recurring budget consumption to prioritize investigation, then consider effort, risk, and available remedies. The largest incident by total errors may have a different prevention cost from a small recurring defect. A useful review compares the proposed change with the failure mechanism it addresses and the evidence that would show improvement. Avoid turning one noisy metric into the entire engineering strategy.

## Validate composition instead of multiplying blindly

Multiplying six independent 99.9% success probabilities yields approximately 99.4015% for an operation that requires all six to succeed. That is a simplified model, not a direct prediction for an arbitrary microservice graph. Failures can be correlated, retries can recover some attempts while increasing load, dependencies can be optional, and the measured populations may differ. Shared infrastructure often makes independence particularly implausible.

Draw one real user journey and identify synchronous requirements, fallbacks, caches, and asynchronous work. Use traces and failure exercises to determine which dependency failures become bad user events. Then set internal objectives and timeouts consistent with the journey. This is more informative than assigning every service the same number and assuming the end-to-end result follows automatically.

The first operating review should show the SLI contract, a reproducible query or worksheet, telemetry coverage, tested alert behavior, and one decision changed by the evidence. Publish the limitations as part of the methodology. That gives readers a way to challenge the numbers constructively and gives the team a reason to keep the objective alive after the dashboard launch.

## Primary references

- [Google SRE Workbook: implementing SLOs](https://sre.google/workbook/implementing-slos/)
- [Google SRE Workbook: alerting on SLOs](https://sre.google/workbook/alerting-on-slos/)
