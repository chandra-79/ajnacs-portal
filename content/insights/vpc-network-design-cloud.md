---
title: "Cloud Network Design: VPCs, IP Math, and the Topology Decisions You Can't Cheaply Undo"
description: "Network architecture is the cloud's least reversible layer — CIDR plans outlive re-orgs, and hub-and-spoke decisions shape a decade of connectivity. Address-space discipline, segmentation models, the private-connectivity toolkit, and the egress economics."
date: 2027-07-12
tags: ["Cloud Architecture", "Systems", "Architecture", "Security", "FinOps"]
format: article
---

Most cloud decisions can be reversed: instances resize, services are swapped, regions are added. **The network layer is the exception.** Address ranges assigned in year one limit what can connect in year eight. A flat network that was fine for ten services is very hard to segment at four hundred. If an acquired company used the same ranges, expect years of address-translation workarounds.

So plan the network for more scale than you can justify today. You cannot autoscale your way out of an addressing mistake.

## Plan the addresses first

Address planning is dull work that is very expensive to redo. Three rules:

**Allocate from one coordinated plan.** Use a single organization-wide scheme for private (RFC 1918) addresses, divided by region, then environment, then VPC. Track it in an IP address management system rather than a wiki, because collisions start where the spreadsheet and reality differ. Leave some space unassigned. The more completely you have used 10.0.0.0/8, the more painful a merger will be.

**Size VPCs generously and subnets deliberately.** A VPC range is hard or impossible to shrink and awkward to extend. Pay attention to Kubernetes: pod networking can use thousands of addresses in a modest cluster, so the choice between overlay and native routing, and any secondary ranges, belongs in the address plan. Generous does not mean careless, since every range you take is one another network cannot use.

**Rule out overlap everywhere you might connect.** Peering, partner VPNs and links to on-premises networks all run into trouble with overlapping ranges. Each range you assign is a bet that nothing you connect later will use it.

A small example shows how the plan divides. Give one region 10.16.0.0/12, which covers 10.16.0.0 to 10.31.255.255. Assign production 10.16.0.0/14, staging 10.20.0.0/14 and development 10.24.0.0/14, and hold 10.28.0.0/14 in reserve. Each /14 holds four /16 blocks, so production can have four large VPCs, or many smaller ones, before touching the reserve. Route tables and firewall rules can then refer to "production in this region" as a single range instead of a long list.

## Topology: hub and spoke

Should you run one big network or many small ones? The reasoning is the same as for cloud accounts: **many VPCs, per team, environment or tier, connected deliberately**. The network is a security and failure boundary, and in a flat network a single compromise can spread sideways.

The connection pattern that scales is **hub and spoke**. A central transit layer, such as AWS Transit Gateway, carries traffic between VPCs, to on-premises networks and out to the internet through points you can inspect. Point-to-point peerings become unmanageable beyond a dozen or so VPCs. Three decisions matter within it:

- **Routes are policy.** Decide which spokes can reach which. If a development spoke can route to a production database, the boundary exists only on the diagram.
- **Centralized egress.** Send internet-bound traffic from the spokes through inspected exit points in the hub. Security gets one place to control it, and you may need fewer NAT gateways. Compare the saving with the transit charges.
- **Shared services in their own spoke.** Put DNS resolvers, directory services and artifact registries where policy can grant access to them, so they are neither copied into every VPC nor buried in one team's network.

**Hybrid connectivity** uses the same hub. Start with a VPN and keep it as the backup. Add a dedicated circuit, such as AWS Direct Connect, when bandwidth, steady latency or data-transfer cost calls for it. *Rehearse* the failover, including BGP and route propagation, before an incident does it for you.

## Keep internal traffic private

Decide deliberately how services reach each other, and keep that traffic off the public internet where you can. Three tools do most of the work:

- **Private endpoints** (AWS PrivateLink and its equivalents) place cloud and third-party services on your private network. You can also offer your own API to a customer's VPC this way, with no internet transit and no IP allowlists.
- **Endpoints for storage and cloud APIs**, with a policy attached. An S3 endpoint policy that names the permitted buckets stops someone copying data to their own bucket over your private path.
- **DNS that answers differently inside.** Split-horizon zones resolve service names to private addresses within the estate. When a private endpoint does not work, check DNS first.

Used well, these remove most reasons for a "temporarily public" database, a bastion host or a long IP allowlist. The network then supports your identity controls as an extra layer of defense rather than serving as the only boundary.

## What the topology costs

Providers charge for traffic according to the path it takes, so the topology shows up on the bill:

- **Traffic between availability zones** is often charged per gigabyte. Chatty services spread across zones pay for it on every call, and so does database replication. Topology-aware routing helps on high-volume paths. Check your provider's current terms.
- **Traffic between regions** usually costs more. Multi-region designs pay for replication for as long as they run.
- **NAT gateways** charge for each gigabyte processed. A workload that sends terabytes to S3 through NAT is a common finding, and a gateway endpoint for S3 avoids that charge.
- **Traffic to the internet** is the best-known charge. A CDN and compression reduce it as well as improving speed.

Review traffic flows alongside your capacity numbers. Aggregate flow logs into who talks to whom, how much, and across which billing boundary. Network spending responds to architecture changes, but only once someone can see the flows.

Network design puts the effort at the start: the address plan, the hub, the endpoints and DNS. After that, new VPCs come from the plan, connections land without collisions, and teams inherit sensible security and cost defaults. Skip that work and every integration becomes a negotiation about routes, until someone calls the meeting about renumbering.

## Make the operating contract explicit

Address planning is capacity planning with a difficult migration path. Reserve ranges for environments, regions, shared services and expected growth, and check them against existing corporate and partner networks. A range that is unique inside one cloud account may overlap a future VPN partner or an acquired business. Record the allocation authority and the process for resolving overlap before teams independently select convenient private ranges.

Routing and permission are different questions. A route can make a destination reachable while a firewall or security rule prevents the application flow. Conversely, an allowed security rule does not create a route or make DNS resolve correctly. Test the complete path: name resolution, route selection, security controls, address translation and the return route. Many apparent firewall incidents are asymmetric routing or name-resolution problems.

Private connectivity also has dependencies. A private endpoint often relies on DNS mapping that differs between cloud and on-premises clients. A network appliance can require symmetric flow through the same stateful device. A shared egress path can become a cost or availability constraint. Document these behaviors using a small set of permitted application flows rather than a diagram containing every network object.

## Work a packet path in both directions

Start with a concrete flow, such as an application subnet reaching a database through a private endpoint. Record the hostname, resolved address, source address and destination port. Then inspect the effective route from the application and the return route from the database side. If a network virtual appliance performs stateful inspection, verify that the same flow uses a supported symmetric path. A successful ping to a different destination is not evidence that the application flow works.

Keep address translation visible. The identity seen by a downstream firewall may be the translated source rather than the application's original address. A rule written for the wrong source can appear correct in the design document while denying every real connection. Conversely, a broad translated source range can make several applications indistinguishable to a downstream control. Decide whether the enforcement point has enough identity to express the intended policy.

DNS changes can alter the effective path without an obvious route-table change. A private service name might resolve to a public endpoint from an on-premises resolver and a private address from a cloud resolver. Document the zones, conditional forwarding and client locations involved. Test resolution during recovery as well as normal operation, especially when the resolver itself depends on the region or network being recovered.

Plan capacity around interfaces and allocation behavior. A cluster may consume addresses for nodes, Pods, load balancers or private endpoints depending on its network implementation. A rolling update can temporarily require more addresses than steady state. Reserve capacity for that transition and for a failure that shifts workload into another zone. The subnet worksheet should therefore include peak planned allocations, not just the number of application replicas currently running.

Avoid assuming that connectivity is transitive. Peering relationships generally need to be understood according to the provider's routing model; connecting one network to a hub does not automatically establish every desired spoke-to-spoke or on-premises route. Check the effective route and the supported gateway-transit or routing-appliance design. Document which team owns each side of the connection and who can change an advertised route.

Before adding a new connected network, perform an overlap check against the complete allocation register. Include partner networks and reserved future ranges. If overlap is unavoidable, document the translation or renumbering plan and its effects on DNS, logs and access rules. The operational cost of that exception belongs in the architecture decision, because it will recur whenever the connection is investigated or expanded.

Keep a small connectivity acceptance matrix with permitted and denied flows. The denied cases prove that the network boundary has not become broader than intended while fixing reachability.

Give each network exception an owner and a reason. A temporary route or broad access rule introduced during troubleshooting should be reviewed after the incident, with its continued need established before it becomes an undocumented dependency for future deployments and recovery procedures.

## Work through an illustrative scenario

A fictional AWS VPC subnet uses an ordinary /24 IPv4 range. It contains 256 addresses, of which five are reserved by AWS in this standard case, leaving 251. Planned workloads use 160 addresses and interfaces for supporting services use 30, leaving 61 available. The plan therefore has 190 allocated or planned addresses, not 160. Provider-specific exceptions and other cloud address rules must be checked separately.

| Observation | Value (IPv4 addresses) |
| --- | ---: |
| Workload interfaces | 160 |
| Supporting interfaces | 30 |
| AWS reserved | 5 |
| Unallocated addresses | 61 |

**Calculation and limits.** Synthetic ordinary AWS /24 subnet: 256 total minus five reserved minus 160 workload and thirty supporting interfaces = 61 remaining. This is an allocation example, not a universal reservation rule across providers or BYOIP configurations.

## Build the evidence worksheet

**Address allocation.** Record the CIDR, parent allocation, environment and expected growth without overlapping another connected network.

**Flow identity.** Specify source, destination, protocol and port for a real application dependency.

**DNS answer.** Record the expected name resolution from each client location and the resolver path used.

**Forward route.** Identify the effective next hop, including any inspection or translation device.

**Return route.** Verify the response path and stateful appliance requirements rather than testing only outbound reachability.

**Capacity reserve.** Include infrastructure interfaces, failover capacity and growth in the remaining-address calculation.

## Rehearse the failure boundary

1. **Resolve from on-premises.** Compare the answer and route with a cloud-hosted client using the same application name.

2. **Add a partner range.** Detect overlap before establishing connectivity or advertising routes.

3. **Fail an inspection node.** Verify the documented routing and session behavior for the remaining path.

4. **Consume the planned reserve.** Observe allocation failures in a sandbox and update growth triggers before production exhaustion.

## Sources for the mechanisms

- [AWS subnet CIDR rules](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html)
- [Azure virtual-network peering](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-network-peering-overview)
