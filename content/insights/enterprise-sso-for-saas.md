---
title: "Building Enterprise SSO Into Your SaaS: The Feature That Gates Every Big Deal"
description: "What enterprise customers expect from single sign-on: SAML and OIDC, a connection per customer, domain checks, account linking, offboarding and pricing."
date: 2027-09-13
tags: ["Identity", "SaaS", "Security", "Architecture", "B2B"]
format: article
---

Sooner or later a large customer sends a security questionnaire, and one of the first questions is "Does your product support single sign-on with our identity provider?"

A login built for passwords, or for "Sign in with Google", is not ready for that. In enterprise single sign-on (SSO), every customer brings its own identity provider, such as Microsoft Entra ID, Okta or Ping, with its own settings and its own rules for joiners and leavers. It helps to know what that involves before a deal depends on it.

## Support both OIDC and SAML

OpenID Connect (OIDC) is the modern protocol and the easier one to work with. Many enterprises still use SAML, an older XML-based standard, and their administrators know it well. A serious offering supports both.

Keep the difference at the edge. Write one adapter per protocol, and have each produce the same internal result: a verified user from a known customer. Nothing deeper in your product should need to know which protocol was used.

SAML needs particular care:

- **Use a maintained library.** XML signature checking has a long history of vulnerabilities, including signature wrapping, where an attacker hides a forged assertion next to a genuinely signed one. Do not write your own parser.
- **Check against that customer's certificate.** Reject anything unsigned.
- **Check who and when.** Verify the audience, the recipient, the validity period and the request it answers, allowing for small clock differences.
- **Block replays.** Remember the IDs of assertions you have accepted until they expire.

You can also buy this layer. Services such as WorkOS and Auth0, and open-source alternatives, handle the protocols and the per-customer settings. You still own the integration, and decisions about sessions and roles remain yours.

## Give each customer its own connection

With "Sign in with Google" you configure one provider. With enterprise SSO you store a **connection** for each customer: the protocol, the issuer, the certificates and how their attributes map to yours.

Let customers' administrators set this up themselves. A page that imports their metadata, tests the connection and explains errors clearly can turn days of support tickets into a short task. For the customer's IT team, this page is their first impression of your product.

Two decisions shape how people sign in:

- **Finding the right provider.** When alice@bigcorp.com types her address, the login page has to know which provider to use. Routing by email domain is the usual approach, with a dedicated login URL per customer as an alternative.
- **Proving the domain.** A customer that claims an email domain must prove control of it, usually with a DNS record. Otherwise someone could claim another company's domain and have its staff sent to a provider they control.

**Linking existing accounts** needs the same care. Someone may have had a password account before their company turned on SSO. Never merge the two silently because the email matches. Ask the person to prove that they own the old account first.

**Requiring SSO** is the next question. Once it is on, can members still use a password? Most enterprise buyers want the answer to be no. Offer a setting per customer, and keep a well-guarded emergency route for administrators.

**Joiners and leavers** complete the picture. Creating an account at first sign-in, known as just-in-time provisioning, handles joiners simply. Watch the roles, though: they can drift from the customer's groups if you set them only once.

Leavers are harder. If nobody tells your product that a person has left, their session continues until it expires. SCIM, a standard for sending account changes between systems, solves this. Without it, keep sessions short and make sure you can end them on demand. Many questionnaires now ask about SCIM as well as SSO.

## Running it, and pricing it

Once customers depend on it, expect these jobs:

- **Watch certificate expiry.** When a customer's certificate lapses, their whole company is locked out of your product. Track the dates and warn their administrators early.
- **Measure failures per connection.** The first support question is always whether the fault is yours or the provider's. One dashboard should answer it.
- **Test against the main providers.** They differ in attribute formats, logout behavior and metadata.

Then there is the price. Charging extra for SSO is often called the "SSO tax". Critics argue that it is a basic security control, and that putting it behind an expensive plan pushes customers toward weaker logins. They have a point.

A reasonable middle ground is to price SSO accessibly, and keep the more costly features, such as SCIM, audit log exports and custom policies, for the enterprise plan.

Enterprise SSO is a security control, an integration and a sales requirement all at once. The first customer to ask is rarely the last, so build it once and build it properly.

## A minimum first version

If a deal is waiting, this is a sensible first scope:

- one connection per customer, for both SAML and OIDC
- sign-in that starts from your login page
- domain verification through DNS
- a test button that administrators can use before switching SSO on for everyone
- a setting to require SSO, plus one emergency administrator route
- sessions you can end on demand
- a log of sign-in failures by customer, with a readable reason

Leave sign-in that starts from the identity provider until a customer needs it. With SAML it is weaker by design, because there is no earlier request for the response to match, so it needs extra checks. Plan SCIM as the next release, and tell the customer when to expect it.

## Make the operating contract explicit

Enterprise federation needs a tenant-specific trust configuration. The application must know which issuer is trusted for which tenant, which client or audience is expected and how signing-key changes are handled. An email address ending with a corporate domain is not sufficient proof that an identity provider has authority over that tenant. Domain discovery can help route a login, but it cannot replace the trust configuration used to validate the assertion.

Separate sign-in from account lifecycle. A successful federation response does not explain whether a person should still have a seat, which role they should hold or what happens when they leave the organization. Provisioning, group mapping and deprovisioning need their own contracts. Existing application sessions may continue after identity-provider access is removed unless the application explicitly enforces revocation or bounded session expiration.

Keep account linking conservative. If a user previously signed in through a password account and later arrives from an enterprise identity provider, matching an email address alone can create an account takeover path when ownership assumptions differ. Require the linking proof appropriate to the product and retain the prior identity relationship in the audit record. Recovery administrators also need a tested route that does not depend on the unavailable federation configuration they are trying to repair.

## Exercise tenant administration as part of federation

The administrator configuring federation needs a safe way to prove that the new configuration works before making it mandatory for every user. A staged connection can allow an authorized test user to complete sign-in while existing access remains available. Show the verified issuer, subject and tenant mapping to the administrator without exposing bearer credentials. Prevent an administrator from claiming an unrelated tenant merely by entering a domain name or metadata URL.

Signing-key and certificate rotation must be treated as ordinary lifecycle events. Record which component discovers new keys, how long cached keys remain usable and how an unknown key identifier is handled. An application should not accept arbitrary keys supplied by an untrusted request. At the same time, pinning one key indefinitely can turn a routine identity-provider rotation into an outage. Use the protocol's supported trust and discovery mechanisms and test the overlap behavior.

Account recovery needs to preserve tenant boundaries. A support process that disables federation for an entire organization to help one user can create a much larger access change than intended. Require an accountable administrator, a bounded action and a record of what changed. Consider how a tenant with only one administrator can recover without allowing an attacker to use that exception as an account-linking shortcut.

Keep deprovisioning tests separate from login tests. A user can be unable to start a new identity-provider session while retaining an application session, an API token or an outstanding background export. List those access forms and state which lifecycle event invalidates each one. For a requirement that access end within a particular interval, measure from the authoritative disable event to the last accepted protected request. An identity-provider success screen does not establish that the application has met that requirement.

Observe failed sign-in paths without turning logs into a credential store. Record a correlation identifier, tenant, protocol stage and sanitized validation reason. Avoid recording complete assertions or tokens simply because they help debugging. A useful diagnostic distinguishes an untrusted issuer, an expired response and a tenant-mapping error while keeping the underlying bearer material protected. Give support teams a way to locate that diagnostic from the user's error screen so that troubleshooting does not depend on asking the user to copy sensitive browser traffic into a ticket.

Tenant deletion should also revoke federation configuration and outstanding recovery authority.

## Work through an illustrative scenario

A hypothetical rollout has twelve federation acceptance cases: three ordinary sign-ins, three invalid assertion cases, three lifecycle changes and three recovery cases. Ten pass. The two failures are an old application session surviving a required deprovisioning deadline and a signing-key rollover that needs a manual restart. The rollout remains incomplete even though every ordinary sign-in works. The chart groups the passing cases so the team can see which category needs work.

| Observation | Value (passing cases) |
| --- | ---: |
| Ordinary sign-in | 3 |
| Invalid assertions | 3 |
| Lifecycle changes | 2 |
| Recovery and rollover | 2 |

**Calculation and limits.** Synthetic acceptance matrix with three cases in each of four categories. Ten of twelve pass. This measures the chosen test suite rather than customer adoption or protocol compliance certification.

## Build the evidence worksheet

**Tenant trust.** Store the authorized issuer, client identifier, expected audience and permitted protocol for the tenant.

**Assertion validation.** Record signature, issuer, audience, expiration and request-correlation checks required by the chosen protocol.

**Account identity.** Use stable subject identifiers and explicit account-linking rules instead of treating email as a universal immutable key.

**Lifecycle owner.** Identify how provisioning, group changes and deprovisioning reach the application and how quickly they take effect.

**Session policy.** Define idle and absolute lifetimes and the actions that revoke existing application sessions.

**Recovery access.** Test an accountable break-glass route and monitor its use separately from normal federation.

## Rehearse the failure boundary

1. **Present the wrong audience.** Reject a validly signed assertion intended for another application.

2. **Rotate the signing key.** Confirm that discovery and caching behavior support the intended overlap without accepting an untrusted key.

3. **Remove a user.** Measure session and authorization behavior through the agreed deprovisioning deadline.

4. **Break tenant routing.** Verify a recovery administrator can repair configuration without granting access to an unrelated tenant.

## Sources for the mechanisms

- [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html)
- [OWASP SAML security](https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html)
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
