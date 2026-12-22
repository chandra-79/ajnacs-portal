---
title: "Modernizing Applications: Renovate the House While the Family Is Still Eating Dinner"
description: "Eight decisions that keep a legacy modernization from becoming the legacy system someone else has to modernize, with a strategy table and a cutover plan."
date: 2025-02-20
tags: ["Architecture", "Modernization", "Cloud Architecture", "Technical Debt"]
format: article
---

Modernizing an application is like renovating an old house. Nobody hands you an empty one. People are living in it, dinner is at seven, and the one wall you want to remove turns out to be holding up the roof, the plumbing and the payroll export.

You also find things. Behind the drywall there is wiring from 1998, a note that says "do not touch, ask Dave", and no Dave.

So you don't start with a sledgehammer. You work out what is worth keeping, what is dangerous, and which room can be closed for a week without anyone going hungry. Here are the eight decisions I'd make, in order.

![An old house on jacks with four labeled layers. The interface is painted first, the business rules are kept, the data is moved carefully and the foundation is replaced last.](/images/techknowen-modernizing-layers.svg "The rooms people see are rarely the ones holding up the roof.")

## Find out what you actually own

Every old system has two sets of documentation: the wiki, and what really happens. Trust the second one.

Before anyone says "microservices" out loud, collect the evidence:

- **Traffic.** Which endpoints, screens and jobs were used in the last 90 days? The unused ones are the cheapest modernization you will ever do. You delete them.
- **Dependencies.** Who calls this system, and who does it call? Include the nightly file drop that nobody admits to.
- **Pain.** Where do incidents, slow releases and support tickets cluster?
- **Knowledge.** Which parts does only one person understand, and when is their next vacation?

If the application runs on an aging WebLogic server, profile it before you blame the server. A slow query stays slow in a container. It just gets a nicer logo.

## Write down why, with a number in it

"It's old" is not a reason. Plenty of old things work. Bridges, for example.

A useful goal can fail. "Improve scalability" can't fail, so it can't guide you either. "Handle three times the current checkout peak with p95 under 400 ms" can. So can "release weekly instead of quarterly" or "leave the runtime before its support ends".

Pick one primary reason. If a project claims to deliver speed, savings, security, scale and employee happiness, it is a horoscope.

## Choose the smallest strategy that meets the goal

AWS describes [seven migration strategies](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html), known as the 7 Rs. In house terms:

| Strategy | The house version | Choose it when |
| --- | --- | --- |
| Retire | Demolish the shed nobody enters | Usage data says it's a zombie |
| Retain | Leave the room alone for now | The risk or cost of moving beats the benefit |
| Rehost | Move the house to a new street | You need out of a data center quickly |
| Relocate | Move the whole street | You're shifting a platform's worth of servers together |
| Replatform | Same rooms, new plumbing | A managed database or runtime removes real work |
| Repurchase | Buy a finished house | The feature isn't what makes you special |
| Refactor | Rebuild the kitchen around how you cook | The design itself blocks the goal |

Here is the part that surprises people: the same AWS guidance does **not** recommend refactoring during a large migration. Move first, improve after. Changing the address and the floor plan on the same weekend is how sofas get lost.

## Replace it piece by piece

The big rewrite is seductive. A clean repository, no history, no compromises. Then month fourteen arrives and the new system does 80% of what the old one does, while the old one has quietly gained twelve new features.

The calmer option is the [strangler fig](https://martinfowler.com/bliki/StranglerFigApplication.html), which Martin Fowler named after plants he saw in Queensland. You put a routing layer in front of the old system, move one capability behind it, prove it, and repeat. The old system shrinks until switching it off is a formality with cake.

![A router sends most traffic to the old application and one capability to a new service. A comparison step checks both answers before the old path is removed.](/images/techknowen-modernizing-strangler.svg "One slice at a time: route, compare, switch, delete. The fourth step is the one everybody forgets.")

Pick the first slice carefully. My original version of this article suggested starting with user authentication. I've changed my mind. Login touches every user and every request, which makes it a terrible place to learn. Start with something real but survivable, such as a report, a notification or a read-only search.

## Be very suspicious of the database advice

The first version of this article also said to move from SQL to NoSQL if you struggle with large reads and writes. That was too easy. Switching databases to fix a missing index is like moving to a new city because you lost your keys.

Try these first, in this order:

1. Read the query plan and fix the indexes.
2. Cache what is read often and changes rarely.
3. Add read replicas, if slightly stale reads are acceptable.
4. Partition the biggest tables.
5. Then consider a different data model, because the **access pattern** needs it. Raw size alone is a weak reason.

Moving data is also the least reversible step in the whole project. Code rolls back in minutes. Three days of orders written in a new format do not. Plan the backfill, the dual-running period and the reconciliation query before you plan the launch party.

## Buy boring delivery before you buy clever architecture

Splitting one application you can't deploy safely gives you eleven applications you can't deploy safely. So get these in place on the old system first:

- An automated build and a repeatable deployment.
- Infrastructure described in code, so that staging and production are at least cousins.
- Metrics, logs and traces that tell you what "normal" looked like **before** you touched anything.
- Feature flags, so that turning something off doesn't need a release.

Containers and Kubernetes may come later. They answer "how do I run many things consistently?" If you run one thing, you may not have that question yet.

## Treat security as plumbing

You only notice plumbing when it's missing, and by then you're standing in it. Modernization is the cheapest time to fix access rules, because you're opening the walls anyway.

Encrypt data in transit and at rest, move secrets out of config files, patch or replace unsupported dependencies, and give each service only the permissions it uses. Then check the old exceptions. Every legacy system has an account called something like `temp_admin2`, created in a hurry, celebrating its ninth birthday.

## Make every step reversible, then finish

For each slice, agree on four things before release day:

| Question | Example answer |
| --- | --- |
| What proves it works? | Old and new totals match for 14 days |
| What makes us stop? | Error rate above 0.5% for 10 minutes |
| How do we go back? | Flip the route; the old path still receives writes |
| When do we delete the old code? | 30 days after the last fallback, with a name on the ticket |

That last row matters most. A migration that never deletes anything has not modernized a system. It has adopted a second one.

## Start on Monday with this

Pick one capability. Write down its usage, its owner, its worst incident and the number you want to change. If you can fill in that index card, you're ready to open a wall. If you can't, you've just found your first task, and it's far cheaper than a sledgehammer.

*Staring at an old system and wondering which wall is load-bearing? [Happy to walk through it with you.](/contact/)*

*First published on TechKnowen on 20 February 2025. Rewritten and rechecked in December 2026.*

## References

- [About the migration strategies](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html) (AWS Prescriptive Guidance)
- [Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html) (Martin Fowler)
- [Strangler fig pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html) (AWS Prescriptive Guidance)
