---
title: "Architecture Diagrams That Communicate: The C4 Model and Diagrams-as-Code"
description: "Most architecture diagrams fail as communication — mixed abstraction levels, undefined arrows, and instant staleness. How C4's zoom levels help, the notation rules that matter most, diagrams as code to limit drift, and what diagrams still can't do."
date: 2027-06-14
tags: ["Architecture", "Documentation", "Engineering Practice", "Developer Experience"]
format: article
---

Ask three engineers for "the architecture diagram" and you will probably get three kinds of failure:

- **The everything-diagram:** forty boxes covering Kubernetes pods, business capabilities and a payment vendor, at four levels of detail at once. Its author can read it for about a week.
- **The marketing diagram:** clouds and arrows vague enough to be true of any implementation.
- **The fossil:** accurate in 2022, and still handed to every new joiner today.

They share one cause: nobody agreed what level the picture speaks at, what a box means, or what an arrow claims. The C4 model supplies those agreements, and they are worth adopting even if you never draw its exact diagrams.

## The core idea: maps at declared zoom levels

A country map and a street map answer different questions, and mixing their scales helps nobody. C4 applies the same idea to software, with four levels that each serve one audience:

- **Context (level 1):** your system as one box among the people and external systems it serves and depends on. It suits executives, new joiners and any conversation that starts with "what does this thing do?" Start here when readers do not yet share a clear view of the system boundary.
- **Container (level 2):** the running pieces of the system and the protocols between them. In C4 a container is an application or data store, such as an API service, a single-page app or a database schema, and not specifically a Docker container. Use it for architecture reviews, threat modeling and onboarding engineers.
- **Component (level 3):** the major structural pieces inside one container, and what each is responsible for.
- **Code (level 4):** classes and interfaces. C4 itself advises skipping this level most of the time, because an IDE can generate it on demand and hand-drawn versions drift quickly.

Each diagram states its level, keeps to it, and links down to the next one. Readers can stop as soon as their question is answered.

## The notation rules that matter most

C4 has few notation rules, and they are the ones whose absence breaks diagrams:

- **Every box carries a name, a type and a one-line responsibility.** A box labeled only "Orders" forces every reader to guess. "Orders API, Java/Spring, owns order lifecycle and pricing" answers the question.
- **Every arrow has one direction and a label for intent and protocol.** A bare line between Orders and Payments claims nothing. "Submits charge request, HTTPS/REST" is a statement someone can verify or dispute.
- **There is always a legend.** Say what your colors and shapes mean, because a convention that is obvious to you is a puzzle to the reader.
- **Boundaries are drawn explicitly.** Enclose each system, trust zone and team. If a boundary on the diagram does not match who really owns the parts, that is a finding to follow up.

- **Every box carries name, type, and a one-line responsibility:** The box labeled only "Orders" forces every reader to guess; "Orders API — Java/Spring — owns order lifecycle and pricing" answers the question the diagram exists for.
- **Every arrow is labeled with intent and protocol, and has one direction:** The naked line between Orders and Payments claims nothing — "submits charge request — HTTPS/REST" is an architectural statement someone can verify or dispute; unlabeled bidirectional arrows are the diagram equivalent of the undefined API.
- **A legend, always:** Your colors and shapes mean something — say what, because conventions you consider obvious are the reader's ambiguity.
- **Honest boundaries:** The system/trust/team boundaries drawn as explicit enclosures — which is where diagrams earn their architecture-governance keep: the boundary on the diagram that doesn't match the ownership reality from Conway practice is a finding, not a style choice.

## Diagrams as code: a partial answer to drift

Diagrams go stale because updating them is a separate chore. One answer is to define them in text and version them with the system they describe. Three common tools:

- **Structurizr DSL**, the C4-native option. You define the model once (systems, containers, relationships) and derive every level from it, so the views stay consistent with each other.
- **Mermaid's C4 syntax**, which some repository hosts render in place. Check the host's Mermaid version and supported diagram types first.
- **PlantUML's C4 library**, a mature option if you already use PlantUML.

Text-based diagrams can be reviewed in the same pull request as the change they describe, and `git blame` shows when and why a picture changed.

There are two limits:

- **Layout control is coarse.** For an executive-facing context diagram, a hand-polished version may still be worth the effort.
- **Text does not prevent drift.** A diagram can still claim something the deployment no longer does. Only comparing it with reality fixes that, through periodic review or by generating container-level views from deployment metadata and a service catalog.

## What diagrams can and cannot do

**Static structure is only one view.** The C4 levels show what exists and what talks to what. Incident reviews and design debates often turn on sequence instead: what happens, in order, when a payment fails halfway through? Use sequence diagrams or C4's supplementary dynamic and deployment diagrams for the critical flows, such as a multi-step order or a failover.

**A diagram shows decisions without explaining them.** The reasons belong in architecture decision records. Link the two, so that the Payments box points to the record that chose the provider.

AI assistants can draft C4 DSL from a codebase or a description, which saves typing. Someone still has to check that the model matches reality and decide what is worth showing.

A sensible way to start:

1. Draw one context diagram per system, and container diagrams for the systems under active change.
2. Keep them in the repository as text.
3. Review them in the pull requests that change what they claim.
4. Schedule a quarterly comparison with the running system.

That gives architecture conversations a shared picture whose claims are specific enough to be checked, and corrected when they are wrong.

## Begin with the decision the reader must make

For a fictional document-processing system, an operations engineer needs to know which component owns a failed conversion and where accepted work is retained. A security reviewer needs to know where an untrusted upload crosses into a privileged processing environment. A product colleague needs to know which external system receives the completed result. These are related questions, but one dense diagram is unlikely to answer all three clearly.

Write the audience and question above the diagram. Then choose the smallest view that can answer it. A context view can show the user, the document system, and the external archive without exposing process internals. A container view can show the web application, worker, metadata store, and object storage. A deployment view can explain the actual runtime placement and isolation of those containers.

A C4 container is an application or data store, not necessarily a Docker container or an independently deployed microservice. A database schema or object bucket may appear at that level because it carries an architectural responsibility. Avoid translating every infrastructure object mechanically into a C4 box. The model should explain the system's structure, not reproduce a cloud console inventory.

## Give relationships a contract

For the upload path, an arrow labeled “uploads document over HTTPS” tells the reader more than “uses.” The worker's relationship to object storage should distinguish reading the original from writing the converted output. If an arrow crosses a trust boundary, record the authentication and authorization responsibility in supporting text rather than assuming encryption alone establishes trust.

A structural arrow does not specify exact runtime order. The worker might receive a queue message before the file is accessible if the producer's write protocol is flawed. A separate dynamic view or short sequence description should show the durable acceptance point, queue publication, processing, and acknowledgment. Link that flow to the same named elements so readers do not have to translate between incompatible diagrams.

Distinguish an intended design from an observed deployment. A proposed component should be marked as proposed with a relevant decision record. A retired relationship should not remain visually indistinguishable from an active one. Version control preserves history, so the current view need not carry every former architecture at once.

## A hypothetical diagram review scorecard

Suppose a team reviews twelve relationships in its container model. Seven are supported by current code or deployment evidence, three are obsolete, and two lack a clear owner or explanation. The chart shows those counts. The verified fraction is 7/12, approximately 58.3%, under this team's explicit review rule. This is an invented audit exercise, not a claim about typical diagram quality.

The remaining five relationships deserve different actions. Obsolete ones should be removed or marked historical after confirmation. Unclear ones require investigation, not automatic deletion. A relationship can be real but poorly understood, and deleting it from the picture does not remove the dependency from the system.

Keep the evidence lightweight: a route registration, a configuration entry, a service catalog record, a database permission, or a trace showing the actual interaction. Different sources establish different facts. A runtime trace can show that a call occurred, while configuration may show a possible path that was not exercised during the sample. Neither alone proves complete coverage.

## Model once, then curate the views

A text-based model can keep names and relationships consistent across multiple views. That helps when a system changes ownership or a service is renamed. It does not make every generated view useful automatically. Select the elements relevant to the question and keep a readable layout; a complete model can still produce an unreadable picture.

Review generated output as well as source text. A one-line DSL change may create overlapping labels, a misleading arrow direction, or a diagram too wide to read on a normal screen. Include the rendered preview in the review workflow and provide an accessible text explanation of the important relationships. Color should reinforce meaning rather than carry it alone.

If the model is derived from deployment metadata, state what the metadata cannot reveal. It may identify network endpoints and ownership labels but not business purpose, transaction semantics, or a manual recovery dependency. A generated edge is evidence to interpret, not a complete architectural explanation. Keep human-authored responsibilities and decisions where automation cannot infer them reliably.

## A practical documentation exercise

Choose one system currently being changed. Create a context view with a clear system boundary and only directly relevant people and external systems. Ask a colleague unfamiliar with the implementation to explain the system's purpose using the picture. Record ambiguity in names and relationships rather than defending the original drawing.

Next create a container view for one critical journey. Label each element with its responsibility and technology where useful. Add protocols and direction to relationships, then trace one successful request and one failure. If the failure path cannot be explained, add a separate dynamic view rather than crowding the structural view with every possible sequence.

Finally, compare the diagram with the deployed environment and code. Check a sample of dependencies, including one security boundary and one storage relationship. Record the review date and owner. Make diagram updates part of changes that alter those claims, while allowing small implementation changes to proceed without unnecessary documentation work.

## Know what a diagram cannot prove

A box labeled “replicated database” does not establish recovery objectives, consistency, or restore capability. A line labeled “authenticated HTTPS” does not prove correct authorization. A boundary labeled “team-owned” does not prove that an on-call rotation exists. Link the diagram to the tests, runbooks, and ownership records that support these claims.

The useful outcome is a shared vocabulary and a navigable explanation of responsibilities. Readers should be able to move from the overview to a decision, interface, or operational procedure without guessing where detail lives. That makes the diagram an entry point into accurate documentation rather than a decorative image attached to it.

## Further reading and source boundaries

- [Simon Brown: C4 diagram types](https://c4model.com/diagrams)
- [C4: container diagrams](https://c4model.com/diagrams/container)
- [C4: notation and review guidance](https://c4model.com/diagrams/notation)
- [Michael Nygard: architecture decision records](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
