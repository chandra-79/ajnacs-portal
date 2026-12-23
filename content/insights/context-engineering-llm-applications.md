---
title: "Context Engineering: Designing the Information an LLM Receives"
description: "How to choose what an LLM sees on each call: instructions, retrieved evidence, history and tool results, with a token budget, memory rules and tests."
date: 2027-09-03
tags: ["AI Adoption", "LLM", "Enterprise AI", "Architecture", "AI & MLOps"]
format: article
---

How you word a prompt still matters, but in a real product the prompt is a small part of what the model reads. Each call can also carry conversation history, retrieved documents, tool definitions, tool results, user data and examples.

Someone has to decide what goes in, in what form, in what order and within what limit. That work is called **context engineering**, and it can affect the result as much as the choice of model.

## Treat the context window as a workspace, not a transcript

It is natural to think of a call as a conversation: everything said so far, plus the new question. A more useful picture is a small desk. For each step, you put on it only what that step needs. There are three reasons to keep it tidy.

**Models do not use every part of a long input equally well.** The *Lost in the Middle* study found that the models it tested did worse when the key fact sat in the middle of a long input. Newer models may behave differently, so test yours. A large window lets you send more, but it does not make everything you send useful.

**You pay for what you send.** Input size affects price and response time. If every turn resends the whole conversation, the total grows with roughly the square of the number of turns. Put stable content first and changing content last, so that prompt caching can reuse the beginning.

**The model may trust whatever is there.** If evidence is missing, it can fall back on what it learned in training. If a retrieved document contains a hidden instruction, it may follow it. Choosing the input is therefore a safety job as well as a quality job.

## Decide what to include, and in what shape

Four habits matter most.

**Select instead of accumulating.** Document retrieval is one way to select. Others are just as useful:

- keep only the most recent turns in full, and summarize the older ones
- shorten tool results and offer more on request, for example "4,000 rows found; here are the first 20 and the totals"
- give each step of an agent only the material for that step

The pattern to avoid is a context that only grows. After an hour it is full of old tool output and abandoned ideas, and quality slips. Plan when to prune, summarize and start fresh.

**Label the parts.** Mark which text is instruction, which is data and which is an example. Attach a source, date and trust level to retrieved passages, so the model can cite them and you can audit them. Use tables or JSON for structured facts.

Keep instructions separate from data as far as you can. Labels help, but they are not a security boundary: they do not stop prompt injection the way parameterized queries stop SQL injection.

**Set a budget and test the order.** Give each section a token limit and a rule for what to drop first. For example: 1,000 for instructions, 2,000 for tools, 6,000 for retrieved passages and 4,000 for history, summarized after ten turns. Then test where the task and the evidence work best with your model.

**Treat memory as stored data.** An assistant that remembers preferences or progress between sessions needs a store and rules for reading from it, not an ever longer transcript. Ask the usual questions about data. How fresh is it? What happens when the user changes their mind? Where did it come from? How is it deleted?

## Making it an engineering practice

Three practices turn this from guesswork into engineering.

**Record what the model saw.** You cannot explain an answer without knowing its input. Log the assembled context, or the recipe and source IDs if the content is sensitive. Track tokens by section to see where the budget goes.

**Test context changes like code changes.** Measure retrieval and generation separately. When an answer is wrong, ask whether the fact was missing from the context or present and overlooked. The two problems have different fixes.

**Remove things and measure.** Take out one section, run the evaluation and compare. If nothing changes, leave it out. This is one of the cheapest experiments available, and it often shows that some carefully written section does nothing.

Models get replaced, sometimes several times a year. Your retrieval, memory rules, assembly code and test set carry over from one to the next, so time spent on them keeps its value.

## Audit one real request this week

You can learn a lot from a single call. Pick a typical request from your own product and print everything the model received. Then go through it:

1. **Count tokens by section.** Instructions, tools, retrieved text, history and the user's message each get a number. The largest is often not the one you expected.
2. **Mark what the answer used.** Highlight the sentences that a good answer needs. If they are a small fraction of the total, selection is your first job.
3. **Look for duplicates.** The same policy may appear in the instructions, in a retrieved passage and in an earlier reply.
4. **Look for contradictions.** An old rule and a new one in the same context leave the model to choose.
5. **Find the oldest item.** Ask why it is still there.
6. **Check what moves.** A timestamp or a random ID near the top changes the beginning of every request, and that can prevent the cache from being reused.
7. **Read it as an outsider.** If a colleague could not answer the question from this text alone, the model is relying on guesswork.

Repeat the exercise with a request that went wrong and compare the two. Fix one thing, run your test set and keep the change only if the result improves.

## A context budget with an actual denominator

Start with the task boundary. A support assistant answering one question about an order does not need the entire customer's account history, every policy document and every available tool. It needs the authorized order facts, the applicable policy version and enough conversation state to understand the request. More material may help some questions, but inclusion should have a reason that can be tested.

For a hypothetical assistant, reserve 2,000 tokens for instructions, 2,000 for tool definitions, 6,000 for retrieved evidence and 2,000 for selected history. That is a 12,000-token input budget. Reserve a further 2,000 tokens for output, giving a planned 14,000-token combined requirement before any provider-specific overhead. Whether the model supports that request depends on its documented context and output limits; do not assume all advertised context can be consumed by input.

The chart shows the four input allocations. Retrieval consumes 6,000/12,000, or 50%, while each other section consumes approximately 16.7%. These are planning allocations, not a measured optimum. Tokenization differs across models, languages and content types, so count with the relevant tokenizer when available and maintain a margin. A character estimate can be useful during drafting but should not be the final request-size enforcement.

At 100 calls with all four allocations filled, the application sends 1.2 million input tokens. That is an accounting total, not a price quote: caching, provider billing rules, output tokens and serving architecture affect cost. If conversation history grows by 500 tokens on every call, the added history across 100 calls is 500 × (1 + 2 + ... + 100), or 2,525,000 tokens. This simple arithmetic explains why unbounded accumulation becomes expensive without asserting that every real conversation follows that growth pattern.

## Decide what happens when evidence does not fit

A budget is incomplete without an overflow policy. Truncating the final assembled string can remove a policy exception or cut a tool result in the middle of a record. Instead, select complete evidence units before serialization. Keep document identifiers, effective dates and passage boundaries together. If a document is too large, retrieve a smaller relevant section or return a controlled request for narrower scope.

Suppose an answer depends on a policy rule and its exception. A relevance scorer might rank the general rule highly while omitting the exception because it uses different wording. Evaluation therefore needs cases where the correct answer requires multiple passages, including apparently contradictory ones. Treat unresolved contradiction as a reason to show uncertainty or seek clarification, not a reason to average the text into a confident answer.

The assembly pipeline also needs an access-control boundary. Filtering documents before retrieval and checking their authorization again before exposure protects against stale indexes and incorrectly cached results. A shared cache must include the access scope in its key or contain only content safe for every user of that cache. Token savings do not justify exposing another tenant's evidence.

## Memory is an update process

A stored preference such as a preferred language can remain useful across tasks; a temporary instruction such as "use the staging environment for this test" can become dangerous if preserved as a permanent preference. Define memory categories with separate expiry and confirmation rules. Save the source of a remembered fact and permit correction without requiring users to find an invisible historical transcript.

A summary is a lossy transformation. It can erase qualifications, turn a proposal into a decision or merge two people with similar names. For consequential state, store structured facts with explicit statuses such as proposed, approved, completed and revoked. A generated summary can help navigate those facts but should not replace the authoritative transaction record. This is especially important when an assistant resumes a task after a long interruption.

Deletion must reach derived representations. Removing an original document while leaving a searchable summary or embedding may preserve sensitive content. Inventory the stores used for retrieval, caches, summaries and evaluation examples. The right deletion process depends on the system and policy, but it should be designed before accumulating memory rather than inferred during a complaint.

## A practical ablation worksheet

Construct 40 synthetic support questions: ten single-document lookups, ten requiring an exception, ten involving changed policies and ten with insufficient evidence. Record the allowed documents and expected answer disposition for each. Use a fixed model configuration and compare full-context, selected-context and selected-context-with-summary variants. Randomize execution order when service load could affect timing.

For each case, record whether the necessary evidence was retrieved, whether it survived assembly, whether the answer used it correctly, input tokens and elapsed time. This separates three failures that an overall answer score would merge. A retrieval fix will not help if the relevant passage is subsequently evicted; a larger context window will not help if the source is outdated.

Ablate one section at a time. Remove history while preserving the current question, remove examples while preserving instructions, or reduce the retrieval allocation while keeping the ranking algorithm fixed. If a score changes on two of 40 cases, inspect those cases and repeat before making a broad claim. Small synthetic sets expose defects; they do not estimate production performance precisely.

For the worksheet's decision column, require an explanation tied to task behavior: "retain exception passages even when the token budget is tight" is more actionable than "use better context." Keep latency and quality separate until a product owner defines the acceptable tradeoff. A cheaper configuration that cannot answer a critical class of questions may need a routing rule rather than universal deployment.

## Release and incident investigation

Version the assembly recipe alongside the prompt and retrieval configuration. Record source identifiers and transformation versions so a bad answer can be reconstructed without storing unrestricted copies of every sensitive prompt. Access to detailed diagnostic traces should be narrower than access to aggregate metrics. Redaction itself should be tested because it can remove the clue required to understand an incident.

During a rollout, watch changes in abstentions, missing-evidence errors, context-limit rejections and answer quality by question type. A lower token count is useful only in conjunction with those outcomes. Keep a rollback recipe that restores the previous assembly behavior, not merely the previous model identifier. The context pipeline is a deployable dependency with its own failure modes, and treating it that way makes improvement measurable.

## Sources and further study

- [Anthropic — Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Liu et al. — Lost in the Middle](https://arxiv.org/abs/2307.03172)
- [OWASP — Prompt injection risks](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
