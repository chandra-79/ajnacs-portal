---
title: "A Guide to MongoDB Certification: Pick One of Four Doors, Then Break Something"
description: "Developer, DBA, Atlas Administrator or Data Modeler: what each MongoDB exam covers, how long you get per question, the 50% discount, and a four-week study plan."
date: 2026-01-09
tags: ["Data Engineering", "MongoDB", "Certifications", "Career"]
format: article
---

MongoDB offers four associate certifications. Each one is a door, and behind each is a slightly different version of you: one writes the queries, one keeps the servers alive, one keeps the cloud bill alive, and one draws boxes on a whiteboard and says "it depends".

All four doors cost the same, and you can start with any of them. So the useful question is which of those people you already are on a Tuesday.

## The four doors at a glance

These details come from MongoDB's own exam pages, checked in December 2026.

| Exam | Questions | Time | Per question |
| --- | --- | --- | --- |
| [Developer](https://learn.mongodb.com/pages/mongodb-associate-developer-exam) | 53 | 75 min | About 85 seconds |
| [Database Administrator](https://learn.mongodb.com/pages/mongodb-database-administrator-exam) | 75 | 90 min | 72 seconds |
| [Atlas Administrator](https://learn.mongodb.com/pages/mongodb-atlas-administrator-exam) | 70 | 95 min | About 81 seconds |
| [Data Modeler](https://learn.mongodb.com/pages/mongodb-associate-data-modeler-exam) | 75 | 110 min | 88 seconds |

Each costs **$150**, is taken online with a proctor watching, is in English and has no prerequisites.

**Don't pay full price.** Finish one of MongoDB's free learning paths and you get 50% off. Eligible students and educators can take an exam for free. You were going to study anyway, weren't you? Weren't you?

![A signpost with four arms. Writes the queries leads to Developer, runs the servers to Database Administrator, runs the cloud to Atlas Administrator and designs the documents to Data Modeler.](/images/techknowen-mongodb-doors.svg "Choose by your Tuesday, not by your LinkedIn headline.")

## Door 1: Developer

**You are:** the person who writes the code that talks to the database, in Node.js, Python, Java, C# or similar.

**You'll need:** confident create, read, update and delete operations, the aggregation framework, indexes, and how drivers connect and pool.

Aggregation is where people sweat. A pipeline is an assembly line: documents go in, each stage does one thing, results come out. Try reading this one aloud:

```javascript
db.orders.aggregate([
  { $match: { status: "shipped" } },
  { $group: { _id: "$customerId", total: { $sum: "$amount" } } },
  { $sort: { total: -1 } },
  { $limit: 5 }
])
```

"Take shipped orders, add them up per customer, put the biggest first, keep five." If you can narrate it, you can debug it. Now ask what happens if `$limit` moves to the top. You'd get the five best customers out of five random orders, delivered with total confidence.

**Practice by:** building something small and doing the reporting in the database. No sneaking the data out to a `for` loop.

## Door 2: Database Administrator

**You are:** the person who gets the call. You run MongoDB on machines you can name.

**You'll need:** replica sets and elections, sharding, backup and restore, security, and reading logs without crying.

**Practice by:** breaking things on purpose. Start a three-member replica set in Docker, connect to it, then stop the primary and watch the others hold an election. It takes seconds, and it's the most dignified election you'll see all year.

Then stop a second member. The survivor refuses to accept writes, because one vote out of three isn't a majority. Knowing that from a book gets you a mark. Having watched it gets you through a real outage.

## Door 3: Atlas Administrator

**You are:** the cloud engineer. The servers belong to MongoDB's Atlas service, and the responsibility still belongs to you.

**You'll need:** cluster sizing and scaling, network access, database users, alerts, backup policies and the Performance Advisor.

If you studied from older material, including the first version of this article, cross out **App Services and Realm**. MongoDB has retired [the device SDKs and Device Sync, along with the Data API](https://www.mongodb.com/docs/atlas/app-services/deprecation/). Database Triggers survived. Always compare your notes with the current study guide, because the cloud redecorates without asking.

**Practice by:** creating a free cluster and opening every menu. Then try to connect from an address you haven't allowed. The error you get is the most common support ticket in the Atlas universe.

## Door 4: Data Modeler

**You are:** the person in the meeting who asks "but how will we *read* it?"

**You'll need:** embedding versus referencing, relationships, schema patterns and their trade-offs.

The heart of it fits in one question: do these things live together or merely know each other?

- An order and its line items are read together, and there are only so many of them. **Embed** them, like a sandwich.
- A celebrity and their followers are not a sandwich. The list never stops growing, and a document can't exceed 16 MB. **Reference** them.

**Practice by:** designing the same app twice, once for fast reads and once for frequent updates, then defending each design to a colleague who enjoys arguing. Every team has one. Give them a purpose.

## A four-week plan for people with jobs

| Wk | Do this | You're done when |
| --- | --- | --- |
| 1 | Read the official study guide and mark each objective green, yellow or red | You have a list of reds and some humility |
| 2 | Work through the learning path, reds first | You've earned the 50% discount |
| 3 | Build or break something every day, 30 minutes at a time | You can explain each red out loud |
| 4 | Do the official practice questions against the clock | You finish with ten minutes to spare |

On the day, clear your desk, test your webcam and answer the quick questions first. At 72 to 88 seconds each, one stubborn question can eat three easy ones.

Avoid the "real exam dumps" sold online. They break the rules, many of the answers are wrong, and you'd be paying someone to help you know less.

## Is it worth it?

A certificate won't make you good at MongoDB. Preparing honestly might. It forces you through the corners you've been avoiding, and you know exactly which ones those are.

It's a good deal if you're changing roles, if your employer pays, or if you need a deadline to learn anything, which describes most of us. If you already run large clusters for a living, your war stories may carry more weight than a badge. Get the badge anyway if you like badges. No judgment. They're shiny.

*Preparing a team for MongoDB, or deciding whether it fits at all? [Happy to talk through your workload.](/contact/)*

*First published on TechKnowen on 9 January 2026. Rechecked against MongoDB's exam pages in December 2026.*

## References

- [Associate Developer exam](https://learn.mongodb.com/pages/mongodb-associate-developer-exam) (MongoDB University)
- [Database Administrator exam](https://learn.mongodb.com/pages/mongodb-database-administrator-exam) (MongoDB University)
- [Atlas Administrator exam](https://learn.mongodb.com/pages/mongodb-atlas-administrator-exam) (MongoDB University)
- [Data Modeler exam](https://learn.mongodb.com/pages/mongodb-associate-data-modeler-exam) (MongoDB University)
- [Atlas App Services deprecations](https://www.mongodb.com/docs/atlas/app-services/deprecation/) (MongoDB documentation)
