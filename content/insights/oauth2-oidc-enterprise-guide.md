---
title: "OAuth 2 and OIDC for Architects: The Mental Model That Makes It All Click"
description: "Distinguish OAuth authorization from OIDC authentication, apply current security guidance, and test token handling for browser and service integrations."
date: 2027-06-25
tags: ["Security", "API Design", "Identity", "Architecture", "Programming"]
format: article
---

OAuth has suffered from its own documentation. A decade of tutorials taught flows that are now deprecated, articles mixed up authentication with authorization, and many enterprise systems were built on whichever grant type the first search result mentioned. "We use OAuth" can describe an exemplary system or a quietly broken one.

The difference is usually conceptual. With the right mental model the specifications make sense. Without it, a correct library will not save you.

## The mental model: delegation first, identity second

**OAuth 2 provides an authorization framework for obtaining limited access to resources, including delegated user access and client access on its own behalf.** It has four roles:

- the *resource owner*, usually the user
- the *client*, the app that wants access
- the *authorization server*, which issues tokens
- the *resource server*, the API that holds the data

The output is an **access token**. The resource server interprets it under its contract with the issuer, whether it is a bearer token or bound to a sender. It says nothing reliable about *who is using the app right now*. OAuth is a valet key, not an ID card.

**OpenID Connect (OIDC) adds the identity layer.** It uses the same flows and servers, plus a standard userinfo endpoint and an **ID token**: a signed JWT of claims about the authentication event, including the subject, the issuer and the intended client. An authentication-time claim is included when the applicable requirements call for it.

Two sentences untangle most confused designs:

- *The ID token tells the client who logged in.*
- *The access token tells the API what the bearer may do.*

Some systems send ID tokens to resource servers, or treat possession of an access token as proof of login. They can appear to work for years before the mistake is exploited.

## The flows that matter now, and two to retire

Current security guidance, including RFC 9700, leaves a short list.

**Authorization Code with PKCE** is the flow for anything with a user present: web apps, single-page apps, mobile and desktop. PKCE is a proof generated for each request, first designed for mobile and now recommended for every client type. It mitigates authorization-code interception and related misuse when implemented correctly. Confidential clients also authenticate with a supported method. Public clients cannot rely on an embedded secret.

**Client Credentials** is the flow for machine-to-machine access. There is no user, and the client acts as itself.

**Device Authorization** covers devices with limited input, such as TVs and command-line tools: "visit this URL and enter this code."

Two flows should no longer be used:

- **The Implicit flow** returned tokens in URL fragments, where they leak easily. Code with PKCE covers its single-page-app use case.
- **Resource Owner Password Credentials** has the app collect the user's password, which is what OAuth was designed to avoid. It still appears in enterprise integration guides; treat it as a security finding.

For enterprise SSO, choose a protocol supported by the application portfolio and federation partners. OIDC authorization-code flow is a common choice; SAML remains relevant where integrations require it.

## Token mechanics

**Choose the access-token lifetime from your threat and availability model.** A shorter bearer-token lifetime can limit exposure after theft, while adding token traffic and more dependence on renewal.

**Refresh tokens carry the long-lived access.** Store them confidentially on the server. For public clients, use **sender constraints or refresh-token rotation**, as the security guidance requires. With rotation, reuse detection must follow the provider's documented token-family policy.

**Sender-constrained tokens (DPoP) are worth planning for.** They bind a token to a key, which can limit replay when the proof and the key are properly protected.

**Validation is the resource server's job.** For a JWT, check all of these:

- the signature, against the issuer's published keys and with key rotation handled
- the issuer
- the audience, which is often skipped: a token minted for API A must not work at API B
- the expiry
- the required scopes and claims

Opaque tokens replace local validation with an introspection call. That is fine at moderate scale. At high scale, account for the added latency and the dependency on the authorization server.

**Scopes describe what the client was granted. They are not your authorization system.** `orders:read` belongs in a scope. "May this user see *this* order?" is application authorization, and it often needs current policy and resource context. Packing fine-grained permissions into scopes produces oversized tokens, confusing consent screens and stale access: the permission changed, but the token says otherwise until it expires. Let the token carry identity and broad entitlements, and let the API evaluate policy on each request.

## Three enterprise patterns

**Browser apps.** One useful architecture is a **backend for frontend (BFF)**. A thin server-side component runs the code flow and keeps the access and refresh tokens. The browser gets only a session cookie marked HttpOnly and SameSite. This reduces the exposure of OAuth tokens in the browser, where cross-site scripting can steal anything kept in localStorage. The price is one small server component.

**Service to service.** Use client credentials with one identity per service, never a shared "integration user", and scope the audience to each target API. Mature platforms increasingly hand this to workload identity or mutual TLS in the service mesh, and keep OAuth for crossing trust domains.

Watch for services that pass *the user's* token to downstream calls it was never issued for. One supported mechanism is **token exchange** (RFC 8693), which trades an inbound token for one scoped to the downstream service and keeps the "on behalf of" chain auditable.

**The central identity provider.** At enterprise scale the authorization server (Entra, Okta, Keycloak and others) is one of the most critical platforms you run. Manage it like one:

- Keep client registrations as reviewed configuration. A wildcard in a redirect URI can lead to token theft.
- Set token lifetime and rotation policies centrally.
- Govern custom claims as you would an API, or teams will add them until tokens are kilobytes long.
- Test logout and revocation. "It will expire in an hour" is a poor answer during an incident.

For the design review:

- User present: authorization code with PKCE.
- No user: client credentials.
- Browser apps: consider a BFF and keep tokens out of the browser.
- Access tokens: short-lived and scoped to one audience.
- Refresh tokens: rotated or sender-constrained for public clients.
- Scopes: read under the authorization contract, with resource-level policy enforced by the API.
- ID tokens: validated by the client they were issued to.

## Trace one login and one API call separately

Use a fictional expense application with a browser, a backend, an authorization server, and an expenses API. The user signs in through an authorization-code flow. The client binds the returned authorization response to the initiating browser session, exchanges the code with the appropriate PKCE verifier and client authentication where applicable, and validates the resulting identity response. It then creates its own application session. Authentication at the provider and authorization to view a particular expense remain separate decisions.

The expenses API receives an access token intended for that API. It validates the token according to the issuer's documented format and checks that the requested operation is allowed. It also checks ownership or organizational policy for the specific expense. A valid signature and an `expenses:read` scope do not mean every expense belongs to the caller. The token's subject may identify a person or a workload depending on the grant and profile; do not assume every token represents a currently present human.

For OIDC account linking, use the issuer and subject together as the stable external identifier under the provider's contract. An email address can change and may have different verification semantics. Linking accounts solely because two providers return the same email string can cross a trust boundary the user never intended. Decide who is allowed to link accounts and require evidence appropriate to that action.

## Calculate exposure rather than declaring a magic lifetime

The chart uses three fictional bearer-token lifetimes: five, fifteen, and sixty minutes. If a token is stolen immediately after issuance and the resource server checks only its signature and expiry, those values are the approximate maximum remaining replay windows, ignoring clock tolerance. The chart is not a measured breach likelihood or a recommendation that five minutes fits every service. Theft halfway through the lifetime leaves less time; server-side revocation or sender constraints change the model.

Shorter lifetimes increase refresh or acquisition traffic. Suppose 12,000 continuously active sessions refresh exactly once per fifteen minutes and are evenly spread. The average refresh rate is 12,000 / 900, about 13.3 requests per second. At five minutes it becomes 40. Real sessions are not evenly spread, so startup waves and synchronized expiry can produce larger bursts. Capacity-test the authorization service and avoid scheduling every client to refresh at the same fixed instant.

A browser session can outlive an individual access token. Its idle timeout, maximum lifetime, and reauthentication policy need their own design. Logging out of the application may clear its cookie without terminating the identity-provider session or immediately invalidating every issued token. Describe the user-visible logout promise precisely and exercise each layer. Revocation is not an automatic property of choosing JWTs or OIDC.

## Build a negative-test matrix for token acceptance

Create a disposable authorization environment and test accounts. Confirm one valid login and one authorized API operation, then change one property at a time. Present a token issued for another API, an expired token, an untrusted issuer, a token with a missing required permission, and a syntactically malformed value. Each should be rejected by the intended component without exposing token contents in an error response or log.

Test signing-key rotation with an overlap period suitable for outstanding tokens. A resource server may cache verification keys; decide when it refreshes them and what happens if the key endpoint is unavailable. An unfamiliar key identifier should not trigger unlimited remote fetches for attacker-supplied values. Restrict discovery and key URLs to configured trusted issuers rather than following arbitrary token metadata.

For the login callback, test a response from the wrong browser transaction, an unexpected redirect URI, a reused authorization code, and a missing or mismatched PKCE verifier. Use a maintained library that implements the selected profile, but inspect its configuration and defaults. PKCE protects a particular binding in the code exchange; it does not replace redirect validation, issuer validation, or application-session protection.

Inspect requests and logs to verify that authorization codes, refresh tokens, and session cookies do not enter analytics or diagnostic exports. Use test credentials only. A troubleshooting trace is itself a sensitive artifact. Record token type, issuer identifier, audience, and failure class in a redacted form sufficient for support, with a correlation identifier that does not become a reusable credential.

## A backend-for-frontend moves the boundary

Keeping OAuth tokens on a backend reduces their exposure to browser JavaScript, but the browser still holds a session capability and can issue authenticated requests. Protect cookies with appropriate Secure, HttpOnly, and SameSite settings, defend state-changing operations against cross-site request forgery, and validate origins where relevant. An XSS vulnerability can still act through a logged-in browser even when it cannot read the cookie or server-held token.

The backend must not become an arbitrary proxy that uses a powerful token on behalf of any supplied URL. Constrain destinations, methods, and operations. Separate per-user sessions and prevent token mix-ups between tenants. Evaluate horizontal scaling, session storage, logout, and failure recovery as part of the design. A BFF is an architecture choice with useful protections and additional operating responsibilities, not a security exemption.

For a public client without a backend, follow the authorization server's supported secure profile and threat model. Public clients cannot keep a distributed client secret confidential. Avoid embedding one and treating it as authentication. The decision record should explain why the client type, token storage, refresh policy, and redirect mechanism fit the application environment.

## Service delegation must preserve the intended authority

A background reconciliation job acting as itself should use its own workload identity and permissions. A service performing an operation on behalf of a user may need a different delegation design. Passing the user's original token downstream is valid only when that token is intended and authorized for that resource. Token exchange can express a supported delegation relationship, but deploying an exchange endpoint does not by itself establish the correct policy.

Record the initiating actor, effective subject, target resource, and allowed operation without logging raw credentials. Avoid a confused-deputy design in which a low-privilege caller induces a high-privilege service to perform an unrelated action. The downstream service should be able to distinguish the workload's own scheduled task from a user-delegated request when that distinction affects authorization or audit.

Sender-constrained tokens add proof-of-possession checks, but their benefit depends on protecting the associated key and validating the proof correctly. They do not repair an API that accepts the wrong audience or skips object-level authorization. Treat the mechanism as one control in a complete protocol and test replay behavior under the supported implementation rather than describing a stolen token as universally useless.

The integration is ready for review when its diagrams show both trust boundaries and failure paths: rejected login response, expired access, revoked session, rotated key, unavailable issuer, and denied resource access. Attach the negative-test outcomes and the documented client contract. This evidence is more useful than a checkbox saying the application uses OAuth.

## Primary references

- [OAuth security best current practice, RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html)
- [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html)
- [DPoP sender-constrained tokens, RFC 9449](https://www.rfc-editor.org/rfc/rfc9449.html)
