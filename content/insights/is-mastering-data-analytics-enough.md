---
title: "Is Mastering Data Analytics Enough? The Discount That Worked and Still Lost Money"
description: "Programming gets the data, mathematics tells you what it means, and business influence gets it used. One churn example shows what happens when a lever is missing."
date: 2025-02-24
tags: ["Data Engineering", "Analytics", "Career", "Engineering Leadership"]
format: article
---

Somewhere right now, an analyst is presenting slide 34 of a flawless churn model. The validation is immaculate. The confidence intervals are tasteful. In the third row, a vice president is buying a kayak on their phone.

The analysis may be right. It just isn't going to happen.

That gap is why I think about analytics as three levers: **programming**, **mathematics** and **business influence**. Most of us pull the first two very hard and then wonder why the machine isn't moving.

![Three levers feed one decision. Programming produces trustworthy data, mathematics produces a defensible claim and business influence produces a changed action.](/images/techknowen-analytics-levers.svg "Any lever at zero gives you zero. The third one is usually covered in cobwebs.")

## Lever 1: programming gets you to the data

Analyzing a large dataset by hand is like rowing a boat with a spoon. It's technically possible, and people will watch.

The core kit hasn't changed much:

- **SQL** first, always. It's the language the data already speaks.
- **Python or R** for cleaning, statistics and anything you'll need to repeat.
- **A distributed engine such as Spark** when the data really doesn't fit on one machine. Check first. Laptops have become ridiculous, and a lot of "big data" is medium data with a good publicist.

An AI assistant will now write much of this code for you. That makes the lever easier to pull and easier to pull in the wrong direction. A query that runs without errors and counts refunded orders as revenue is still wrong. It's just wrong very quickly, with nice formatting.

**The test:** could a colleague rerun your work next month and get the same answer without calling you?

## Lever 2: mathematics tells you whether to believe it

Programming gives you a number. Mathematics asks the number for identification.

You need enough statistics to be suspicious in useful ways: how the sample was chosen, how much variation is normal, and what else could explain the result. Linear algebra and optimization matter when you build models. Suspicion matters every single day.

Take a ride-sharing team that sees demand jump whenever it rains. Good. Now, did a price change on those days reduce rides, or did people stay home because it was raining? A chart will happily let you believe either. An experiment, or at least an honest comparison, won't.

**The test:** can you name the most boring explanation for your finding, and show why it isn't the answer?

## Lever 3: influence gets it used

In the first version of this article I offered a model sentence for executives. It went something like this: *40% of new users cancel within three months because of price. A personalized discount could cut churn by 15% and save $2 million.*

It sounds great. It's short, it has numbers, it has a dollar sign. Let's take it apart, because it's also a trap, and I walked right into it.

**Problem one: 15% of what?** From a 40% cancellation rate, a 15% *relative* cut means 34%. A cut of 15 *percentage points* means 25%. On 10,000 new customers, that's 600 people saved or 1,500. Two executives can nod at the same sentence and leave with different companies in their heads.

**Problem two: who else gets the discount?** Here's the arithmetic with made-up but friendly numbers. Take 10,000 new customers paying $20 a month, and count the next 12 months of revenue from everyone who stays past month three.

| Plan | Customers who stay | What they pay | 12-month revenue |
| --- | --- | --- | --- |
| Do nothing | 6,000 | $20 | $1,440,000 |
| 20% off for everybody | 6,600 | $16 | $1,267,200 |
| 20% off for 2,000 flagged customers | 5,600 at full price, 1,000 discounted | $20 and $16 | $1,536,000 |

Look at the middle row. The discount *worked*. Churn fell exactly as promised, 600 more people stayed, and the company lost $172,800, because it also gave a present to 6,000 people who were already happy.

The third row makes money because the model found the right people. It saves the same 600 customers and gives away only 400 needless discounts.

![Three bars of 12-month revenue. Doing nothing brings 1.44 million dollars, a discount for everybody brings 1.27 million and a targeted discount brings 1.54 million.](/images/techknowen-analytics-discount.svg "The same 600 customers saved, two very different meetings with the finance team.")

That is the whole argument for the third lever. The code was fine. The statistics were fine. The missing question was "and what does it cost us?", which nobody learns from a Python course.

## How to say it so something happens

Here's a better version of my old sentence:

> Four in ten new customers leave within three months. If we offer 20% off only to the 2,000 most likely to leave, we expect to keep about 600 of them and earn roughly $96,000 more over the next year. Offering it to everyone would lose money. I'd like to test it on half the flagged group for one quarter. Can we start on the first?

It has a problem, an action, a cost, an uncertainty and a question that can be answered with "yes". Nobody has time to buy a kayak.

A few habits make this easier:

1. **Ask what decision is waiting.** If no answer would change anything, close the notebook and have lunch.
2. **Lead with the recommendation.** The method goes in the appendix, where the right people will look for it.
3. **Say what you don't know.** Confidence is persuasive once. Being right about your own uncertainty is persuasive for years.
4. **Follow up.** Go back in three months and check. Almost nobody does this, so you'll look like a wizard.

## Which lever is yours?

Think of your last three analyses. If the data was late or broken, work on programming. If somebody found a hole in the logic, work on mathematics. If everybody agreed and nothing changed, you've found your cobwebs.

So, is mastering data analytics enough? It's enough to be right. The third lever is what makes being right useful.

*Have a dashboard everyone admires and nobody uses? [Happy to talk about what decision it should serve.](/contact/)*

*First published on TechKnowen on 24 February 2025. Rewritten in December 2026, with the discount example corrected.*

## References

- [PostgreSQL tutorial: the SQL language](https://www.postgresql.org/docs/current/tutorial-sql.html) (PostgreSQL)
- [Python statistics module](https://docs.python.org/3/library/statistics.html) (Python documentation)
