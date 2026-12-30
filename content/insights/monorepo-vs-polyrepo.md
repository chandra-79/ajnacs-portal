---
title: "Monorepo vs Polyrepo: The Decision Is About Coordination, Not Git"
description: "One repository or many? How each choice affects shared changes, releases, access and tooling, with a worked example and a plan for trying it safely."
date: 2027-10-22
tags: ["Engineering Practice", "Developer Experience", "Engineering Leadership", "Platform Engineering"]
format: article
---

The argument about monorepos often sounds technical. Google has one, so it must scale. Git slows down on huge repositories, so it must not. But the real question is about people: **how do changes need to move between your teams?**

A repository boundary decides which changes can happen together, which versions can drift apart and whose build breaks when you change something. Start there, and the tools follow.

## What one repository gives you

The main strength of a single repository is that **one change can cover many projects.** You can rename a function in a shared library and update all forty places that use it, in one reviewed and tested commit. Nobody is left on the old version. Other benefits follow:

- **Shared versions, if you want them.** Every project can use the same version of an internal library.
- **Everything is visible.** One search covers all the code, so large cleanups become manageable.
- **One set of tools.** Build, style and dependency rules can be the same everywhere.

The costs come from the same source.

**Mistakes travel further.** If every project always uses the latest version of a library, a bad change by a team you have never met can break your build. You need small changes, fast and reliable tests, and a queue that checks each change before it is merged.

**You have to invest in tools.** Beyond a certain size, building and testing everything on every change takes too long. Tools such as Bazel, Nx and Turborepo work out what a change affects and build only that. You will also need rules about who reviews which folder. Google's setup works because Google pays a large team to maintain it. Ask what *yours* would need, and whether you will fund it.

## What many repositories give you

With many repositories, **each project moves at its own pace.** It has its own versions, releases and permissions, and other teams use it through published packages. Ordinary tools work without special setup. This suits projects that really are independent: separate products, open-source libraries, acquired companies, or code under different compliance rules.

The costs are the reverse of the monorepo's strengths, and they grow slowly:

- **Shared changes take a campaign.** A security fix in a common library needs forty updates in forty repositories, on forty schedules. The last few can take a very long time.
- **Versions drift.** Services meet in production in combinations that nobody has tested together.
- **Code is hard to find.** You may discover six different versions of the same date function.
- **Tools drift too.** Each repository's build and rules slowly become a little different.

You need tools here as well: a private package registry, a bot such as Renovate or Dependabot that opens update requests, shared templates that are kept up to date, and search across all repositories.

## How to choose

Ask where coordination hurts today.

**Many shared changes point toward one repository.** Your services share internal libraries, and cleanups regularly cross project lines. This is common in companies with one main product, and in frontend code, where the tools for medium-sized monorepos are good and easy to set up.

**Real independence points toward many.** Separate products, open-source projects and strict access rules all fit this pattern. Putting them together creates ties that nobody wanted.

**Size matters as well.** A five-person startup rarely needs twelve repositories. A very large company usually ends up with a mixture, whatever it planned.

For many organizations the middle is the best place to be: **a few larger repositories that follow product or platform lines**, such as one for the frontend and one for backend services, plus separate ones for projects that truly stand alone.

Whatever you choose, two rules help:

- **Follow the architecture, not this year's org chart.** Teams are reorganized often, and moving repositories is painful.
- **Pay for the upkeep.** One repository needs smart builds and a merge queue. Many repositories need update bots and shared templates. Most of the disappointment with either model comes from skipping that part.

## Look at your last twenty changes

Opinions about repositories are cheap, but your own history is evidence. Take the last twenty changes that needed work in more than one project, and note for each one:

- how many repositories and teams were involved
- how many days passed between the first and the last merge
- whether anything broke because two versions did not match
- whether the change could have waited behind a stable interface

Then take twenty changes that touched only one project. Ask what would have slowed them down in a shared repository, such as longer builds or more reviewers.

If the first list is full of long, painful updates to the same few projects, those projects probably belong together. Moving just them may be enough. If the first list is hard to fill, your projects are already independent, and a big move would solve a problem you do not have.

Repeat the exercise a year later. The answer can change as the company does.

## Source atomicity is not deployment atomicity

A single commit can change a library and every consumer in one repository. That establishes a consistent source revision, but it does not cause every running service to update at the same instant. Deployments may occur in different regions, fail partway through, or roll back independently. An API or schema change still needs a compatibility strategy whenever old and new binaries can coexist. Repository layout cannot remove that runtime fact.

For example, adding an optional response field may allow consumers to adopt it gradually. Removing a required field may need a staged migration even when all source changes are reviewed together. Write the supported producer-consumer combinations and test them. If the deployment system promises coordinated rollout, examine its failure behavior rather than assuming coordination is all-or-nothing. A partially completed release is precisely where the compatibility contract matters.

A monorepo also does not require every project to use one dependency version or release schedule. Those are policy and tooling choices. A polyrepo does not guarantee independent operation: services may share a database, a release train, or an undocumented protocol. Evaluate source topology, dependency management, and release coordination as separate design dimensions before choosing a label.

## Worked example: the cost of an internal library change

Consider a hypothetical library with twelve consumers. In a polyrepo workflow, each consumer update requires twenty minutes of active preparation and review coordination, giving 12 × 20 = 240 minutes. A shared-repository workflow requires ninety minutes to prepare and review one cross-project change, plus sixty minutes to investigate the affected test graph: 150 minutes in total. The chart compares 240 and 150 active minutes for this one change type.

The difference is ninety minutes, or 37.5% of the original active effort. It does not include elapsed waiting, deployment time, infrastructure costs, or the platform investment required to make the shared change trustworthy. It is invented arithmetic for evaluating a coordination pattern, not evidence that one topology is generally faster. A different workload with infrequent shared changes could favor the independent repositories.

To apply the worksheet, collect several actual cross-project changes. Record the number of consumers, active effort, waiting, compatibility work, and failed attempts. Include security updates and routine feature changes separately. If the shared library is used by external customers as well as internal services, its public compatibility obligations remain even when internal consumers move together.

## Build graphs are a maintained product

Selective builds require an accurate dependency graph. If a test reads a configuration file that is absent from the graph, an apparently unrelated change can affect its behavior without causing it to run. Generated sources, dynamic imports, and environment variables deserve particular attention. Define the inputs of build actions explicitly and verify that cached outputs correspond to those inputs.

Introduce affected-target testing incrementally. Compare selected runs with broader validation on a sample of changes, then investigate discrepancies. Do not interpret a green selective run as proof that unselected targets are unaffected unless the graph supports that conclusion. Keep a reliable escape hatch for full validation when a change touches build tooling or dependency discovery itself.

Assign ownership for graph maintenance, cache behavior, and failure diagnosis. A platform team may own the tooling while application teams own accurate dependency declarations. Document that split. Otherwise every incorrect graph edge becomes a dispute between teams, and the promised reduction in coordination turns into a new support queue.

## Access control and ownership require separate checks

Path-based review rules are not equivalent to confidentiality controls. A person who can clone a repository may be able to read paths they are not permitted to approve. If some source must be restricted to a smaller audience, verify the hosting system's actual authorization model. Sparse checkout reduces the working tree; it should not be treated as a security boundary that prevents access to other repository content.

Review ownership also needs a fallback. A required team that no longer exists can block changes indefinitely. A broad default owner can make every change depend on one overloaded group. Test representative changes against ownership rules and inspect who receives review requests. Keep emergency procedures auditable and scoped, rather than granting permanent bypass privileges to avoid occasional inconvenience.

In a polyrepo estate, inventory repository ownership and archival status. An abandoned repository can retain vulnerable dependencies, credentials, or automation permissions even when no team actively deploys it. Standard templates help with consistency, but existing repositories need an update path. A scaffold that is correct only on the day of creation is not a fleet maintenance strategy.

## Migration worksheet: preserve evidence and reversibility

Before moving code, record the reasons for the change and the workflows expected to improve. Inventory build commands, release pipelines, issue links, package names, permissions, and external integrations. Identify which consumers depend on repository URLs or generated artifact locations. A repository move can break automation that never appears in the application dependency graph.

Choose a pilot with representative coupling and manageable operational risk. Preserve history where useful, map old links to new locations when possible, and verify attribution and license notices. Run the old and new build paths against the same revision and compare artifacts or behavior using an appropriate method. Bit-for-bit equality may not hold for nondeterministic builds, so document the comparison limits rather than declaring unexplained differences harmless.

Plan how work continues during the transition. A long freeze may cost more than the migration benefit. A temporary mirror can help, but bidirectional changes require a clear source of truth and conflict policy. Decide when the old repository becomes read-only and who confirms that no active deployment still relies on it. Archive deliberately after the dependencies are checked.

## Evaluate the topology against actual change patterns

Review the pilot using the same workload definitions established at the start. Did cross-project changes become easier? Did isolated changes become slower? Did the review queue, cache support burden, or access administration grow? Ask maintainers and consumers separately; a topology can improve one group's work while moving costs to another.

Keep the decision record conditional. The right boundary for a small product may change after an acquisition or the creation of an externally supported library. Revisit when the coordination pattern changes materially, not whenever a fashionable tool appears. Repository topology is successful when it supports understandable ownership and dependable change. The number of repositories is a consequence of that design, not a maturity score.

## Sources and further reading

- [Bazel · Build systems](https://bazel.build/basics/build-systems)
- [Git · Sparse checkout](https://git-scm.com/docs/git-sparse-checkout)
- [DORA · Trunk-based development](https://dora.dev/capabilities/trunk-based-development/)
