---
title: "Dimensional Modeling Still Matters: Star Schemas in the Lakehouse Era"
description: "Define fact-table grain, additive measures and historical dimensions, with a worked example showing why averages need weighting."
date: 2027-09-10
tags: ["Data Engineering", "Analytics", "Data Modeling", "Architecture"]
format: article
---

Every few years a new data platform arrives with the same promise: storage is cheap and compute is elastic, so you can skip the modeling. Organizations that believe it tend to end up in the same place. They have hundreds of tables nobody can join, several definitions of revenue and dashboards that disagree.

Dimensional modeling, the approach Ralph Kimball made popular, survives because it solves a human problem. It gives people a clear way to ask questions of data, whatever engine sits underneath.

## Facts, dimensions and grain

There are two kinds of table:

- **Fact tables** hold measurements, such as quantities and amounts, plus keys that point to the context.
- **Dimension tables** hold that context: who, what, where and when. They are wide and readable, and you use them to filter and group.

Drawn on a page, the facts sit in the center with the dimensions around them, like a star. The shape gives analysts a predictable pattern: every question becomes "these measures, broken down by those attributes". Reporting tools rely on the same pattern.

It also helps AI tools that write SQL, because a documented star says plainly what the business measures. The generated queries still need checking.

The most valuable habit takes one sentence per table: **state the grain first.** The grain is what one row represents, for example "one row per order line at the time of purchase".

Most serious modeling errors come from confusion about it. If an order-level discount is copied onto every line, the total counts it several times.

Once the grain is clear, you can sort the measures by how they add up:

- **Additive:** can be summed across every dimension, like units sold.
- **Semi-additive:** can be summed across some. Account balances add up across accounts, but not across days.
- **Non-additive:** should not be summed at all, like ratios and percentages. Recompute them from their parts, as the example below shows.

A small star for retail sales might look like this:

```sql
-- Grain: one row per order line at the time of purchase
CREATE TABLE fact_order_line (
  order_id      BIGINT        NOT NULL,
  line_number   INT           NOT NULL,
  date_key      INT           NOT NULL,  -- points to dim_date
  customer_key  BIGINT        NOT NULL,  -- points to one version of a customer
  product_key   BIGINT        NOT NULL,  -- points to one version of a product
  quantity      INT           NOT NULL,
  net_amount    NUMERIC(12,2) NOT NULL,
  PRIMARY KEY (order_id, line_number)
);
```

The comment on the first line is the most important part. The primary key enforces it. Average price is missing on purpose, because you can always work it out from the amount and the quantity.

Before you build a table like this, ask two people who use the numbers to read the comment and describe one row in their own words. If their descriptions differ, settle that first.

## Decide how to keep history

When a customer moves from one segment to another, what should last year's revenue report say? There are two common answers, known as types of *slowly changing dimension*:

- **Type 1** overwrites the old value. Reports show history using today's attributes. It is simple, and right when that is what the business wants.
- **Type 2** adds a new row with start and end dates. Reports can show what was true at the time.

Some practical notes on Type 2:

- **Use a surrogate key for each version.** The fact row then points to the version of the customer that applied at the time. The customer number alone cannot say which version you mean.
- **Test the date ranges.** Look for gaps, overlaps and customers with two "current" rows.
- **Consider change data capture as the source.** A stream of changes from the operational system contains the versions you need.
- **Decide column by column, and write it down.** Keep history for attributes people will ask about, such as segment or region. Overwrite simple corrections, such as a misspelled name. You cannot recover history you did not keep.

## What modern platforms changed

Newer platforms did change some of the trade-offs:

- **Repetition got cheaper.** Columnar storage compresses repeated values well, so wide dimension tables cost less than they used to.
- **One wide table has its place.** A pre-joined table can speed up a particular dashboard or feed a model. Build it from the dimensional model and be ready to rebuild it. If the wide table becomes the only model, each new question reopens decisions you had already made.
- **Semantic layers help enforce definitions.** Define a metric once, with its grain and allowed dimensions, and serve it to every tool. This is the most direct cure for having several versions of revenue.
- **The workflow improved.** Tools such as dbt keep the model in version control and test it on every change: unique keys, valid references and sound date ranges.

Dimensional models are built for people and reporting tools. They can also feed machine learning or streaming systems, which need extra work on timing and freshness. They do not replace the operational database.

A layout that works well is raw data, then cleaned data, then a dimensional core, then tables shaped for particular uses. The core is the one place where "what does revenue mean" is decided.

Cheap storage made it possible to skip modeling. It did not remove the reason for it. The slow part was always people trying to ask a question and trust the answer.

## Start with a business event and an exact grain

Take a hypothetical retail model whose fact grain is one row per order line at purchase time. Each row stores order identifier, line identifier, product-version key, customer-version key, quantity and agreed net amount. The order identifier alone is not unique because an order can have several lines. A uniqueness test belongs on the declared composite key or a stable line identifier, and downstream queries must respect that grain.

An order-level shipping charge cannot simply be copied to every line and then summed. Either keep it in a separate order-grain fact or allocate it to lines using a documented rule. The rule might use quantity, weight or line value, but it must preserve the order total and specify rounding. A modeling choice becomes a business definition when consumers use it to report margin.

### A hypothetical weighted-average error

Suppose store A sells ten units for total revenue of 100 currency units, so its average price is ten. Store B sells ninety units for revenue of 450, so its average is five. The unweighted average of the two store averages is 7.5, but the correct combined average price is (100+450)/(10+90)=5.5. The figure compares 10, 5, 7.5 and 5.5.

These are invented sales figures. The point is that a ratio should be recomputed from compatible numerator and denominator components at the requested grain. Retaining quantity and revenue makes the rollup possible. Storing only each store's average loses the weights. The same issue appears in conversion rates, average durations and utilization percentages, though each metric also needs its own valid aggregation semantics.

## Time semantics determine the historical answer

A Type 2 dimension can preserve attribute versions with effective intervals and surrogate keys, but it does not automatically reconstruct truth at every point in time. Distinguish when a change became effective in the business from when the warehouse learned about it. A correction received in March may state that a customer segment changed in January. Decide whether historical facts are restated and whether readers need an “as known then” view as well as an effective-time view.

Use nonoverlapping interval conventions, such as inclusive start and exclusive end, and test boundary events. A sale exactly at midnight on a change date should join to one version, not zero or two. Late-arriving facts need a lookup against the appropriate historical version; joining them to the current row can silently rewrite the story. Missing dimensions need a deliberate unknown or inferred-member strategy and later reconciliation.

Surrogate keys are a common way to identify dimension versions. A natural key plus version can also express history in principle, but the chosen representation must be stable and unambiguous. Do not treat the presence of a surrogate integer as proof that historical joins are correct. Test the mapping from business identifier and event time to version.

## Facts can represent different business processes

A transaction fact records an event, a periodic snapshot records state at a regular interval, and an accumulating snapshot tracks milestones in a process. Their measures aggregate differently. An account balance can be summed across accounts at one time but not naively across every daily snapshot. A duration between milestones needs definitions for incomplete or reopened processes.

Avoid joining two detailed fact tables directly on a shared dimension key when that creates a many-to-many multiplication. Aggregate each to the compatible reporting grain first, then combine through conformed dimensions or a documented multipass query. Validate totals before and after the combination. A dashboard that uses the correct table names can still double-count through an incorrect join.

Conformed dimensions require agreement on identifiers and attribute meanings across processes. Two tables both named customer may represent billing accounts and individual users. Document that distinction rather than forcing a misleading one-to-one mapping. Where a bridge is needed for a many-to-many relationship, define weighting and the intended count semantics.

## Wide tables and semantic layers remain design choices

Columnar compression can make repeated descriptive attributes efficient, but denormalization still has storage, update and governance costs. A wide serving table can be useful for a known workload; it should have a declared grain, ownership and refresh behavior. Normalization is not obsolete, and a gold-layer label does not guarantee a dimensional model or a trustworthy metric.

A semantic layer can centralize definitions, but its metrics must still be tested against known business examples. Define allowed dimensions, time filtering, currency treatment and exclusions. Prevent joins that create invalid aggregation paths where the tool supports such controls. Generated SQL, including AI-assisted SQL, requires validation; a well-documented star makes the task clearer but does not guarantee correct answers.

### Modeling workshop and executable checks

Choose three questions: revenue by purchase month, units by product category at purchase and current customer-segment distribution. State whether each uses historical or current attributes. Build a small fixture with two orders, multiple lines, a product category change, a late-arriving fact and a refund. Write expected results by hand before implementing the model.

Add tests for fact-key uniqueness, dimension-key references, nonoverlapping effective intervals and reconciliation of allocated order charges. Test a query that intentionally joins the wrong dimension version and ensure the fixture exposes the error. A test suite should protect the business meaning, not only the existence of columns.

## Publish methodology with the chart

Every analytical chart should identify the grain, population, time zone, currency or unit, aggregation formula and treatment of missing or corrected data. If the result uses a snapshot, state its effective date. If it uses provisional events, explain when the interval becomes complete. These details allow a reader to reproduce the number and understand when a different question needs a different query.

Modeling is an ongoing interface responsibility. When a definition changes, version the metric or document the restatement and notify consumers. Preserve enough lineage to explain why last month's number changed. The durable benefit of a dimensional model is shared, testable meaning across questions, not a particular diagram shape or storage platform.

### Figure methodology

Synthetic store A sells 10 units for 100; B sells 90 for 450. Their averages are 10 and 5. Unweighted (10+5)/2 = 7.5; combined (100+450)/(10+90) = 5.5. Uses common currency and comparable units; no customer sales data.

| Worked observation | currency units per unit |
| --- | ---: |
| Store A average | 10 |
| Store B average | 5 |
| Unweighted average | 7.5 |
| Combined weighted average | 5.5 |

## Primary references and further study

- [Kimball dimensional modeling techniques](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/)
- [dbt executable data assertions](https://docs.getdbt.com/docs/build/data-tests)
- [SQL window semantics for analytical context](https://www.postgresql.org/docs/current/functions-window.html)
