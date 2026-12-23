---
title: "LLMOps in Production: Operating Generative AI at Enterprise Scale"
description: "Operate LLM applications with versioned prompts, bounded costs, privacy-aware telemetry, task evaluations and tested responses to failure."
date: 2027-08-27
tags: ["Enterprise AI", "AI & MLOps", "Observability", "Cloud Architecture"]
format: article
---

A feature built on a large language model (LLM) can reach staging before anyone has decided how to measure its quality, version its prompts, cap its cost or recover when it fails. The gaps show up later as failures nobody can reproduce and changes nobody can judge.

The practices below give each of those jobs an owner and a method.

## The observability gap

Latency, error rate and throughput still matter, but they are not enough. A system can answer quickly, return no errors and still give wrong or harmful answers.

Track four more things:

**Requests and responses.** Record the model version, token counts, latency and a unique ID for every request. Sample the content itself under controlled access. Get a privacy review first, because your data classification may not allow raw user input to be logged.

**Output quality.** Score a sample of answers against a written rubric. The scorer can be a set of rules (length, format, banned content), a classifier or another model acting as judge. Sample more where volume or risk is higher.

**Token use.** Break it down by user, feature and session. A feature that looks cheap in testing can become expensive in production when prompts are long or people stay in the conversation longer than you expected.

**Model version.** When you or your provider change the model, you need to know which version produced which answer. Without that, you cannot trace a regression.

## Prompt engineering is engineering

A common mistake is to write a prompt once and treat it as finished.

A prompt controls behavior, so handle it like code:

- keep it in version control
- test it against representative inputs
- review it before release
- record which model version it was tested with
- watch its results over time

A change that looks minor can shift the output noticeably. Adding one sentence to the system prompt is a release, not a configuration tweak.

Build a small evaluation set: representative inputs, each with the qualities a good answer must have. Run it on every prompt change and compare the new version with the old one. Outputs vary between runs, so repeat the cases that matter and look for a consistent difference.

## Context window management

Many current models accept hundreds of thousands of tokens, and some accept a million. That makes it tempting to send everything and let the model sort it out. The costs are:

- **Money.** You pay for the tokens you send, even with a discount for cached ones.
- **Quality.** Some models use information less reliably when it is buried in a very long input.
- **Speed.** Longer inputs generally take longer to process, depending on caching and the provider.

Three habits keep the input under control:

**Retrieve only what the question needs.** Retrieval sets a ceiling on quality: if the right passage is missing, even a strong model has nothing to work with.

**Use a fixed template.** Decide what goes in, in what format and in what order. A predictable layout is easier to debug and cheaper to cache.

**Summarize long conversations.** By turn 20, the full text of turn 1 rarely matters. Keep the facts and decisions, and drop the rest.

## Fallback and degradation design

LLM services return errors, time out under load and sometimes produce nonsense. Decide what happens in each case:

- **Timeout:** show a clear error or a cached answer instead of leaving the user waiting.
- **Failed quality check:** send the case to a person, or return a cautious fallback answer.
- **Rate limit:** retry with increasing, randomized delays, and tell the user that the service is busy.
- **Model unavailable:** switch to an alternative model that you have already tested for this task.

It is the same question you would ask about any outside dependency: what should the user see when it is down? The answer is much easier to work out before the first incident than during it.

## The cost model

Three things tend to surprise teams:

**Instructions cost money on every call.** System prompts, examples and retrieved text are all billed as input. A 2,000-token system prompt sent a million times is two billion input tokens before any user has typed a word. Prompt caching can cut that cost if your provider offers it.

**Input, output and cached tokens have different prices.** Use your provider's current price list, because there is no universal ratio between them. Features that write long text, such as reports, usually cost more per request than those that return a label.

**Cost and speed often move together.** Shorter inputs and outputs are usually both cheaper and faster, so trimming one tends to help the other.

Before launch, multiply the cost per request by the expected number of requests. Engineering and product leads should both have seen that number and agreed to it. Set an alert at a fraction of the budget, so that a runaway feature is noticed in hours instead of on the monthly bill.

## Define a deployable configuration

An LLM application release includes more than a model name. Record the prompt template, tool definitions, retrieval configuration, source snapshot or index version, output schema, validation rules and fallback policy. If one of those changes, the behavior may change even when the provider's model identifier remains constant. Treat the compatible set as the unit of release and rollback.

A useful manifest also identifies which values are fixed and which can change at runtime. Current source documents may update independently of application code, while authorization policy should remain authoritative outside the model. Record enough provenance to reconstruct an answer without assuming that every retrieved document will still have the same content next week.

## Worked example: cost per accepted task

Imagine a synthetic batch of 500 requests. Configuration A costs $30 in model and supporting-service charges and yields 400 accepted outcomes. Configuration B costs $24 and yields 300 accepted outcomes. The chart shows the cost per accepted outcome: $30/400 = $0.075 for A and $24/300 = $0.080 for B.

B is 20% cheaper in total spend for the same 500 attempted requests, but its cost per accepted outcome is about 6.7% higher. Its acceptance rate is 60% rather than 80%. The cheaper request path therefore does not automatically produce a cheaper useful service. These invented values exclude human review and engineering costs; include them when they materially affect the decision.

The acceptance rubric must be fixed before comparing configurations. If B uses a weaker rubric or drops difficult requests before counting them, the denominator is not comparable. Keep attempted, completed, accepted and escalated counts. A request that times out or requires manual completion still consumes resources even if it never produces a polished final answer.

## Failure handling is part of the product contract

Different failures require different responses. A temporary provider error may permit a bounded retry. A structurally invalid response may permit one repair attempt. Missing evidence should lead to uncertainty or a narrower question. An authorization denial should not trigger a fallback that uses a more privileged identity. A single catch-all retry loop obscures these distinctions.

Set a total elapsed-time and attempt budget across the whole workflow. Three tools that each retry three times can create much more work than a reader expects from one request. Propagate cancellation when the user abandons the task, and record whether a downstream effect may already have committed. Retrying a generation is different from retrying an external mutation.

Fallback providers need prior evaluation and approved data boundaries. Failover can change output format, refusal behavior, token limits and logging terms. A provider that is suitable for public-text drafting may not be approved for internal records. Test the exact fallback route rather than assuming API compatibility implies equivalent behavior or governance.

## A practical release rehearsal

Build a small fixture containing twenty synthetic tasks: ten ordinary, five missing evidence and five requiring a tool or structured response. Save expected dispositions and critical constraints. Run the release candidate and the previous configuration against the same set, then inspect paired differences. The fixture is a regression exercise, not a substitute for a representative production evaluation.

Inject four failures: provider timeout, malformed response, retrieval outage and tool authorization denial. Confirm that each follows its documented path. Then roll back the release and verify that prompt, schema and retrieval settings return to a compatible configuration. A pointer to old model weights is insufficient if the rest of the application now expects a different contract.

The worksheet should contain request identifier, configuration manifest, evidence version, attempt count, final disposition, cost and committed effects. Have the on-call engineer use it to explain a failed task without assistance from the feature author. That rehearsal tests operational readiness more directly than a dashboard screenshot.

## Quality telemetry without indiscriminate capture

Record low-cardinality metrics for routine monitoring and controlled traces for investigation. Full prompts and completions can contain sensitive data; capture them only under an explicit purpose, access and retention policy. Hashes and source identifiers may help reconstruct a case, but they do not by themselves preserve the content needed for every investigation. Document the tradeoff.

Separate random quality samples from user complaints and incident-triggered traces. Complaint samples are excellent for finding severe defects but cannot estimate ordinary error prevalence without additional assumptions. Automated judges should be calibrated and versioned; changing the judge can alter the dashboard even when application behavior is unchanged.

Watch quality by task type and outcome, not only token volume. A higher abstention rate might reflect safer handling of missing evidence or a broken retrieval index. The operational interpretation depends on the paired evidence. Alerts should lead to a specific investigation path and an owner empowered to narrow or disable the feature.

## Keep the lifecycle manageable

Use a change log that describes user-visible behavior and the evidence behind the release decision. Avoid treating every prompt edit as equally risky, but require appropriate regression checks when it affects claims, tool use or output contracts. Lightweight review is still review when it asks the right question.

Retire stale configurations and revoke unused credentials. Preserve the artifacts needed for legitimate historical investigation while respecting retention requirements. The result is an LLM service that can be operated like other consequential software: its dependencies are known, changes are testable, failures are recoverable and its cost is connected to accepted work.

*Building LLM-integrated features for enterprise production? [Discuss the operating requirements.](/contact/)*

## Sources and further study

- [Breck et al. — The ML Test Score](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/)
- [OpenTelemetry — Generative AI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai)
- [OWASP — Prompt injection risks](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
