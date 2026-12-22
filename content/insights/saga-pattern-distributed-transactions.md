---
title: "The Saga Pattern: Distributed Transactions Without Two-Phase Commit"
description: "Model visible intermediate states, compensations and unknown outcomes across services, using a synthetic payment-and-refund workflow."
date: 2027-07-02
tags: ["Distributed Systems", "Programming", "Architecture", "Reliability"]
format: article
---

Splitting a monolith into services often breaks a transaction nobody thought much about. One `@Transactional` method reserved inventory, charged a payment and created a shipment, all or nothing. Now that work spans three services and three databases, and no single database can guarantee it.

Two-phase commit across the systems is possible, but it brings blocking protocols, dependence on a coordinator, and locks held across network calls. Those may not suit a service boundary. The common alternative is a **saga**: a sequence of local transactions, each committed immediately, with **compensating actions** that undo the meaning of completed steps when a later step fails.

The definition is short, but the design work behind it is not. The rest of this article covers that work.

## What you give up and what you gain

A saga splits "reserve, charge, ship" into local transactions that each commit for real. If the charge fails after the reservation has committed, nothing rolls back. Instead the saga runs the reservation's *compensation* and releases the hold. Three properties follow, and teams should design for them rather than discover them:

**Intermediate states are visible.** Between steps the order really is "reserved but not yet charged," and other transactions can see it. Model that state: use an explicit status such as `PENDING_PAYMENT` rather than a boolean, and make sure downstream consumers understand it.

**Compensation is a new action, not a rollback.** You cannot unsend an email, and undoing a charge leaves a refund record. Refunding, releasing and canceling all *counteract* the original step, and the business has to agree what that means. Does canceling after shipment start a return? That is a product decision.

**Put the step that is hardest to undo last.** Refunding a charge is easier than recalling a parcel, so ship after payment. The *pivot* is the step after which there is no going back; place it as late as possible. Later steps need an explicit strategy for completion or exceptions, and a permanent failure may need a person to step in.

**Every step and every compensation must be idempotent and safe to retry.** Sagas usually run on messages that can be delivered more than once, so idempotency keys, deduplication and updates that set an absolute state are prerequisites. Without them, a saga will eventually charge someone twice.

## Orchestration or choreography

**Choreography** has each service react to the previous one's events: `OrderCreated` triggers payment, `PaymentCompleted` triggers shipping. There is no central coordinator, although the services stay coupled through the meaning of those events. It reads well at three steps.

It gets hard to follow as it grows. At six steps with two failure paths each, *no single place knows what the workflow is*. Nobody can say what happens if payment succeeds but the shipment event is never consumed. Events can also form cycles, and changing the workflow can require four teams to deploy together.

**Orchestration** has a coordinator command each step and track its state. That can be a component in the order service or a workflow engine. One place defines the sequence, the failure branches and the timeouts, and can answer "where is order 12345 stuck?" The cost is another component to keep available, and a temptation to move business logic into it that belongs in the steps.

A practical rule:

- **Choreography** for two or three short, stable, independent reactions that rarely change.
- **Orchestration** for anything with real failure branches, sequencing rules or more than a handful of steps. That covers most business-critical sagas.

Orchestration often means a **durable-execution engine** such as Temporal, or a cloud workflow service. You write the saga as ordinary-looking code, and the engine keeps its state through crashes and supplies retries, timers and history. A small explicit state machine can still be appropriate when you understand its recovery and operational needs.

## Design the failure handling

The happy path is easy. Most of the work is deciding what each kind of failure means for each step:

- **Retryable failure**, such as a network error or a 503: retry with backoff and the same idempotency key.
- **Business rejection**, such as insufficient funds: start compensating the earlier steps.
- **Unknown outcome**, such as a charge call that timed out: it may have succeeded. Query or reconcile before deciding, using the idempotency key.
- **Compensation failure**, such as a refund that is refused: this needs its own path. Writing it to a log is not enough.

Give compensations a limited number of automated retries and an explicit unresolved state. They can fail permanently or need a business decision. When the retries run out, escalate to a **human task queue with full context**, and plan staffing for it. Without one, the same cases arrive as support tickets.

Three requirements apply to every step:

- **Saga state is observable.** Someone can query where a transaction is, what has completed and what is pending. Durable-execution platforms provide history, but the business-facing view still needs configuring.
- **Every message carries the saga or correlation ID** from end to end, so tracing works.
- **Dashboards count stuck sagas by age and step.** One stuck for 48 hours at "awaiting shipment confirmation" is an incident, whether or not anything paged.

Write the unresolved cases down as a short runbook before launch. For each one, say what the operator should check at the payment or shipping provider, which actions are safe to repeat, and who can approve a refund or a write-off. Then close a test case with it from start to finish.

## When not to use a saga

Ask two questions before building one.

**Can the boundary move instead?** If two services transact together constantly, they may really be one service. Merging them restores the database transaction and removes the saga.

**Can the workflow tolerate eventual consistency without coordination?** Many "transactions" are pipelines whose later steps only need to happen eventually. An outbox and consumers are enough, with no compensation logic.

A saga is for *multi-step processes whose acceptable outcomes and compensations cross genuine ownership boundaries*.

Sagas make visible a complexity that was already there. A local transaction never covered the external payment or the parcel, even when the code looked as though it did. A good saga orders its steps by how hard they are to undo, makes each one idempotent, can be observed at any point, and gives a person a way to step in.

## Model the business state before drawing service arrows

A saga is useful when a business process crosses genuine ownership boundaries and cannot rely on one atomic transaction. It does not turn that process into an ACID transaction. The design task is to define acceptable intermediate states, eventual outcomes and obligations to users. An order marked payment pending should not be displayed as fully paid merely because the workflow has accepted a command. Likewise, a cancellation request is not the same as a completed refund.

Use a hypothetical order for 120 currency units. The service reserves inventory, requests a payment authorization, captures the payment, and only then requests shipment. Authorization, capture and settlement are distinct provider states; a design must use the actual provider's semantics rather than treating them all as charge. If shipment cannot be created after capture, the business may choose to refund and release the inventory reservation. That is a compensating process with its own possible delays and failures.

The figure follows the customer's net captured amount in the simplified example: zero after inventory reservation, 120 after capture, 120 while a refund is requested but not confirmed, and zero after the full refund is confirmed. The net amount is confirmed captures minus confirmed refunds. The example ignores fees, currency conversion and settlement timing. It demonstrates why setting an internal status to refunded before the provider confirms the refund misrepresents the customer's financial state.

## Write a failure matrix for every irreversible boundary

For the payment request, distinguish a definitive business rejection from an unavailable network and an unknown outcome. A timeout after sending the request may mean that the provider accepted it but the response was lost. Retrying with a new operation identifier risks another payment. Query the known payment object or retry under the provider's documented idempotency key. Keep the order in an explicit uncertain state until the evidence supports a transition.

For shipment, distinguish reserving a label from handing goods to a carrier. Canceling a label can be possible while recalling a dispatched parcel may require a different business workflow. Compensation must reflect these real boundaries. The order of steps can reduce risk, but no universal rule says that everything after a pivot can always be retried until success. A permanent rejection may require an alternative fulfillment path or a human decision.

For each compensation, record its precondition, effect, idempotency key, observable completion signal, retry policy and escalation owner. A refund can be rejected or remain pending; an inventory release can race with reservation expiry or reassignment. Retrying without limit is not a complete recovery strategy. The process needs a durable unresolved state, an age-based alert and a manual procedure that preserves the same identifiers and audit trail.

## Keep state transitions conditional

Represent the workflow as explicit states with allowed transitions, not a bag of booleans. A cancellation arriving while capture is in flight must be reconciled with the eventual capture outcome. A late success event must not blindly move an already compensated order back to fulfilled. Use version checks or transactional state transitions so two handlers cannot independently advance incompatible branches from the same prior state.

An illustrative state table could include reserved, payment uncertain, captured, shipment pending, compensation pending, completed and manually reviewed. Each row should name what the user sees and which actions remain allowed. Some transitions require more than one local record; update those records transactionally within their owning service. Publish resulting events through an outbox or equivalent mechanism so committed state changes are not lost between a database write and message publication.

Competing sagas also interact through shared resources. Two orders can each be internally well orchestrated and still oversell the same stock if inventory reservation lacks an invariant. The inventory service needs its own atomic reservation rule and expiry policy. A saga's observability does not supply isolation between sagas. This is why local constraints and service boundaries matter as much as the orchestration graph.

## A deterministic failure-injection lab

Build fake inventory, payment and shipment endpoints with a durable operation log. Use one stable order identifier and separate stable identifiers for each forward action and compensation. The fake payment endpoint should be able to accept a capture but drop its response. The fake shipment endpoint should be able to reject a request permanently. The fake refund endpoint should be able to return pending before later confirming success.

Run the happy path first and assert the expected final state. Then inject the lost capture response and restart the orchestrator before it records the result. Recovery should discover or safely retry the original payment, not create another one. Next reject shipment after capture and verify that the order remains compensation pending until both the refund and inventory release have reached their required outcomes. Deliver each success notification twice and in a different order to test idempotency and stale-event handling.

Finally, stop the compensation worker and advance the test clock past the configured operational deadline. Verify that an alert and a review task contain the order, payment, inventory and shipment identifiers and the last known facts. Resume the worker and ensure that automated recovery does not conflict with a human action taken in the meantime. A manual resolution should itself be a recorded state transition, not an untracked database edit.

## Choose orchestration by visibility and change needs

Choreography can work when reactions are independent and the event contracts are stable. It still creates semantic coupling through those events. Orchestration makes the process definition and pending decisions explicit, but the coordinator must not absorb every domain rule. Inventory owns reservation correctness; payments owns payment interpretation; the orchestrator owns the progression and recovery policy across those boundaries.

A durable workflow platform can provide histories, timers and retry machinery, but it does not design compensation or guarantee that the business will make progress. A small explicit state machine can also be appropriate when its persistence, recovery and operational needs are manageable. Choose based on process lifetime, event volume, failure branches, team ownership and the cost of operating the chosen system. Avoid declaring either approach universally modern or obsolete.

The acceptance worksheet should include completed orders, failed orders, unknown outcomes, pending compensations and oldest unresolved age. Do not improve the completion percentage by excluding difficult cases from the denominator. For the hypothetical 120-unit order, the exit criterion is agreement between the local state and the confirmed external obligations, including any remaining refund or fulfillment task. This is a more honest measure of success than a workflow engine reporting that its final activity returned.

### Figure methodology

Synthetic order value is 120 currency units. Net captured amount = confirmed captures minus confirmed refunds. A pending refund is not subtracted until confirmed. Fees, settlement timing, partial refunds and exchange rates are excluded; this is not customer evidence.

| Worked observation | currency units net captured |
| --- | ---: |
| Inventory reserved | 0 |
| Payment captured | 120 |
| Refund pending | 120 |
| Refund confirmed | 0 |

## Primary references and further study

- [AWS: saga orchestration pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html)
- [Microsoft: compensating transaction pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction)
- [Stripe: idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [AWS: transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)
