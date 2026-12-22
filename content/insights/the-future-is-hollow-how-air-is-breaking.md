---
title: "The Future Is Hollow: How Fiber Got Faster by Removing the Glass"
description: "Hollow-core fiber sends light through air, cutting delay by about a third. How it traps light without a solid core, what it beats, and where it still struggles."
date: 2026-01-05
tags: ["Infrastructure", "Performance", "Emerging Technology"]
format: article
---

For about forty years, engineers improved optical fiber by making the glass purer. Then someone looked at this magnificent, nearly perfect glass and asked the rudest question available: what if we took it out?

It worked. The best fiber in the world is now, in the part that matters, nothing.

## Light is being held up at the office

We say data moves "at the speed of light", and it does, in the way that I drive at the speed limit through a school zone. It's the speed of light *in glass*.

Standard fiber has a refractive index of about 1.468. Divide the vacuum speed of light by that and you get roughly 204,000 kilometers per second, or 68% of the maximum. In air, light reaches about 99.7%.

| | Standard fiber | Hollow-core fiber |
| --- | --- | --- |
| Speed of light inside | About 204,000 km/s | About 299,000 km/s |
| One-way delay per 100 km | 490 microseconds | 335 microseconds |
| Round trip over 5,570 km, about New York to London | 54.5 ms | 37.3 ms |

Those are calculated propagation times along a straight line. Real cables wander, and equipment adds delay of its own.

Two percentages get mixed up here, and my first version mixed them. The light moves about **46% faster**. The delay falls by about **32%**. Both are correct, and they're the same fact seen from two ends. Marketing prefers the first one. Your stopwatch measures the second.

![Two pulses leave together. After 335 microseconds the pulse in hollow fiber has covered 100 kilometers and the pulse in glass has covered 68.](/images/techknowen-hollow-race.svg "The glass pulse isn't lazy. It's just wading.")

## Why a glass straw doesn't work

Ordinary fiber traps light with **total internal reflection**. The core has a slightly higher refractive index than the glass around it, so light hitting the boundary at a shallow angle bounces back in. It's a hallway lined with mirrors.

That trick needs the *inside* to be optically denser than the outside. Hollow out the core and it's the other way around. Shine a laser down a plain glass straw and the light leaks into the walls almost at once, like a toddler leaving a birthday party.

So hollow-core designs build a better wall. In the leading type, called **antiresonant** fiber, extremely thin glass tubes line the inside of the core. The thickness of their walls is chosen so that light of the wanted colors can't settle into the glass, and it's sent back to the middle.

![Cross-sections of two fibers. The standard one has a small solid core. The hollow one has an open center ringed by thin nested glass tubes.](/images/techknowen-hollow-section.svg "Left: the hallway. Right: a room where every wall politely refuses to let you leave.")

The best versions nest tubes inside tubes inside tubes. The full name is *double nested antiresonant nodeless fiber*. The acronym is DNANF, pronounced by giving up halfway through.

## The day air beat glass

Hollow fiber was always quick. For years its problem was that it lost too much light. The best conventional fibers lose about 0.14 decibels per kilometer, and that number had barely improved in four decades.

In September 2025, a team from the University of Southampton and Microsoft reported [0.091 dB/km](https://physicsworld.com/a/new-hollow-core-fibres-break-a-40-year-limit-on-light-transmission/). Air had beaten the best glass. A [2026 review](https://arxiv.org/html/2606.23511v1) lists a lab record of 0.040.

Decibels hide how big that is. Here's how much light is left after 80 km:

| Fiber | Loss | Light left after 80 km |
| --- | --- | --- |
| Ordinary installed fiber | 0.20 dB/km | 2.5% |
| The best solid glass | 0.14 dB/km | 7.6% |
| The 2025 hollow record | 0.091 dB/km | 18.7% |

Less loss means longer gaps between amplifiers. Those boxes need power, buildings and somebody willing to drive out to them in February.

## Two more advantages

**It can take more power.** In solid glass, strong light changes the glass it travels through, which distorts the signal. With almost no glass in the way, that effect is about a thousand times weaker. You can send more light before the fiber starts to editorialize.

**Pulses stay in shape.** Different colors travel at slightly different speeds, so pulses smear out. This is chromatic dispersion. Standard fiber has about 17 ps/(nm·km). Hollow-core designs have roughly 2 to 4. I originally wrote that ordinary networks need electronic compensators every few kilometers to fix this. They don't. Modern long-distance receivers clean it up digitally at the far end. Lower dispersion still helps, mainly by making simpler and cheaper receivers practical over longer distances.

## So who gets it?

Mostly, buildings full of computers. Microsoft committed in 2024 to installing 15,000 km of hollow-core fiber across Azure's network, and in December 2026 it [said it had delivered](https://techcommunity.microsoft.com/blog/azurenetworkingblog/hollow-core-fiber-in-azure%E2%80%99s-network-delivering-in-2026-and-scaling-what%E2%80%99s-next/4582365), with live customer traffic on it.

The interesting reason is land. Datacenters that act as one need to sit within a fixed *delay* of each other. If light covers more ground in the same time, the buildings can be farther apart. Microsoft puts the change at 120 km to 180 km of fiber route. That's more than twice the area in which to find a site, a power supply and a tolerant neighbor.

High-frequency traders want it too, because they'd buy a faster rock if you could prove it was faster.

## What's still hard

- **Joining it.** Splicing two hollow fibers is now quite good in the lab. Connecting hollow to solid takes adapters, care and a steady hand.
- **Bending it.** Turn it too tightly and light escapes.
- **Making enough.** Drawing nested tubes thinner than a hair, flawlessly, for thousands of kilometers is a slow way to become popular. Microsoft has brought in Corning and Heraeus to raise output.
- **Finding faults.** The usual trick is to send a pulse and listen for echoes. Air, inconveniently, doesn't echo much.

Your home connection doesn't need any of this. If your video call is freezing, the speed of light is not the bottleneck. It's the microwave, or a teenager.

But the next time someone says a mature technology has nothing left to give, remember the fiber engineers. They spent forty years perfecting the glass, and then found that the best part was the hole.

*Planning a network where distance and delay decide the architecture? [Happy to run the numbers with you.](/contact/)*

*First published on TechKnowen on 5 January 2026. Corrected and updated in December 2026.*

## References

- [New hollow-core fibres break a 40-year limit on light transmission](https://physicsworld.com/a/new-hollow-core-fibres-break-a-40-year-limit-on-light-transmission/) (Physics World)
- [Hollow-core fiber in direct-detection optical networks](https://arxiv.org/html/2606.23511v1) (arXiv review, 2026)
- [Hollow core fiber in Azure's network](https://techcommunity.microsoft.com/blog/azurenetworkingblog/hollow-core-fiber-in-azure%E2%80%99s-network-delivering-in-2026-and-scaling-what%E2%80%99s-next/4582365) (Microsoft, December 2026)
