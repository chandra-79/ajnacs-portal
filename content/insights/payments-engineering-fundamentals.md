---
title: "Payments Engineering Fundamentals: Money Movement for Software Engineers"
description: "Model authorization, capture and reconciliation, with stable operation identifiers, ledger checks and explicit handling of unknown outcomes."
date: 2027-09-24
tags: ["Payments", "Programming", "Distributed Systems", "FinTech", "Architecture"]
format: article
---

In most systems, processing a message twice is a nuisance. In payments, it charges a customer twice. A stale number becomes a wrong balance, and an unhandled edge case can hold up someone's rent.

If you come from general backend work, you already have the right instincts: make operations safe to repeat, check one system against another, and record when things really happened. This article adds the parts that are specific to money.

## An authorization is not money

A card payment moves through several stages, and each has its own meaning:

- **Authorization.** The customer's bank approves the amount and holds it. No money has moved. How long the hold lasts depends on the payment method and the type of transaction.
- **Capture.** You ask for the held money. Because this is a separate step, a shop can authorize when the order is placed and capture when it ships.
- **Settlement.** The money moves between banks, usually in batches and on banking days. Until then it is pending.
- **Refund.** This is a new movement of money that refers to the original payment. It does not undo it. Refunds can be partial or repeated, and they may have a time limit.
- **Dispute, or chargeback.** The customer's bank reverses the payment and asks for evidence by a deadline. Your records are your defense.

So **store the real state, not a flag called `paid`.** Names such as `requires_capture`, `pending_settlement` and `disputed` describe what happened. A yes-or-no field cannot, and sooner or later someone will need to know exactly what happened.

Two rules apply everywhere:

- **Make every request safe to repeat.** Send a stable key with each operation that moves money, and use the same key when you retry. Check how long your provider remembers keys, and use reconciliation to catch what the keys miss.
- **Use exact amounts with a currency.** Never store money as a floating-point number. Many payment APIs count in the smallest unit, such as cents, but some currencies have no smaller unit and a few have three decimal places. When you convert between currencies, record the rate and the time.

## Keep a ledger, and check it every day

The center of a serious payments system is not the connection to the provider. It is the **ledger**: a record of every movement of money, in which each entry has two equal sides, a debit and a credit.

You only ever add to it. A mistake is corrected with a new entry, never by editing an old one. Balances are calculated from the entries, and any stored balance is checked against them.

Every day, compare three things: your ledger, the provider's report and the bank's settlement file. Give each difference an owner. This is where hidden problems surface, such as a payment that was captured but never settled, a refund that bounced or a fee nobody expected.

Some companies treat the provider's dashboard as their books. That works until they add a second provider, move to a new one or face an audit.

**Failures come in three kinds**, and each needs its own response:

- **Hard declines**, such as a stolen card or a closed account. Do not retry. Repeated attempts can lead to extra fees or penalties from the card networks.
- **Soft declines**, such as insufficient funds. A later retry may work. Follow your provider's current guidance on timing and limits.
- **Unknown outcomes**, such as a timeout during capture. The charge may or may not have happened. Look up the status or retry with the same key. Never assume that a timeout means no charge.

## Compliance shapes the design

Two outside requirements influence almost every design.

**Card data rules.** PCI DSS is the security standard for systems that store, process or transmit card data. The usual approach is to keep card numbers away from your servers. The provider's hosted form collects them, and you receive a token. This reduces what you have to protect, but some responsibilities remain, so confirm which ones apply to your setup.

**Local rules and payment methods.** Authentication, settlement times, disputes and refunds differ by method and country. A bank transfer does not behave like a card payment, so do not force it into the same states. Confirm the details with your provider and your compliance specialists.

Most teams should use an established provider for the connection to the banks and card networks. The ledger, the states and the reconciliation describe how *your* business handles money, and those are worth building with care.

Payments has a reputation for being hard. Much of the difficulty comes from shortcuts that other systems tolerate and money does not. The sections below work through the parts that most often go wrong.

## Separate provider state from the business ledger

A payment provider's object state, an order's fulfillment state and an accounting entry answer different questions. An order can be fulfilled before settlement, a payment can be captured but later disputed, and a refund can remain pending. Store stable references between these records rather than compressing them into one `paid` boolean. The application should explain which state it knows and which it is still reconciling.

Authorization windows and capture capabilities vary by payment method, network and transaction type. Use the provider's documented expiration metadata where available and model what happens if fulfillment occurs too late. A cancellation request may not release the customer's visible hold immediately. Do not promise a universal hold duration or instant reversal in customer-facing copy.

### A hypothetical settlement reconciliation

Suppose a batch contains gross captured payments of 10,000 currency units, refunds of 500 and processor fees of 300, with no other adjustments. The expected net settlement is 10,000−500−300=9,200. The chart displays the gross amount, refunds, fees and expected net as distinct quantities. The bars are not additive because the net is calculated from the other three.

These invented amounts illustrate reconciliation, not an accounting policy or real processor fee schedule. A production batch may include reserves, disputes, currency conversion, prior-period adjustments and timing differences. Reconcile using provider transaction and balance references, not only an aggregate total. Two errors of equal and opposite value can cancel in the total while leaving individual customers wrong.

Store money in an exact representation with explicit currency and the provider's required amount convention. Many APIs use integer minor units, but currencies and operations have special rules. Internal ledgers can use a suitable fixed-precision decimal representation when the accounting model requires it. Avoid binary floating-point arithmetic for amounts, and define rounding at each conversion or allocation boundary.

## Idempotency covers a logical operation

Generate an operation identifier before making a money-moving request and persist it with the intended parameters. Retries of the same logical request must reuse that identifier. A new refund is a different operation from retrying the previous refund, even if the amounts happen to match. Document the provider's key scope, retention and parameter-mismatch behavior.

A timeout means the outcome is uncertain, not necessarily failed. Retrieve the provider object or reconcile through its supported mechanism before creating another logical operation. If the original request eventually succeeds, the application must converge on that state. Keep the user informed with a pending status rather than presenting a definitive failure that encourages repeated checkout attempts.

The local database transaction and the provider API call are not one atomic transaction. A durable intent record and a worker/outbox pattern can make the workflow recoverable, but the worker still needs idempotent external requests and reconciliation. Do not hold a long database transaction open across a remote payment call and assume that rollback can undo the provider's action.

## Webhooks are notifications that require validation

Verify webhook signatures using the documented raw-body procedure and keep signing secrets separate from public identifiers. Deduplicate events and make handling safe under repeated delivery. Do not assume webhook order matches business event order or that every delivery succeeds on the first attempt. Fetch authoritative object state when needed and use version/state-transition rules that avoid reverting a newer state.

Acknowledge only according to a durable processing design. One option is to validate and persist the event quickly, then process it asynchronously with retries and a visible dead-letter path. The correct choice depends on the provider's timing requirements and the application's guarantees. A successful HTTP response that precedes any durable record can lose work during a process crash.

Keep webhook delivery health separate from reconciliation. A scheduled reconciliation can discover events missed because of a configuration error, expired endpoint or code defect. It should compare expected local state with provider records and produce actionable exceptions with owners. The ledger must not depend solely on every notification arriving perfectly.

## Ledger invariants and corrections

A double-entry ledger can represent balanced movements, but the account structure, posting rules and recognition policy need accounting expertise appropriate to the product. Enforce balanced postings within each currency and prevent duplicate operation posting. Materialized balances can be useful for performance if they are derived and reconciled against the authoritative entries; mutable caches are not inherently forbidden, but they must not silently replace the audit trail.

Corrections should retain provenance. Reverse or adjust an erroneous posting according to the ledger design rather than editing history without evidence. Record the reason, authorizing workflow and links to the original event. Restrict manual repair permissions and make the repair itself auditable. A powerful administrative interface can create more financial risk than a rare API failure if it bypasses invariants.

### A failure-oriented integration lab

Use the provider's test environment and documented test fixtures. Exercise a successful authorization/capture, an expired authorization, a partial refund, a duplicate request, a delayed webhook and a timeout after a possible commit. Verify that each logical operation appears once in the local records and that uncertain states eventually reconcile. Do not run invented live charges as a test of resilience.

Add a batch with a missing fee line and another with two offsetting transaction errors. The reconciliation should detect both the aggregate mismatch and the item-level mismatch. Test that operational alerts identify the affected payment reference without exposing card details or unnecessary personal data. Record the recovery procedure and expected operator decision for each scenario.

## Scope, access and customer communication

Hosted payment collection and tokenization can reduce exposure to raw card data, but they do not automatically remove all PCI DSS responsibilities. Follow the chosen integration's current requirements and obtain the appropriate assessment of scope. Keep secrets, webhook bodies and logs under controlled access, and avoid storing sensitive authentication data merely because a debugging tool makes it convenient.

Payment-method and jurisdiction requirements vary. Treat authentication, dispute deadlines, retry restrictions and residency obligations as current product-specific inputs rather than universal rules in a generic article. Decline codes also need the provider's documented handling; a label such as “soft” is not blanket permission to retry indefinitely.

A production handoff should include state transitions, idempotency rules, ledger invariants, reconciliation queries, exception owners and customer messages for pending outcomes. The system is ready when it can explain and recover from an uncertain transaction without duplicate effects or silent accounting drift.

### Figure methodology

Synthetic same-currency batch: 10,000 captured−500 refunds−300 fees = 9,200 expected net. Assumes no reserves, disputes, conversion or timing adjustments. Bars are components and a derived total, not additive observations or a provider fee quote.

| Worked observation | currency units |
| --- | ---: |
| Gross captures | 10000 |
| Refunds | 500 |
| Fees | 300 |
| Expected net | 9200 |

## Primary references and further study

- [Stripe authorization and capture](https://docs.stripe.com/payments/place-a-hold-on-a-payment-method)
- [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [Stripe webhook verification and delivery](https://docs.stripe.com/webhooks)
- [Stripe integration security and PCI responsibilities](https://docs.stripe.com/security/guide)
