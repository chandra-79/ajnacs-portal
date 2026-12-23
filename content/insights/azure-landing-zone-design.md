---
title: "Azure Landing Zone Design: What the Microsoft Docs Don't Tell You"
description: "The Cloud Adoption Framework gives you a solid pattern for Azure landing zones. Here's what the implementation actually looks like — and where the framework falls short in practice."
date: 2027-08-25
tags: ["Cloud Architecture", "Governance", "DevSecOps"]
format: article
---

Microsoft's Cloud Adoption Framework gives you a well-reasoned pattern for organizing Azure subscriptions, management groups and policies. Organizations that follow it usually start with clearer ownership and have fewer networking and policy changes to undo later.

It is harder to find advice on the rest: the friction between teams, the order to do things in, and the decisions the framework leaves open for you to make.

## The core pattern (and why it holds up)

The framework uses a tree of management groups to separate concerns:

- **Platform** holds the shared subscriptions for security, management, connectivity and identity.
- **Landing zones** holds the workload subscriptions. Microsoft's starting point splits them by connectivity: *Corp* for workloads joined to the corporate network, *Online* for those that face the internet, and *Local* for Azure Local.
- **Sandboxes** holds subscriptions for experiments, kept off the corporate network.
- **Decommissioned** holds subscriptions waiting to be deleted.

One common instinct is wrong here. Microsoft advises against separate management groups for development, test and production. Put those environments in different subscriptions under the same group, so that a policy tested in one applies unchanged in the next. Keep the tree flat too, at three or four levels.

The separation matters because policies and role assignments are inherited down the tree. Rules for every workload, such as allowed regions and required tags, sit at the landing zones level. Rules for the network hub and identity sit under platform. Sandboxes get looser rules without weakening anyone else's.

The tree also raises a question many teams have not answered: who owns the platform subscriptions? It is usually a platform engineering team, a cloud center of excellence or a cloud operations group. If the answer is "nobody yet", settle that first. Without an owner, exceptions pile up and the structure stops meaning anything.

## The hub-and-spoke networking decision

The early decision that is hardest to reverse is usually the network, not governance. There are two main patterns.

**Hub-and-spoke.** You run a central virtual network with shared services such as Azure Firewall, DNS and the VPN or ExpressRoute gateway. Workload networks peer with it, and outbound internet traffic can be routed through the hub firewall.

**Azure Virtual WAN.** Microsoft runs the hub and its routing, and your branches and virtual networks connect to it. There is less to operate as you grow, and less control over custom routing.

Hub-and-spoke suits organizations with a few regions that need detailed control over routing and inspection. Virtual WAN is worth a close look when you have many branch offices, many regions or a lot of traffic between them.

Changing the topology after workloads are deployed means moving live connections, addresses and firewall rules. Spend the time on it while everything is still on paper.

## Azure Policy: The implementation gap

Every design says "implement governance with Azure Policy". The hard part is building, testing and running a set of policies that meets your requirements without stopping teams from deploying.

A common failure starts when a central team switches on policies in Deny mode without testing them against real workloads. Deployments start failing. The response is either a growing list of exemptions or an order from above to turn the policies off. Both lose the governance you set out to build.

Start in Audit mode instead. Let it run long enough to cover a normal release cycle, often 60 to 90 days. Review what it finds, adjust the rules, then switch to Deny. Teams see what is coming and have time to fix it.

A few policies can go to Deny early, because legitimate exceptions are rare:

- no resources outside approved regions
- no storage accounts that allow anonymous public access to blobs

Check that a policy means what you think. "No unencrypted disks" sounds like a safe rule, but Azure always encrypts managed disks at rest. What you may want to require is encryption at host, which also covers temporary disks and caches. Do not base a new standard on Azure Disk Encryption, because Microsoft retires it on September 15, 2028.

## Identity and access: Don't underestimate this

Some designs treat identity as a box to tick. It deserves more attention than that, because a stolen or overpowered identity can bypass most of the network controls you have just built.

Make these decisions explicit:

**Emergency access accounts.** Keep at least two, and exclude them from Conditional Access policies that could lock you out. They still need multifactor authentication, so use a passkey (FIDO2) or a certificate, and choose a different method from your normal admin accounts. Microsoft recommends testing them at least every 90 days. Alert on every sign-in.

**Privileged Identity Management.** Grant owner, contributor and user access administrator roles just in time, for a limited period. Permanent access at these levels is a risk that auditors regularly flag.

**Workload identities.** Use a managed identity wherever the service supports one. Otherwise use a service principal with a named owner, the fewest permissions that work and a plan for its credentials. Look for unowned service principals with Owner rights; they are easy to create and easy to forget.

## The sequencing that works

This order keeps each step resting on one that is already settled:

1. **Management groups and subscriptions.** Agree on owners at the same time.
2. **Policies in Audit mode.** This gives you a baseline to measure against.
3. **Network.** Connectivity and DNS come before any workload network.
4. **Identity.** Set up just-in-time roles, Conditional Access and emergency accounts.
5. **A pilot workload.** Use a real one with a patient team.
6. **Refined policies.** Fix what the pilot exposed, then move the policies you trust to Deny.
7. **More workloads.** Build them from the template the pilot produced.

Expect to learn the most from step 5. A real workload finds the gaps that nobody could see on paper.

## Make the operating contract explicit

A landing zone is an operating foundation for workloads, not just an initial network deployment. Its resource hierarchy, identity boundaries, connectivity, logging and policy choices affect how future teams create and run services. Distinguish shared platform responsibilities from workload responsibilities. A central team can provide the account or subscription and baseline controls while the workload team still owns data access, application behavior and recovery verification.

Policy inheritance needs careful scope. A control placed high in a hierarchy can affect many workloads, including future ones that do not exist at review time. Start with the smallest representative scope, inspect the affected resources and exercise an exception path. Some controls can be safely denied before creation; others require remediation or reporting because the desired state depends on runtime information. A useful policy states the risk it addresses and the evidence of its operation.

The onboarding experience tests whether the foundation works. Measure the path from an accepted request to a deployable environment with the required controls, not merely to creation of an empty account. Include access approval, address allocation, budget ownership, logging and a supported deployment route. A landing zone that requires several undocumented manual tickets has centralized infrastructure without completing the operating model.

## Prove inheritance and workload autonomy together

Create a fresh test workload scope through the intended onboarding process. Inspect the identity assignments, inherited policies, logging destinations, network allocation and budget owner. Then let a workload engineer deploy a small approved service using only the documented route. This reveals both missing controls and unnecessary central-team dependencies. A foundation that is secure only when a specialist manually finishes every request is difficult to scale reliably.

Test the exception path with a legitimate requirement. For example, a workload may need a different region or a connectivity pattern that the default policy denies. Record the reason, affected resources, approver and expiry. The exception should be narrow enough that unrelated workloads retain the baseline control. If the same exception recurs, revisit the platform's supported patterns rather than creating an ever-growing collection of permanent bypasses.

Separate inherited platform evidence from workload evidence. Central audit collection may be configured correctly while an application emits no useful events. A shared backup service may exist while a workload's data is outside its coverage. The onboarding acceptance check should prove the connection between the shared capability and the actual workload. This avoids a misleading conclusion that a platform service's presence means every application has adopted it.

Retain a versioned description of the foundation and the decisions that shaped it. Organizational hierarchy, naming and connectivity rules will change. A later team should be able to tell which assumptions were deliberate and which are historical accidents before modifying a policy with a large inheritance scope.

Measure completed onboarding, including usable access and a validated deployment.

## Work through an illustrative scenario

A fictional onboarding request needs two hours for approved identity assignment, four for network and DNS setup, one for logging and budget ownership, and three for a first controlled deployment. The sequential path is ten hours. Automation reduces network setup to one hour while the other stages remain, making the modeled path seven hours. The example makes no claim about typical landing-zone lead time and excludes queueing before the request is accepted.

| Observation | Value (elapsed hours) |
| --- | ---: |
| Identity assignment | 2 |
| Network and DNS | 4 |
| Logging and ownership | 1 |
| First deployment | 3 |

**Calculation and limits.** Synthetic accepted-request workflow with sequential stage times totaling ten hours. Reducing network setup from four to one changes the modeled total to seven. Real lead time includes waiting, rework and incomplete requests.

## Build the evidence worksheet

**Hierarchy boundary.** State the purpose of each account or subscription and the policies inherited from its parent.

**Identity ownership.** Separate platform operators, workload owners and emergency roles with a reviewable access path.

**Network allocation.** Reserve address space and DNS responsibilities before application teams deploy dependencies.

**Evidence collection.** Verify that required platform and workload events reach the intended logging boundary.

**Cost responsibility.** Assign billing ownership, allocation tags and alert routing before consumption grows.

**Supported deployment.** Prove that a workload team can deploy through the approved path with an understood exception process.

## Rehearse the failure boundary

1. **Create a fresh workload scope.** Check inherited controls and the actual access available to its owner.

2. **Request a legitimate exception.** Verify approval, expiry and compensating measures without permanent broad bypasses.

3. **Remove a platform dependency.** Observe which workload operations still work and which require recovery support.

4. **Rebuild the foundation in a sandbox.** Compare configuration and evidence against the declared design rather than the console appearance.

*Designing or implementing an Azure landing zone for enterprise? [Happy to compare notes.](/contact/)*

## Sources for the mechanisms

- [Azure landing-zone architecture](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/)
- [Management group recommendations](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/resource-org-management-groups)
- [Emergency access accounts in Microsoft Entra ID](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access)
- [Azure disk encryption options](https://learn.microsoft.com/en-us/azure/virtual-machines/disk-encryption-overview)
