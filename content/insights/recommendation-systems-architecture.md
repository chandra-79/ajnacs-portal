---
title: "Recommendation Systems in Production: The Architecture Behind 'You Might Also Like'"
description: "Design recommendation retrieval, ranking and policy stages around feature freshness, cold-start behavior, online evaluation and measurable failure modes."
date: 2027-09-27
tags: ["AI & MLOps", "Architecture", "Data Engineering", "Product Engineering"]
format: article
---

Recommendation systems decide which products, articles or videos you see, and in what order. They get less attention than chatbots, yet on many sites they influence a large share of what people read and buy.

The common design is well established. It is worth knowing even if you plan to buy a product, because the same questions come up either way: how fresh is the data, what happens with new users, and how does the system avoid fooling itself?

## Find candidates quickly, then rank them carefully

A large catalog can hold millions of items. Scoring every one with a good model on every page view would be too slow or too expensive, so the work is split into stages:

- **Retrieval** narrows millions of items to a few hundred in milliseconds. It combines several cheap sources: items similar to what you viewed, items that people like you chose, popular items, new items and brands you follow.
- **Ranking** scores those few hundred with a heavier model that looks at your history, the item, the current session, the time and the device.
- **Policy** makes the final adjustments. It avoids ten versions of the same thing, leaves room for new items and applies business rules such as stock and sponsored placement.

The stages fail in different ways. If retrieval misses the right item, no ranking model can bring it back. If ranking misjudges it, better retrieval will not help. Measure the two separately, or you will fix the wrong one.

## Features, freshness and new arrivals

Much of the work goes into features, the facts the model uses. They come at two speeds:

- **Slow features** are computed in batches, such as your favorite categories over 90 days.
- **Fast features** come from the current session, such as the last few things you clicked.

Both have to be computed the same way in training and in live use. If they differ even slightly, a model that looked better in testing can turn out no better in production. A *feature store* can help by sharing one definition, though it does not guarantee consistency.

Visitors notice stale data. The classic complaint is "I just bought a lawnmower, so stop showing me lawnmowers". Fixing it takes a fast path for recent events and a policy rule that reacts to them.

**New users and new items** never stop arriving, and neither has any history.

- For a new user, start with what you can see now: the page they are on, the topic they chose, what is popular. You can also simply ask what they like.
- For a new item, use its description and images to find similar items, and show it to some people on purpose to learn how it performs.

Set aside a small, fixed share of positions for this kind of exploration. Without it, yesterday's winners stay on top because they are the only items with enough data.

## The system learns from its own choices

A recommender trains on data that it created. People click what they are shown, so the system can mistake its own choices for their preferences. Three problems follow:

- **Position bias.** Items at the top get more clicks because they are at the top. Record the position, account for it in training and vary the order for a small share of traffic.
- **Popularity spirals.** Popular items are shown more, so they become more popular.
- **The wrong target.** Optimize for clicks and you find clickbait. Optimize for viewing time and you find ways to keep people watching. Balance engagement with longer-term signals, such as whether people return and whether they say they are satisfied.

Offline tests cannot settle these questions. You need controlled experiments with real visitors.

Be ready to answer "why was this recommended?" Record which source supplied the item, which model scored it and which rules changed its position. Some markets now require a degree of transparency about recommendations, so check the rules where you operate.

Start simple. A two-stage design with a standard model, well-made features and proper experiments is a strong baseline, and more complex models should have to beat it. You can buy the storage and retrieval infrastructure. Keep the definition of a *good* recommendation in your own hands.

## Define relevance before choosing the model

A knowledge portal should recommend articles that help a reader complete a learning task, not merely articles whose headlines attract clicks. A commerce site may need to recommend available, suitable products with acceptable return rates. The same retrieval-and-ranking architecture can optimize very different objectives. State which outcomes count as useful and which constraints must hold regardless of predicted engagement.

For an editorial portal, a candidate can be relevant but inappropriate because the reader has already completed it, lacks a prerequisite or cannot access it. Some exclusions belong before retrieval, especially authorization and availability. Others belong in final policy, such as avoiding four nearly identical articles in adjacent positions. Keep the reason for exclusion so poor coverage can be diagnosed rather than blamed vaguely on the model.

A simple content-based or popularity baseline is valuable. It reveals whether personalized ranking adds enough benefit to justify new data collection, serving complexity and evaluation cost. Small catalogs may be scored directly without a separate approximate retrieval tier. Architecture should follow the scale and latency requirement rather than copying the largest published system by default.

## Worked example: locate the missing relevant items

Suppose a synthetic evaluation has 100 reader sessions, each with one independently labeled relevant next article. Candidate retrieval includes that article in 82 sessions. Ranking places it in the first five positions in 65 sessions. The final eligibility and diversity pass retains it in 60 sessions. The chart shows 100 labeled opportunities, 82 retrieved, 65 ranked in the top five and 60 displayed.

Candidate recall is 82/100, or 82%. End-to-end top-five coverage is 60/100, or 60%. Conditional ranking success among retrieved cases is 65/82, approximately 79.3%. The policy stage removes five of those 65, about 7.7%. Some removals may be correct, such as when an article is no longer available; the label set then needs to reflect eligibility at the time of the decision.

These counts are hypothetical and do not estimate reader satisfaction. They demonstrate why a ranking improvement cannot recover an item that retrieval never supplied. Inspect the eighteen retrieval misses separately from the seventeen cases retrieved but not ranked in the top five. A more powerful ranker is the wrong first intervention if most failures arise from missing or stale candidates.

The label construction also matters. If the "relevant" item is simply the one historically clicked, it reflects what the old system exposed and where it placed it. Independent judgments, controlled exploration or carefully designed experiments can provide additional evidence. Treat historical engagement as a biased observation rather than a complete list of what each reader would have preferred.

## Freshness and feature consistency

Separate event time from processing time. A click that arrives late should not be treated as a new preference solely because it entered the pipeline recently. Store timestamps and deduplication identifiers so retries do not inflate engagement. Define how long the serving system can use stale features and what fallback applies when updates lag.

Feature consistency means more than using the same column name in training and serving. Window boundaries, missing-value defaults, time zones and entity joins can differ. Build a test that reconstructs historical feature values as they would have been known at the recommendation time. Using a future purchase or later popularity count in training leaks information unavailable during serving.

For new readers, ask whether personalization is needed at all before requesting demographic data. Context such as the current article, declared topic interest and language may support a useful first recommendation. For new content, descriptive features and a bounded exploration policy can create exposure without pretending that a fresh item has a reliable engagement estimate.

## A practical ranking lab

Create a synthetic catalog of thirty articles with topic, level, prerequisite, publication status and estimated reading time. Define ten reader sessions with current topic and completed articles. Write relevance labels before implementing ranking. Include a reader who needs an introductory explanation and another who needs a runnable lab on the same topic.

Implement a simple candidate pool using topic overlap, then apply a scoring rule and eligibility filters. Record the candidate set at each stage. Change one feature, such as prerequisite completion, and verify that the ordering changes for the intended reason. This small deterministic exercise teaches the contract before introducing a learned model whose failures are harder to interpret.

The worksheet should include session identifier, eligible catalog, retrieved items, scores, policy exclusions and displayed positions. Add a test in which an article becomes unavailable between retrieval and display. The final response should remove it and fill the slot appropriately, rather than exposing a dead link. This is an operational correctness requirement independent of predictive quality.

For a learned extension, split data by time and keep users or related sessions together where necessary to avoid leakage. Compare against the simple rule using the same eligible candidates. Do not report a gain from a model that receives richer future information than the baseline. Publish dataset limitations and the precise definition of a successful recommendation.

## Online experiments and failure handling

An online test needs a stable assignment unit, such as reader account or browser session, and a predeclared duration. Switching a reader between variants during one task can contaminate the comparison. Monitor content availability, latency, explicit negative feedback and downstream completion alongside clicks. A short-term click increase can coexist with lower satisfaction or less useful learning.

Exploration should be bounded by product constraints. A learning portal can show a new article within the reader's chosen subject without randomly recommending irrelevant content. Log selection probabilities only when the serving policy provides them accurately; fabricated propensities invalidate later counterfactual calculations.

When personalization fails, serve a useful fallback with clear topic continuity. Cache public recommendations where appropriate, but invalidate unavailable content and avoid mixing private reader state across users. The operational goal is a service that remains navigable when the model or feature pipeline is unavailable. A recommendation system earns trust through relevant paths that work, not through the sophistication of its ranking model alone.

## Sources and further study

- [Covington et al. — Deep Neural Networks for YouTube Recommendations](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/)
- [TensorFlow Recommenders — Retrieval tutorial](https://www.tensorflow.org/recommenders/examples/basic_retrieval)
- [Breck et al. — The ML Test Score](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/)
