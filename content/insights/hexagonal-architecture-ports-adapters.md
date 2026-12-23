---
title: "Hexagonal Architecture in Practice: Contracts at the Boundary"
description: "Design ports and adapters around business semantics, test adapter behavior, and weigh the cost of added indirection."
date: 2027-09-20
tags: ["Architecture", "Engineering Practice", "Programming", "Domain-Driven Design"]
format: article
---

Hexagonal, clean and onion architecture are close relatives. They differ in detail but share one rule: **dependencies point inward.** Business logic sits in the center. Databases, web frameworks, queues and outside services sit at the edge.

The center says what it needs through an interface, called a *port*. The edge supplies an *adapter* that does the work. So the business code never imports the framework, and you can drive it from a web request, a test or a command line in the same way.

The diagrams rarely say when this is worth doing, what it costs or how it goes wrong. That is what this article covers.

## What you gain

**Easier testing is the main benefit.** If the pricing rules depend on a `PaymentGateway` port instead of the Stripe library, you can test them with a simple in-memory stand-in. There are no containers and no network. You can afford to test hundreds of combinations.

A smaller set of slower tests then checks the adapters themselves. Does the repository save and load correctly in a real database? Does the Stripe adapter translate errors properly?

**Some choices can wait, and some things are easier to replace.** You can build the rules before choosing between two message queues. Few teams ever swap their database, so do not adopt the pattern for that. Payment providers, email services and old systems on their way out do change, and then only the adapter has to.

Framework upgrades benefit as well. A major upgrade touches mostly the edge, although changed behavior can still reach the center.

**The rules are easier to read.** In a well-kept codebase, the center describes the business in its own words. A new engineer, or an AI assistant asked to change a billing rule, can find it without digging through web and database code.

## What it costs, and how it goes wrong

The price is **more layers.** You write interfaces and code that converts between domain objects, database records and API responses. Answering "where does this actually happen?" takes an extra jump or two.

For a service that only stores and shows forms, that is wasted effort. The center is empty, and each small change touches four files. A conventional framework such as Rails, Django or Spring Data gets you there sooner. **Use the pattern where the rules are rich, and take the shortcut where they are not.**

Watch for these problems in review:

- **Scattered rules.** Business logic ends up in adapters and controllers, and nobody can say where a rule lives.
- **Leaky ports.** An interface that takes a `MongoFilter` or returns a vendor's type has not separated anything. Write ports in the language of the business.
- **One model for everything.** Tired of conversion code, a team shares one class across the database, the rules and the API. Then a change to a table breaks API clients.
- **Ports nobody needs.** An interface with one adapter can be worth it for testing alone. If it does not help there either, remove it.

## How to adopt it sensibly

A practical way to start:

- **Choose where.** Use it in the parts of the system with real business rules, not everywhere.
- **Start with two boundaries.** Separate the rules from the database and from outside services. The web layer can stay thin and conventional.
- **Automate the rule.** A small check in your build can fail when the center imports something from the edge. Without it, the boundary wears away one convenient import at a time.
- **Read each port aloud.** Would someone from the business understand it?
- **Test the stand-ins too.** Run the same tests against the fake and the real adapter. A thousand tests against a fake that behaves differently prove very little.

In an existing system, move one capability at a time, and begin where the tests hurt most. You do not need a rewrite.

Hexagonal architecture is not how all software should be built. It suits software with rich rules and a long life. Keep the boundary strict where the business logic deserves it, relax it elsewhere, and let a build check watch the line.

## What it looks like in code

Here is a small refund example in Python. The port and the rule live in the center, and neither mentions a payment provider:

```python
from dataclasses import dataclass
from typing import Literal, Protocol

Outcome = Literal["accepted", "rejected", "unknown"]

@dataclass(frozen=True)
class Order:
    payment_ref: str
    paid_cents: int
    refunded_cents: int

class RefundGateway(Protocol):          # the port
    def refund(self, request_id: str, payment_ref: str, cents: int) -> Outcome: ...

def refund_order(order: Order, cents: int, request_id: str,
                 gateway: RefundGateway) -> Outcome:
    if cents <= 0 or cents > order.paid_cents - order.refunded_cents:
        return "rejected"               # a business rule, no network needed
    return gateway.refund(request_id, order.payment_ref, cents)
```

A test can use a stand-in that records what it was asked to do:

```python
class FakeGateway:
    def __init__(self, outcome: Outcome):
        self.outcome, self.calls = outcome, []

    def refund(self, request_id, payment_ref, cents):
        self.calls.append((request_id, payment_ref, cents))
        return self.outcome

def test_cannot_refund_more_than_was_paid():
    gateway = FakeGateway("accepted")
    order = Order("pay_1", paid_cents=5000, refunded_cents=4000)
    assert refund_order(order, 1500, "r1", gateway) == "rejected"
    assert gateway.calls == []          # the provider was never contacted
```

The real adapter would call the provider's library and translate its errors into the same three outcomes. Notice the `unknown` result. When a request times out, the provider may or may not have made the refund, and the business code has to handle that.

This also shows where the limits are. The rule trusts that `refunded_cents` is up to date. If two refund requests arrive together, both can read the same old value and both can pass the check. Nothing in the shape of the code prevents it. The adapter that loads and saves the order needs a transaction, a lock or a version check, and it needs a test against a real database that sends two requests at once. A tidy center is helpful, but it does not make the edge correct.

## Choose a boundary with observable semantics

Consider a fictional refund application. Its core rule determines whether an order is eligible and how much can be refunded. An HTTP adapter parses the request, an application operation coordinates the decision, a repository supplies the relevant order state, and a payment adapter requests the external refund. The useful boundary is the behavior each participant promises, not the number of folders in the repository.

A port named `RefundGateway` might accept an operation identifier, amount, currency, and payment reference. Its result should distinguish accepted, rejected, and uncertain outcomes if the provider can time out after accepting work. Returning only true or false would hide the most important recovery case. A domain-friendly interface must preserve necessary uncertainty rather than simplify it away.

A fake implementation should express those outcomes deliberately. It can return a known acceptance, a business rejection, or an ambiguous response for a test fixture. It should not pretend that every remote call is instant, reliable, and reversible. The purpose of isolation is to test the application's decision logic precisely, not to erase the dependency's difficult semantics.

## A hypothetical test-effort comparison

Imagine 300 business-rule cases, each taking an assumed 20 milliseconds when run through an isolated application boundary. Their serial execution totals six seconds. If the same cases each took an assumed 200 milliseconds through a full HTTP-and-database fixture, serial time would be sixty seconds. The chart compares those arithmetic totals.

These are illustrative assumptions, not measured framework benchmarks or evidence that hexagonal architecture always makes tests ten times faster. Setup sharing, parallelism, fixture design, runtime warm-up, and the actual rule complexity affect real results. The comparison identifies a possible benefit to measure: broad rule coverage without repeatedly paying unrelated infrastructure costs.

Keep a smaller but meaningful adapter test suite. The repository adapter must exercise the real database's transactions, constraints, and query semantics. The payment adapter must verify request mapping, authentication handling, response translation, and retry-related behavior against an appropriate test environment or contract. Fast core tests and slower boundary tests answer different questions; one cannot replace the other.

## Transactions cross logical boundaries carefully

Moving persistence behind an interface does not decide where a transaction begins and ends. A business operation that reads an order, checks its refundable amount, and records a refund may need one atomic local transaction. If each repository method opens an unrelated transaction, concurrent requests can violate the rule despite clean dependency arrows.

Decide whether the application service controls a unit of work, the repository exposes a domain-specific atomic operation, or another explicit transaction abstraction is appropriate. Avoid leaking a database session everywhere merely to make transaction composition possible. At the same time, do not hide consistency requirements behind a generic `save` method that cannot express the needed guarantee.

The external payment action cannot casually join the local database transaction. It may require a state machine, durable intent, provider idempotency, and reconciliation. An adapter changes how the application reaches the provider; it does not make the distributed operation atomic. This is where architecture diagrams must be accompanied by a failure-flow explanation.

## Avoid interfaces that merely rename a vendor SDK

If a port returns a vendor's request object or accepts its query builder, the core still depends on that vendor's model. Translate the information into the application's vocabulary where that separation is valuable. Preserve identifiers and error details needed for support without exposing the entire SDK surface.

Do not create an interface for every class automatically. A pure calculation may already be easy to test without indirection. A stable internal helper may not need multiple implementations. Introduce a port when it marks a meaningful boundary: external effects, nondeterministic time, persistence, identity, or a replaceable delivery mechanism. Record the reason so later maintainers can judge whether the abstraction still earns its cost.

One adapter can be sufficient when the boundary enables a useful test or protects an important dependency direction. Conversely, having three adapters does not prove the port is well designed if callers still branch on vendor-specific behavior. Count observable responsibilities, not implementations, when reviewing the design.

## A migration exercise for an existing service

Choose one rule currently buried inside a controller or framework callback. Write a characterization test for its intended input and output, then identify the external effects it needs. Extract the rule into an application operation without changing its behavior. Keep the HTTP route stable so the migration can be reviewed as an internal restructuring.

Replace one external effect with a port and provide both the current adapter and a test implementation. Run the same behavioral contract against both where feasible. Include missing records, duplicate requests, unsupported currency, and an uncertain downstream result. Do not stop at the successful fixture; the error mapping is often where a fake diverges from reality.

Add a narrow dependency check that prevents the core package from importing the selected infrastructure package. Test that the rule detects a deliberate violation, then remove that violation. Avoid a vast rule set that freezes incidental package organization. Architecture checks are most useful when they protect a specific design decision people can explain.

## Review outcomes rather than folder symmetry

After a small change, ask how many business rules can be tested without infrastructure, which adapter contracts remain unverified, and whether a framework upgrade touches core semantics. Also record the added mapping and navigation cost. A successful boundary reduces uncertainty or change effort enough to justify that cost.

The design can remain procedural inside the core if that suits the domain. Ports and adapters do not require a particular object-oriented style, and a rich entity model is not mandatory for every application. What matters is that the application exposes coherent operations and does not accidentally entangle its essential rules with external technology. The original pattern's testing and interaction goals are a useful guide; a perfect hexagon is not an acceptance criterion.

## Further reading and source boundaries

- [Alistair Cockburn: original ports-and-adapters article](https://alistair.cockburn.us/hexagonal-architecture)
- [ArchUnit: dependency and architecture checks](https://www.archunit.org/userguide/html/000_Index.html)
- [Chris Richardson: transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
