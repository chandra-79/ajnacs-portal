---
title: "Fraud Detection Engineering: Rules, Models, and the Adversary Who Reads Your Changelog"
description: "Evaluate fraud decisions with delayed labels, false-positive costs and explicit precision-recall calculations on a synthetic cohort."
date: 2027-09-15
tags: ["Fraud", "AI & MLOps", "Payments", "Security", "Distributed Systems"]
format: article
---

Most machine learning systems face a world that changes by accident. Fraud detection faces people who change it on purpose. They probe your limits, learn what gets through and adjust. Every control you deploy also changes the behavior you will measure next.

## Decide in layers

A fraud decision usually has to be made while the customer waits, at checkout, at login or during a transfer. That leads to a series of layers, fastest first:

- **Rules.** Block known bad patterns and limit how often something can happen. Rules are fast and easy to explain, and you can often add one in an emergency sooner than you could retrain a model. Sanctions screening is a separate control with its own legal purpose.
- **Model scores.** A model combines many signals into a risk score. Gradient-boosted trees are a common choice, and neural networks can help where the order of events matters.
- **A graded response.** Between approving and declining there are other options: ask for an extra verification step, delay the shipment or send the case to a reviewer. An uncertain score can then buy more information instead of forcing a guess.

Both kinds of mistake cost money. A missed fraud costs the loss itself, plus chargeback fees and possible penalties from the card networks. A false alarm turns away a real customer, who may not come back. Measure both with equal care, and set the threshold with finance. It is a business decision, not a default in a library.

## Fresh features matter most

Four kinds of signal do most of the work:

- **Speed:** how many transactions a card made in the last hour, or how many cards one device used today.
- **Connections:** how many accounts share a device, an address or a payment method. Fraud rings often show up this way, though families and offices share things too.
- **Behavior:** typing rhythm, navigation and device details. These raise privacy questions, so settle those first.
- **Outside signals:** responses from card issuers and data shared between companies.

How fresh a feature must be depends on how fast the attack is. If a counter lags by 30 seconds, a script testing stolen cards has 30 seconds to work unnoticed.

So treat the feature pipeline as critical. Alert when the stream stops or falls behind, because a stalled counter leaves the door open. Check too that training and live scoring compute each feature in the same way.

## Late labels and a moving opponent

Two problems make fraud harder to learn from than most data:

- **The truth arrives late, and only for some cases.** A chargeback can come weeks or months after the sale. If you blocked a transaction, you usually never learn whether it was fraud. Retraining only on what you allowed through can bias the model.
- **The opponent reacts.** Once a new model is live, attackers move toward whatever it misses. Review rules and models on a schedule that matches the changes you see, compare each new version with the current one, and watch for new patterns as well as overall accuracy. The average can look fine while a new scheme grows.

Human reviewers do three jobs at once: they decide the unclear cases, they produce labels for training, and they are often the first to notice something new. Give them good tools, with the whole case on one screen and a simple way to send what they learn back to the rules and the model.

Keep a record of every decision: the model version, the inputs and the rules that fired. Check whether some groups of customers face more friction than others, and get expert advice on the obligations that apply in your markets.

Look after the rules as well. Give each one an owner and an expiry date. An emergency rule from last year's attack may still be turning away good customers today.

Attackers improve through repetition, so your advantage is a short loop: notice a change, test a response, release it and check what it did to honest customers. The rest of this article works through how to measure that properly.

## Take one new attack through the loop

Suppose an analyst notices a run of small purchases, all from new accounts and all shipped to one address. A healthy process looks like this:

1. **Describe it** in one sentence that a rule could express.
2. **Replay it** over recent history. How many past fraud cases would the rule have caught, and how many good customers?
3. **Run it silently** on live traffic for a day if the losses allow it.
4. **Release it** with an owner and an expiry date.
5. **Watch both numbers:** fraud stopped and customers challenged.
6. **Feed it back.** Turn the pattern into a feature for the model, then retire the rule.

Time the whole sequence. If step 4 takes two weeks, that delay is worth fixing before you tune the model.

## Define the decision and the cost of each outcome

A fraud score is an input to a policy, not the policy itself. Specify whether the decision concerns account creation, payment authorization, fulfillment or a later investigation. Each point has different available information, latency tolerance and reversible actions. A review flag may not stop payment processing in a particular provider's product, so confirm the action's exact semantics before relying on it as a hold.

Separate fraud screening from other controls such as sanctions screening, credit eligibility and authentication. They can share infrastructure but have different objectives and obligations. Broad legal claims should not be inferred from a fraud-model architecture. Document the applicable requirements with the responsible specialists and keep the technical decision log precise about which control acted.

### A hypothetical confusion matrix

Consider 10,000 labeled transactions in a constructed evaluation set, with 100 fraudulent and 9,900 legitimate. A policy flags 80 fraudulent transactions and 198 legitimate ones. It misses twenty frauds and correctly leaves 9,702 legitimate transactions unflagged. Precision is 80/(80+198), approximately 28.8 percent; recall is 80/100=80 percent; the false-positive rate is 198/9,900=2 percent.

The chart shows the three decision-relevant error/detection counts: eighty caught frauds, twenty missed frauds and 198 legitimate transactions flagged. A two-percent false-positive rate can still create more false alerts than true alerts when fraud is rare. Accuracy alone would obscure that operational workload. These are synthetic labels, not a claimed customer result or a production threshold recommendation.

Add costs only with explicit assumptions. If each missed fraud has an assumed loss of 50 currency units, the modeled direct loss is twenty ×50=1,000. If each false flag causes an assumed three-unit review cost, review cost is 198 ×3=594. That simplified calculation omits recovery, customer friction, lost margin and different transaction values. It helps structure a decision but should not be presented as a complete business case.

## Evaluate after labels have had time to mature

A transaction not yet disputed is not necessarily known legitimate. Define label maturity and compare cohorts observed for equivalent durations. Otherwise a recent model can appear better merely because its disputes have not arrived. Preserve event time, decision time, outcome time and the date the label became available.

Blocked transactions also create selective observation: the outcome that would have occurred after approval is usually unknown. Manual review can add evidence but is not infallible ground truth. Record reviewer confidence and disagreement where useful. Do not casually approve risky traffic to obtain labels. Any exploration policy needs a bounded business justification and appropriate governance; historical replay, shadow scoring and reviewed cases can provide safer initial evidence.

Use temporal evaluation splits and ensure features were available at decision time. A chargeback indicator or later account status leaking into the training features can produce excellent offline metrics and useless production behavior. Reconstruct point-in-time features for the evaluation and test missing-feature cases. Feature freshness should be measured against the required decision budget rather than assumed from the stream's existence.

## Rules and models need one traceable decision record

Record the policy version, model version, rule outcomes, relevant feature timestamps and resulting action. Keep enough information to reproduce the decision without unnecessarily retaining sensitive raw data. A score changing between two runs is difficult to investigate if the feature values or model artifact cannot be identified.

Rule ordering matters. An allow rule may override later block or review logic in a specific system. Test combined rules, not only each rule in isolation. Every emergency rule should have an owner, reason, evaluation evidence and review date. A narrow response to an attack can become a permanent source of false positives if nobody checks it after conditions change.

A model's risk score is not automatically a calibrated probability. Assess calibration on a relevant mature cohort and by important operational segments. If a score is used to estimate expected loss, the relationship between score and observed outcomes needs evidence. Monitor both discrimination and calibration as the population changes.

## Treat feature failure as a designed mode

A feature service can time out, return stale values or omit a field. Define the permitted fallback for each decision type: use a reduced-feature model, request additional verification, defer fulfillment or reject according to an approved policy. A universal fail-open or fail-closed rule can create unacceptable fraud exposure or customer disruption. Test the selected behavior under dependency failure.

Measure feature age, missingness, scoring latency and end-to-end action latency separately. A fast model does not help when a synchronous feature lookup consumes the request budget. Cache only with a clear staleness tolerance and identity boundary. A value associated with the wrong account or device can be worse than a missing value because it looks valid.

### A shadow evaluation exercise

Run a candidate policy over a fixed, labeled historical cohort without taking actions. Retain the exact dataset version and feature construction. Compare confusion matrices, value-weighted losses, review volume and latency with the existing policy. Break results down by channel and transaction-value range where sample sizes support interpretation. Report uncertainty rather than celebrating a tiny difference from a small sample.

Next run in shadow mode on live traffic, recording proposed actions while the existing policy remains authoritative. Wait for the required label maturity before making outcome claims. Check whether review capacity can absorb the candidate's volume. A policy that catches more fraud but creates an unmanageable queue may delay decisions until its benefits disappear.

## Operational acceptance and ongoing review

Before changing actions, define rollback triggers for latency, approval disruption, review backlog and measured loss. Preserve a rapid mechanism to disable a faulty rule or model version. Reconcile whether the intended action occurred: a review request lost between services is an execution failure, even if the model scored correctly.

Review aggregate and segment outcomes with domain owners. Avoid inferring sensitive traits or using demographic proxies without a justified, lawful and carefully reviewed purpose. Keep customer friction visible alongside loss prevention. Fraud engineering succeeds when decisions are timely, explainable within the system's scope and evaluated against both errors, not when a single detection metric is maximized.

### Figure methodology

Synthetic 10,000 transactions contain 100 fraud and 9,900 legitimate. TP = 80, FN = 20, FP = 198, TN = 9,702. Precision = 80/278 ≈ 28.8%; recall = 80%; false-positive rate = 198/9,900 = 2%. Labels are assumed complete; no real performance claim.

| Worked observation | transactions |
| --- | ---: |
| Fraud flagged | 80 |
| Fraud missed | 20 |
| Legitimate flagged | 198 |

## Primary references and further study

- [Google classification metrics and denominators](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)
- [Stripe Radar rule ordering and actions](https://stripe.com/guides/radar-rules-101)
- [Stripe fraud-policy evaluation guidance](https://stripe.com/en-br/guides/improve-fraud-management-with-radar-and-stripe-data)
