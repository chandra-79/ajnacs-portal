---
title: "Certificate Management at Scale: Ending Expiry Outages"
description: "Expired TLS certificates cause preventable outages, and shorter mandatory lifetimes make manual renewal unworkable. Automation with ACME, internal PKI design, the inventory problem, and mTLS certificate hygiene for service fleets."
date: 2027-07-07
tags: ["Security", "TLS", "Platform Engineering", "Reliability", "Architecture"]
format: article
---

An expired certificate is one of the most preventable causes of an outage. The date is known in advance, yet expiry keeps taking down major services, because discovery, renewal, deployment and trust distribution are still handled with calendars and heroics.

That is becoming unworkable. Maximum lifetimes for publicly trusted TLS certificates are shrinking in steps, to 100 days for certificates issued from 15 March 2027 and **47 days from 15 March 2029**. Renewing once a year by hand turns into renewing constantly, and that has to be automatic.

## Treat certificates as short-lived credentials

Stop treating a certificate as a *thing you install* and start treating it as a *credential that rotates*. A certificate is a signed binding of a key to a name. It should be valid briefly, renewed mechanically and deployed without human hands. Systems built that way, with automated issuance and hot reload, carry less expiry risk, though they still need monitoring and recovery. If a renewal needs a change ticket and a maintenance window, you are scheduling future incidents.

**ACME is the protocol that made this practical.** Let's Encrypt popularized it, and many public and private certificate services now support it. A typical setup has four parts:

- **Software requests and renews certificates:** cert-manager in Kubernetes, an ACME client on hosts, or the managed certificates built into your load balancer or CDN. Use the managed option for as much of your public surface as you can.
- **DNS or HTTP challenges prove control of the name.** DNS-01 suits wildcards and services that are not on the web.
- **Renewal runs on a schedule** that fits the issued lifetime.
- **An alert fires when renewal fails,** early enough to follow the documented recovery procedure.

## Build the inventory

Many of these outages involve a certificate nobody was tracking. The core of the work is a **complete, continuously refreshed inventory** built from *discovery*, because teams will not reliably register what they have. Use several sources:

- scans of your IP space and DNS zones for listening TLS endpoints
- cloud APIs for certificates on load balancers, CDNs and API gateways
- **Certificate Transparency logs**, which can reveal certificates logged under applicable public trust policies

Watching the transparency logs is also a security control, since a certificate you did not expect deserves investigation.

Each entry should answer five questions: what is the certificate, where does it terminate, who owns it, how does it renew, and when does it expire? Rows that say "manually" are the backlog to work through. A certificate within 30 days of expiry with no automation should raise an alarm.

Outages tend to come from the forgotten places: an appliance's admin page, a partner's HTTPS endpoint, an integration that pinned your certificate, an internal tool on a VM from 2019.

## Internal PKI: run it like a product, or buy it

Service-to-service TLS, and mutual TLS in particular, needs an internal certificate authority. Built casually, it ends up as a long-lived root key on somebody's laptop. A sound design has three parts:

- **A root CA kept offline**, or in a hardware security module or cloud key service. It signs the intermediate CAs that do the daily work.
- **Short-lived end-entity certificates**, in days rather than years. Public browser limits do not apply to private certificates, so you can go *shorter*. Frequent rotation exercises your automation and narrows some exposure windows, though it does not remove the risk of compromise.
- **Issuance through a real platform:** cert-manager with a private CA, HashiCorp Vault's PKI engine, or the identity system in a service mesh. SPIFFE/SPIRE and Istio's built-in CA issue certificates bound to a verified workload identity and rotate them according to platform policy.

The service-mesh approach goes furthest, because applications no longer handle certificate files at all.

**Plan client certificates separately.** Public CAs have been withdrawing certificates that can be used for client authentication, because browser root programs now want public TLS hierarchies dedicated to server authentication. If a mutual TLS integration presents a publicly trusted certificate as its client identity, move it to a private CA.

Whichever you choose, four things need an owner:

- **A documented chain of trust:** what signs what, and what revoking each layer would cost.
- **A tested runbook for CA rotation.** Intermediates *will* need replacing, and the first time should not be during an incident.
- **Limits on issuance.** Apply name constraints and policy to each intermediate. An unconstrained internal CA trusted by every workstation can be used to impersonate anything.
- **Distribution of trust stores.** New roots must be trusted everywhere before old ones retire. This is the slow part, so plan it first.

## Day-to-day practices

Four more practices matter day to day:

- **Hot reload.** Prefer reloading certificates without interruption where supported. Otherwise design a tested rolling replacement or terminate TLS in a layer that can reload.
- **Monitoring that watches the endpoint, not the file.** Check the *served* chain and its expiry from outside. A renewed certificate that is not being served is still an outage risk.
- **Key hygiene.** Generate keys where they will live, never email them and never commit them. Secret scanning can detect some exposures but does not replace access control. Track algorithms across the estate through the inventory.
- **Planning for post-quantum cryptography.** Track key exchange and signatures as separate transitions, and verify standards, client compatibility and CA support before adopting either. A full inventory and routine rotation make that change much cheaper.

The goal is that no renewal depends on someone remembering a date, while owners can still see expiry and recovery status. Alerts should distinguish failed automation that still has time to recover from handshakes that are failing now. Private PKI needs its own policy and recovery design on top of this.

## Distinguish policy scope from the rotation design

The CA/Browser Forum's adopted schedule for publicly trusted TLS subscriber certificates reduces maximum validity to 200 days for issuance from 15 March 2026, 100 days from 15 March 2027, and 47 days from 15 March 2029. These are public trust requirements for the covered certificates, not a universal lifetime rule for every private certificate, SSH key, or code-signing credential. Check the applicable current requirements and CA offering when designing issuance.

The operational design should work at lifetimes shorter than its current certificate, without depending on one particular renewal date. A CA may issue a shorter duration than requested. Validation reuse rules, account limits, and supported challenge types also matter. Treat certificate issuance, domain validation, installation, application reload, and endpoint verification as distinct stages with their own evidence.

## Calculate the recovery margin

The chart uses a fictional 90-day certificate solely as a renewal-planning exercise. If renewal starts on day 60, nominal expiry margin is 30 days. Starting on day 75 leaves 15 days; starting on day 85 leaves five. These are arithmetic differences between the assumed expiry and renewal start, not recommendations for a particular CA or proof that 30 days is always sufficient. Issued validity, clock tolerance, deployment lag, and required validation can reduce the usable margin.

Suppose the normal renewal process takes ten minutes, but a failed DNS authorization requires a team with a one-business-day response time. A retry loop running every hour does not remove that human dependency. The margin should cover realistic failure recovery, including weekends, credential rotation, and unavailable providers. Alert on failed progress and shrinking margin, with severity that reflects the time still available to act.

For internal certificates lasting hours, a fixed alert at 30 days before expiry is meaningless. Use a policy tied to lifetime, renewal expectation, and service recovery time. A workload that cannot renew while disconnected may need a different identity lifecycle from a continuously connected service. Short lifetimes limit some exposure but can create availability risk if renewal infrastructure is not sufficiently resilient.

## Inventory the served identity and the issuing machinery

Each inventory record needs the endpoint name, port, protocol, SNI name where relevant, owning service, certificate identifier, issuing chain, expiry, key location, renewal mechanism, and deployment mechanism. Include the validation credentials and their owner without copying secrets into the inventory. A certificate can be valid while the DNS API credential needed for its next renewal has expired.

Discover from several sources: service registries, ingress and load-balancer configuration, CA records, DNS, authorized endpoint scans, and applicable public certificate logs. No single source proves completeness. Certificate Transparency can reveal public issuance but does not inventory private PKI or prove that a certificate is currently served. Deduplicate certificates reused on multiple endpoints without losing the endpoint relationships.

Inspect the chain presented to clients. A renewed leaf certificate paired with the wrong intermediate can fail validation. A file on disk may be new while a long-running process continues serving the old one. Test the relevant hostname and trust store, not only a TCP connection to the address. Different clients can have different roots and chain-building behavior, which matters during a CA transition.

## Rehearse a complete renewal in staging

Use a staging CA or a disposable private CA so repeated tests do not consume production issuance limits. Issue a certificate for a test endpoint, deploy it, and verify a successful handshake using the intended hostname. Record the certificate fingerprint and expiry observed over the network. Then request renewal, confirm the new material reaches the terminator, and verify that new connections present it.

Test a mismatched private key and certificate in the isolated environment. The deployment mechanism should reject the pair or preserve the last working configuration rather than replacing it with a broken one. Test incomplete chain installation and a reload failure. Decide whether the service retains existing connections and how new handshakes behave. A successful issuance event should not mark the whole rotation complete.

Break the challenge path deliberately. For HTTP validation, test routing and authorization middleware that might intercept the challenge. For DNS validation, test scoped update permissions and propagation from the relevant authoritative service. Restore the dependency and observe whether automation recovers without manual state surgery. Keep the challenge credentials narrow enough that certificate renewal does not require broad DNS administration.

Finally, stop the renewal controller and verify alerts arrive early enough for the documented responder to restore it. Monitor endpoint expiry independently of the controller so one failed component cannot both stop renewal and hide the failure. Include a clock-skew check in the environment, because certificate validity is evaluated against time and a healthy certificate may still fail on a badly configured client.

## Rotate trust before removing the old path

A root or intermediate transition is different from a routine leaf renewal. Clients must trust the new path before servers depend on it. Inventory trust distribution in browsers, operating systems, language runtimes, containers, appliances, and pinned integrations. A container image can carry an old trust store long after the host has been updated. Test representative clients rather than assuming one workstation's success proves compatibility.

Where an overlap is part of the plan, define when both trust paths are accepted, when new certificates begin using the new issuer, and when the old trust material is removed. Check how long old leaf certificates and offline clients can remain. Avoid an indefinite overlap that silently preserves a compromised or obsolete trust anchor. A transition is complete only when the intended old trust has been removed and the new path is verified.

For mTLS, both sides validate identity. Rotating the server certificate while forgetting client trust, or rotating client identities without updating authorization mappings, can break the service even when every certificate is cryptographically valid. Separate authentication of a certificate from permission to perform an application action. An internal CA signature alone should not grant every workload the same privileges.

## Keep compromise response separate from expiry renewal

Routine renewal assumes the old key was not exposed. A suspected key compromise may require replacement, revocation where supported and effective, session handling, investigation, and changes to the source of compromise. Do not merely issue another certificate using the same exposed key. Document what clients check and the delay before a revoked credential stops being accepted.

Managed certificate services reduce some issuance and deployment work, but the application still owns its DNS, routing, trust assumptions, and endpoint inventory. Review limits and failure notifications, and test a domain or account change before the real migration. Algorithm choice should reflect supported clients and security requirements; one fashionable algorithm is not a compatibility policy.

The release evidence for certificate automation should show a successful issuance, a failed challenge and recovery, a verified endpoint replacement, an alert when renewal stops, and a trust transition rehearsal. Keep the resulting runbook short enough to use during an incident and precise enough to distinguish the failed stage. Automation makes rotation routine only when the entire path is observed and recoverable.

## Primary references

- [CA/Browser Forum adopted validity schedule](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/)
- [ACME protocol, RFC 8555](https://www.rfc-editor.org/rfc/rfc8555.html)
- [cert-manager Certificate renewal and rotation](https://cert-manager.io/docs/usage/certificate/)
