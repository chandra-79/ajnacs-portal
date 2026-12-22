---
title: "From Notebook to Production: The Path ML Work Actually Needs"
description: "Notebooks support exploration; production reliability needs explicit execution, dependency and data contracts. How to extract proven code, make results reproducible, build the pipeline, and organize teams so work is not thrown over a wall."
date: 2027-06-23
tags: ["AI & MLOps", "Python", "Data Engineering", "Engineering Practice", "AI Adoption"]
format: article
---

Engineers and data scientists often disagree about notebooks, and both have a point. Engineers see hidden state, cells run out of order, noisy JSON diffs and copied code, and conclude that notebooks have no place near production. Data scientists see immediate feedback, inline charts and an explanation next to the code, and conclude that engineers do not understand the work.

The notebook is rarely the real problem. What is missing is **a designed path from exploration to production**. Without one, organizations either deploy the notebook, which brings the disorder of exploration into operations, or demand a rewrite from scratch, which arrives weeks late or never and adds bugs at each step.

## Extraction: move proven code out of the notebook

Treat the notebook as *the lab*, and add a deliberate extraction step once the work settles. Logic that has proven itself moves from cells into a **versioned package** of real modules with types and tests, and the notebook then *imports* it. Over time the notebook becomes a thin layer of orchestration and charts over library code. The handoff shrinks from "rewrite this analysis" to "review this pull request." Three habits support this:

- **Keep notebooks in git in a form that can be reviewed.** Pair them with scripts using a tool such as Jupytext, or at least strip the output with a hook. Nobody can usefully review a raw .ipynb diff.
- **Restart and run all cells in CI.** A notebook that only works in its author's kernel has a hidden-state bug, and this is the cheapest test that finds it.
- **Write down the promotion rule.** Code that runs on a schedule, feeds a decision or is imported twice has left exploration and belongs in the package.

## Four steps to reproducibility

Production ML needs *results that can be reconstructed*. There are four steps up from the notebook's defaults:

- **Environment:** use a lockfile. A notebook that runs on whatever was installed that day cannot be reproduced.
- **Data:** use versioned, immutable snapshots or tables that support time travel. Rerunning March's query against a table that keeps changing gives you different data. Record exactly which data trained each model; governance reviews increasingly ask for it.
- **Experiments:** log parameters, metrics and artifacts for every run, so that two runs can be compared and a result can be cited.
- **Pipeline:** express the settled workflow as testable steps (ingest, features, train, evaluate, register) in an orchestrator, with the period as a parameter. Retraining then becomes a scheduled, monitored job that is safe to rerun, instead of someone rerunning a notebook when metrics drift.

At that last step a model needs the same operational care as any service, plus one thing more:

- **Evaluation gates** before promotion.
- **A model registry** that stores versioned artifacts and their promotion stage.
- **Progressive delivery:** send the model a small share of traffic, watch the guardrail metrics, and roll back by pointing to the previous version.
- **Monitoring of prediction quality and input drift**, not just latency. A model can return successful responses while its predictions get steadily worse on inputs it was not trained for.

## Organize for it: templates instead of handoffs

The technical path fails if the organization works against it. A common mistake is having data scientists produce notebooks and a separate engineering team turn them into production code. Work queues between the two, context is lost at the handoff, and each side ends up frustrated with the other. Three alternatives work better:

- **An ML platform team that provides templates.** The notebook, package, pipeline scaffold, tracking and deployment target arrive already connected, so doing it properly takes less effort than improvising.
- **Engineers embedded in the ML team.** Extraction happens by pairing, and knowledge moves in both directions.
- **A review gate at promotion, not at exploration.** Exploration keeps a light process along with its privacy, access and data-handling controls. Engineering standards apply to the pull request that moves logic into the package, where they are cheap to meet.

AI assistants can now draft much of the extraction, the test scaffolding and the documentation, which lowers the cost of promotion. Check a generated refactor like any other: run the tests that captured the notebook's behavior before the change. The aim is a production tier where every model traces back to versioned code, versioned data and a tracked run.

## Define what must remain reproducible

A useful promotion review begins with a narrower question than whether another engineer can rerun the notebook. Which output must be reconstructed, from which inputs, at which point in time, and within what numerical tolerance? A deterministic tabular transformation may support exact comparisons. A distributed training run can vary because of hardware kernels, parallel execution and random sampling even with a recorded seed. Document that distinction rather than promising bit-for-bit reproduction of every model artifact.

For a hypothetical weekly churn model, keep the training cutoff, label-observation window, feature-definition version and source snapshot identifiers. The label might mean a subscription has remained inactive for 30 days, so the most recent 30 days cannot supply mature labels. A notebook that joins today's customer attributes to last year's outcomes can leak future information without any suspicious code. Time-aware reconstruction is part of the data contract, not an optional cleanup after deployment.

The production package should expose small functions with explicit inputs and outputs. A feature builder should receive a table and a cutoff time instead of reading whichever global dataframe happens to exist. A training function should return an artifact reference and metrics instead of silently overwriting a file in the notebook directory. The notebook can still visualize distributions and inspect individual mistakes; those exploratory conveniences do not need to become production interfaces.

## Worked example: count recoverable runs

Imagine a rehearsal containing 24 independent training runs prepared from synthetic data. Before extraction, 18 complete from a clean environment and 14 also reproduce the expected evaluation result within a declared tolerance. After packaging the transformations and recording input snapshots, 23 complete and 22 reproduce the result. The accompanying chart shows those four counts, with the same denominator of 24 for each configuration.

Completion improves from 18/24, or 75%, to 23/24, approximately 95.8%. Reproduction improves from 14/24, approximately 58.3%, to 22/24, approximately 91.7%. The completed-but-not-reproduced cases remain failures against the stronger requirement. These are invented rehearsal outcomes, not a claim about the typical benefit of packaging notebooks. The test would also need independent repetitions and representative environments before supporting a broader reliability conclusion.

Classify the original ten reproduction failures. Some might be missing data snapshots, others undeclared dependencies or stochastic variation outside the chosen tolerance. Fixing all ten with one large refactor obscures which control mattered. An incremental migration preserves a clearer audit trail and makes the intervention easier to reverse if behavior changes unexpectedly.

## Build a promotion manifest

The manifest can be a small checked-in document or a machine-readable artifact. It should identify source commit, environment lock, input snapshot, feature definitions, training parameters, random seeds, evaluation dataset and model artifact digest. Add the intended prediction population and excluded uses. A model trained for an existing customer cohort should not silently become a decision system for applicants with a different distribution.

Access control and retention apply to this manifest and its artifacts. Reproducibility does not justify keeping personal records indefinitely. If data must be deleted, record what can no longer be reconstructed and what evidence remains lawful and useful. For many pipelines, aggregate validation reports and artifact hashes can survive longer than individual training records. The appropriate retention decision belongs to the organization's data policies and applicable requirements.

Promotion is a transaction with multiple resources: model, preprocessing code, feature schema and serving configuration. Rolling back only model weights can leave the previous model paired with incompatible features. Package or version the compatible set, test both directions of the transition, and keep a known-good inference sample. A registry entry is an index of artifacts; its existence does not prove that the artifacts can serve traffic together.

## Failure modes worth rehearsing

A successful notebook can still fail operationally when its scheduled identity lacks access that its author had. Test using the same restricted identity as the production job. Credentials should come from the approved runtime mechanism, not output cells or copied environment files. Remove sensitive notebook output before sharing, and check that a failed execution does not publish partially transformed data.

A second failure appears on rerun. If a task appends predictions every time it executes, retrying after an interruption can duplicate results. Define an idempotency key such as dataset version plus model version plus scoring period. Commit outputs only when their associated validation succeeds. A unique key is not enough if two concurrent writers can both pass a check before inserting; enforce the rule in the storage transaction where possible.

A third failure involves mutable dependencies. An unpinned package or remote data URL may change between exploration and promotion. Capture dependencies deliberately, but do not confuse a lockfile with a permanent security approval. Rebuild and test updates in a controlled process. Record both the version used for historical reconstruction and the supported version used for future runs.

## Practical exercise: extract one transformation

Choose a notebook with a train/test split and a normalization step. Copy it into a disposable example using synthetic data. First restart the kernel and execute all cells in order with errors treated as failures. Save the resulting metrics and intermediate feature columns. This is a characterization test, not evidence that the model is useful.

Move normalization into a pipeline fitted on training data only. Apply the fitted transformation to the test set. Add one test proving that changing test-set values does not change the learned training statistics. This targets leakage directly, whereas a test that only asserts the output shape could pass despite the mistake. Run the notebook again by importing the package function and compare results with the intended baseline.

Finally, remove access to the author's home directory and run the job in a clean temporary workspace. Intentionally omit one required input and check the failure message. The exercise is complete when another person can identify the missing dependency, reconstruct a successful run and explain the acceptance rule without asking the notebook author which cells to skip. That is a concrete handoff criterion and a reasonable starting point for a larger production pipeline.

## Sources and further study

- [Jupyter NBClient — Executing notebooks](https://nbclient.readthedocs.io/en/latest/client.html)
- [scikit-learn — Common pitfalls and data leakage](https://scikit-learn.org/stable/common_pitfalls.html)
- [Breck et al. — The ML Test Score](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/)
