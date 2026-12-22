---
title: "NoOps: The Future of IT Operations, or Just Somebody Else's Pager?"
description: "Serverless and automation remove real toil. They don't remove operations. What a cloud provider takes over, what stays yours, and an uptime sum worth doing."
date: 2025-03-07
tags: ["Platform Engineering", "Reliability", "Cloud Architecture"]
format: article
---

Picture the perfect operations room. The lights are off. The chairs are empty. A plant thrives. Software deploys itself, heals itself and presumably congratulates itself.

Then a phone rings, and everybody in the building looks at everybody else.

That phone is the whole debate about **NoOps**: the idea that automation and cloud platforms can take over so much that you no longer need an operations team. Developers write code, the platform does the rest, and nobody is ever woken at 3 a.m.

It's a lovely idea. Parts of it have come true. Let's find out who's holding the phone.

## An argument with excellent insults

Forrester put the word on the map in 2011 with a report called "Augment DevOps with NoOps". In 2012 Adrian Cockcroft, then at Netflix, [described his company](https://www.infoq.com/news/2012/03/NoOps) as running that way: developers there did the work, with no separate operations function for the product.

John Allspaw, who ran operations at Etsy, was unmoved. He said the term beat "cloud" and "agile" as the dumbest marketing term ever coined in his field.

They were closer than they sounded. Netflix hadn't abolished operations. It had moved the work to different people and a lot of software. The *team* was gone, and the *job* was still there. Nearly every NoOps discussion since has tripped over that distinction.

## What really does disappear

Credit where it's due. If you use a function platform or a fully managed database, you can stop doing all this:

- Racking, patching and replacing servers.
- Guessing in March how much capacity you'll need in December.
- Writing your own failover scripts and hoping they work.
- Maintaining a spreadsheet called `servers_FINAL_v7`.

That's a huge gift, and small teams should accept it gladly. If three people are building a product, nobody should spend Tuesday nursing a message broker.

## What stays, wearing a disguise

![An iceberg. Above the water are servers, patches and capacity, which the platform handles. Below it are access, cost, data, dependencies, alerts and incidents, which stay with you.](/images/techknowen-noops-iceberg.svg "The provider took the pointy bit. It was the part you could see.")

| The platform handles | You still handle |
| --- | --- |
| Hardware and host patching | Your code's dependencies and their vulnerabilities |
| Scaling up when traffic arrives | The bill when traffic arrives by mistake |
| Restarting a failed instance | Noticing that the *successful* instance returns wrong answers |
| Storing your data durably | Restoring it after someone deletes it, durably |
| Published limits | Knowing them before a customer finds them |

My original article listed Terraform and Pulumi as "self-healing infrastructure". They aren't. They describe infrastructure and change it when you run them. If something breaks at midnight, Terraform is asleep like everyone else. Self-healing comes from a process that keeps watching, such as an autoscaling group replacing a dead machine or a Kubernetes controller restoring missing replicas.

Even those only heal what they understand. They restart a crashed process. They won't notice that you've been charging customers in the wrong currency since lunch.

## When the automation needs a human

On 19 and 20 October 2025, a large part of the internet had a bad day. Amazon's DynamoDB became unreachable in the Northern Virginia region, and many services that depend on it followed.

The cause, in [Amazon's own account](https://aws.amazon.com/message/101925/), is almost poetic. Two copies of an automated system that manages DNS records got in each other's way. The result was an empty record for the service's address. The automation was designed for resilience, and it couldn't repair this. The fix "required manual operator intervention".

Read that again. One of the most automated operations on Earth was rescued by a person with a keyboard. I mean that as a compliment to both.

## Five green lights and one bad afternoon

A NoOps design usually replaces one thing you run with several things you rent. Each has an excellent uptime number. Watch what happens when a request needs all of them.

Suppose every service is available 99.95% of the time, and they fail independently. Over a 730-hour month:

| Services a request needs | Combined availability | Expected downtime a month |
| --- | --- | --- |
| 1 | 99.95% | 22 minutes |
| 5 | 99.75% | 1 hour 49 minutes |
| 10 | 99.50% | 3 hours 39 minutes |

Nobody did anything wrong. Every provider met its number. Your customers still lost most of an afternoon, and none of those ten status pages will apologize to them. That part is your job, which is a good working definition of operations.

## The landlord can change the locks

A managed platform is a relationship, so ask how it ends. In my first draft I named Heroku as a model NoOps platform. In February 2026 [Heroku announced](https://www.heroku.com/blog/an-update-on-heroku/) a "sustaining engineering model" focused on stability, security and support. Existing customers can carry on as before, and there's nothing scandalous about it. But if your operations plan was "Heroku will keep getting better", your plan just got an update without you.

You don't need to avoid lock-in at all costs. That has costs too. You need to know what leaving would involve and to have exported your data at least once.

## So who should go NoOps?

- **A small team with an ordinary web product:** go as far as you can. Rent everything. Keep one person clearly responsible for alerts, cost and recovery.
- **A larger company:** build a platform team. They give everyone else something close to NoOps by doing a great deal of ops, brilliantly, out of sight.
- **A regulated or unusual system:** automate hard, but keep people who understand what happens underneath.

## Try the empty room test

Pick your most automated service and ask four questions. Who gets the call? What can they do that the platform can't? When did you last restore the data for real? How much could it cost you overnight if it scaled for the wrong reason?

If each question has a name or a number beside it, you're in good shape. If the answers are "the cloud", "the cloud", "hmm" and a long silence, you don't have NoOps. You have ops that hasn't introduced itself yet.

My verdict hasn't changed much since 2025, only its wording. **LessOps** is real, worthwhile and available today. NoOps is a phone ringing in an empty room.

*Working out which operational work to hand over and which to keep? [Happy to draw that line with you.](/contact/)*

*First published on TechKnowen on 7 March 2025. Rewritten and updated in December 2026.*

## References

- [Netflix, NoOps and the reaction to it](https://www.infoq.com/news/2012/03/NoOps) (InfoQ, 2012)
- [Summary of the Amazon DynamoDB service disruption in Northern Virginia](https://aws.amazon.com/message/101925/) (AWS, October 2025)
- [An update on Heroku](https://www.heroku.com/blog/an-update-on-heroku/) (Heroku, February 2026)
- [Eliminating toil](https://sre.google/sre-book/eliminating-toil/) (Google SRE Book)
