---
title: "Feature Engineering for Production ML: What Makes the Difference Between a Model That Works and One That Ships"
description: "Why features break models in production: training and serving that disagree, stale values and information from the future, with a worked example and tests."
date: 2027-08-30
tags: ["AI & MLOps", "Data Engineering"]
format: article
---

Feature engineering turns raw data into the inputs a model uses to predict. In a course it is a preparation step: clean the data, build some features, train the model.

In production it never ends. Features have to be computed on time, mean the same thing everywhere and stay correct while the systems that feed them change.

The ways this goes wrong are well known, and preventing them costs less than investigating them.

## Training-serving skew

Training-serving skew means a feature is computed one way for training and another way for live predictions. The model then sees inputs it was never trained on, and its quality drops without any change to the model itself.

Take "average purchase value in the last 30 days". For training, a batch job computes it from the full history. For live predictions, a service computes it from a database query. If one treats missing values as zero and the other skips them, the same customer gets two different numbers.

Shared code, versioned outputs and tests that compare both paths reduce the risk. A feature store can help by keeping one definition, but you can do without one, and having one does not remove skew by itself.

## Point-in-time correctness

A related problem is leakage from the future: a training feature contains information that did not exist yet when the prediction would have been made.

Imagine a model that decides whether a transaction is fraudulent. One feature counts the fraud reports on the account "in the last 7 days". If you compute it from today's full history, reports filed after the transaction can slip into the count. The model looks excellent in testing and then disappoints in production, where those reports have not arrived yet.

The fix is a point-in-time join. For each training example at time T, use only the data that was available at T. This is harder than an ordinary join, because every source needs a reliable record of when each value became known.

## Feature freshness

A feature called "activity in the last hour" is misleading if it was computed six hours ago. When predictions must be fast, features are often computed ahead of time and cached, so the refresh interval has to match how quickly they change.

Answer three questions for each feature:

- How often does the underlying value change?
- How old can it be before predictions get noticeably worse?
- What does it cost to compute on demand, compared with ahead of time?

A customer's country can be refreshed daily. Their last five transactions may need to be computed on demand, or updated by a stream within seconds.

## The feature store

A feature store brings these jobs into one system. It usually offers:

**One definition.** Training and serving read the same feature definition instead of each keeping its own copy.

**An offline store for training.** It keeps historical values and supports point-in-time joins, usually on top of a data warehouse or lakehouse.

**An online store for predictions.** A batch or streaming job writes the latest values to a fast key-value store, and the prediction service reads them from there.

**Monitoring.** It watches the distribution of each feature. A sudden shift is often the first sign of a data problem upstream.

You can use an open-source framework, a managed service or a simpler versioned pipeline. Compare them on three points: how they handle time, how they serve live values and what they cost to run.

## Feature governance

Sharing features across models saves work and keeps them consistent. It also creates a dependency. If five models in three teams use one feature, a change to its logic affects all five.

Settle these points for every shared feature:

- **Documentation:** what it measures, how it is computed and its known limits
- **Owner:** who keeps it correct and up to date
- **Changes:** who is told before the logic changes
- **Retirement:** how it is removed without breaking the models that use it

Without those answers, a feature store is a shared dependency that can break five models at once without telling anyone.

## A feature is a contract with a clock

Define the entity, measurement, unit, time window, availability time and missing-value behavior. A field named `purchase_count_30d` is incomplete without saying whether the current transaction is included, which timezone defines the boundary and whether canceled purchases count. Those choices can change the model input while leaving the column name and type unchanged.

Event time and availability time answer different questions. An event may occur at 10:00 but arrive in the data platform at 10:15. A prediction made at 10:05 could not have used it, even though its event timestamp precedes the prediction. Historical reconstruction needs to respect what the serving path knew, including late arrivals and later corrections.

Document whether the feature is computed from a mutable source or an immutable event history. A backfill can repair analytics while unintentionally leaking future knowledge into a training set. Keep the original availability metadata and define the retrieval semantics. The fact that a feature store offers point-in-time joins does not guarantee that every configured source captures this distinction correctly.

## Worked example: future information inflates a feature

Consider a hypothetical account assessed at noon. Three purchases are relevant to a 24-hour feature window: $40 occurred at 09:00 and was available at 09:01; $60 occurred at 11:00 but arrived at 12:30; $100 occurred at 13:00. At noon, the serving system legitimately knows only the $40 purchase.

An event-time-only historical join can include the first two purchases and produce $100, even though the $60 event was not yet available. A naive end-of-day aggregation includes all three and produces $200. The chart compares the correct available-at-decision value of $40, the event-time-only value of $100 and the end-of-day value of $200.

These synthetic values show two distinct leaks: late-arriving information and future events. The event-time-only feature is $60 too high, or 150% above the correct $40 value. The end-of-day feature is $160 too high, or 400% above it. Those percentages describe this constructed feature error, not a prediction-accuracy effect. Whether the model's decision changes depends on its learned relationship and threshold.

To reproduce the example, store each purchase with entity identifier, amount, event timestamp and available timestamp. At the noon cutoff, require both timestamps to be no later than noon and require event time to fall within the defined lookback window. In a real system, availability must reflect the serving path rather than an arbitrary ingestion timestamp from a different pipeline.

## Missingness is information with consequences

Do not silently replace every missing value with zero. Zero purchases, unknown purchase history and a failed feature lookup represent different states. The model may need separate indicators or a fallback path. Use the same interpretation during training and serving, and evaluate what happens when missingness increases during an upstream outage.

Defaults should be versioned. Changing a missing age from a median value to zero can change predictions across a large population without altering model weights. A feature owner should identify downstream consumers and coordinate the migration. An apparently harmless data cleanup can be a behavioral deployment.

Monitor valid range, null rate, freshness and entity coverage. A stable average can hide a lookup failure concentrated in new accounts. Compare missingness by relevant segment and source. Avoid treating a drift alert as proof that the model needs retraining before checking the data contract itself.

## A practical feature-parity lab

Create a small synthetic event table containing ordinary purchases, a cancellation, a duplicate event and a late arrival. Implement the feature once as a batch transformation and once through the intended serving path. For selected decision timestamps, compare the exact values and status flags. Use hand-calculated expected values for the small fixture so both implementations cannot agree on the same unnoticed mistake.

Add tests for window boundaries, timezone conversion, duplicate suppression and missing entities. Include a corrected event whose new value becomes available after the decision. Decide whether the historical reconstruction should show the value known then or the corrected value for retrospective analysis; both can be useful, but they are different datasets and need different names.

The worksheet should record feature version, entity, decision time, source event identifiers, computed value, freshness and expected value. When a discrepancy appears, classify it as definition mismatch, timing mismatch, source incompleteness or implementation error. That classification directs the fix more effectively than a general complaint about training-serving skew.

## Release features with their consumers

A model expects a particular feature schema and semantics. Deploying a new feature definition while an old model remains active can invalidate the tested configuration. Use versioned features or a coordinated release, and test rollback with both old and new consumers. Keep incompatible values out of the same unversioned field.

For a streaming feature, rehearse replay and recovery. Restarting a consumer can duplicate counts unless state and offsets are managed correctly. A late event may require an update to a previous window rather than the current one. The right behavior depends on the feature's contract, so write it down before selecting an implementation.

Finally, measure feature value as well as infrastructure cost. A rarely used expensive feature may add little predictive benefit, while a simple freshness fix may improve many models. Ablation studies and consumer inventories help prioritize work. The aim is a dependable set of inputs whose meaning can be reconstructed, not an ever-growing catalog of transformations nobody can safely change.

*Building out a feature engineering and feature store infrastructure? The right approach depends heavily on model latency requirements and team structure. [Happy to think through the design.](/contact/)*

## Sources and further study

- [Feast — Point-in-time joins and availability timestamps](https://docs.feast.dev/getting-started/concepts/point-in-time-joins)
- [scikit-learn — Common pitfalls and data leakage](https://scikit-learn.org/stable/common_pitfalls.html)
- [Breck et al. — The ML Test Score](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/)
