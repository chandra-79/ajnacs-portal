---
title: "The Race for Quantum Supremacy: A Spectator's Guide to a Very Strange Horse Race"
description: "Google, IBM, D-Wave, Microsoft, Amazon, PsiQuantum and Quantinuum are all winning, each at a different race. What the chips do, and how to read the headlines."
date: 2025-02-28
tags: ["Quantum Computing", "Emerging Technology", "Technology Strategy"]
format: article
---

Imagine a horse race where one competitor is a horse, one is a submarine and one is a very cold chandelier. Each has its own finish line. All of them issued a press release this morning saying they're in the lead.

Welcome to quantum computing.

I first wrote this rundown in February 2025, a month so busy that three companies unveiled chips in nine days. Nearly two years later the field has moved, some claims have aged beautifully, and a few of my own numbers needed correcting. Here's the refreshed race card.

## Why counting qubits is a trap

Everyone's first question is "how many qubits?" It's a natural question, and about as useful as judging a restaurant by its number of chairs.

A qubit is easily disturbed. Heat, stray signals and its own neighbors cause errors. So the questions that matter are:

- **How often does an operation go wrong?**
- **How long does a qubit hold its state?**
- **Can many shaky physical qubits work together as one dependable *logical* qubit?**

That last one is **error correction**, and it's the real race. A thousand unreliable qubits are a rumor mill. A hundred that check each other's stories are the start of a computer.

![Four quantum approaches compared by what they use as a qubit, who is building them and what each still has to prove.](/images/techknowen-quantum-lanes.svg "Same word on the ticket, four different animals.")

## The runners

### Google: Sycamore, then Willow

In October 2019 Google's **Sycamore** chip took a contrived sampling problem and finished in 200 seconds. Google estimated the same job would keep a top supercomputer busy for 10,000 years. The chip had 54 qubits, but one didn't work, so the experiment used [53](https://www.nature.com/articles/s41586-019-1666-5). Even history has a dead pixel.

Then classical computing did something rude: it trained. By 2024 a team with [1,432 GPUs](https://pmc.ncbi.nlm.nih.gov/articles/PMC11881702/) finished the comparable sampling task about seven times faster than Sycamore. "Supremacy" turned out to be a title you have to defend.

**Willow**, a 105-qubit chip from December 2024, mattered more. As Google's error-correcting code grew, its [errors went down](https://www.nature.com/articles/s41586-024-08449-y). That's the behavior the whole field needs. In October 2025 Google followed with [Quantum Echoes](https://www.nature.com/articles/s41586-025-09526-6), run on 65 qubits. It estimates a 13,000-fold speedup over a classical supercomputer for one specific calculation, and some researchers remain unconvinced.

### IBM: the long-distance runner

IBM's **Heron** arrived in December 2023 with **133 qubits**. My original article said 156. That's the [revised Heron from July 2024](https://quantum.cloud.ibm.com/docs/guides/processor-types), so I had the right bird and the wrong year. IBM has since added the 120-qubit **Nighthawk**, which connects its qubits more densely.

In July 2026 IBM and partners announced a quantum advantage with built-in accuracy checks. Two weeks later another group [calculated the flagship circuit's exact output probabilities](https://arxiv.org/abs/2608.13110) on classical GPUs. IBM's team acknowledged it and published a harder version. That isn't a scandal. It's what science looks like when everyone is awake.

### D-Wave: a different sport

D-Wave builds **quantum annealers**. You describe an optimization problem as a landscape, and the machine looks for a low valley. It can't run the general-purpose algorithms the others are chasing, so comparing its qubit count with theirs is like comparing a ski lift with a bus because both have seats.

In my first version, **Advantage2** was a prototype with 1,200 qubits and a plan. It became [generally available in May 2025](https://support.dwavesys.com/hc/en-us/articles/32105885880087-D-Wave-s-Advantage2-Quantum-Computer-Now-Generally-Available) with more than 4,400. A plan that shipped! Someone frame it.

### Microsoft: the high-stakes bet

Microsoft wants a **topological** qubit, one whose very physics resists errors. If it works, it could be a shortcut past everybody.

*If* is carrying a lot of luggage there. **Majorana 1**, shown in February 2025, came with an eight-qubit design and an ambition of a million. Many physicists said the published evidence didn't show that the topological qubits existed. **Majorana 2** followed in June 2026 with a [reported 20-second parity lifetime](https://arxiv.org/abs/2606.03884), a striking number in a preprint that [critics still dispute](https://www.sciencenews.org/article/microsoft-quantum-chip-upgrade-majorana). Watch this lane with interest and a raised eyebrow.

### PsiQuantum: computing with light

PsiQuantum's **Omega** chipset, also from February 2025, uses photons. The appeal is manufacturing: [their paper](https://www.nature.com/articles/s41586-025-08820-7) describes components made in a commercial semiconductor factory. The challenge is that photons are hard to keep, being famous for leaving at the speed of light.

### Amazon: the cat

Amazon's **Ocelot** uses "cat qubits", named after Schrödinger's celebrated animal. They naturally suppress one of the two main error types, so there's less left to correct. The prototype has [14 core components](https://www.aboutamazon.com/news/aws/quantum-computing-aws-ocelot-chip): five data qubits, five circuits that stabilize them and four qubits that detect errors. Amazon says the approach could cut the cost of error correction by up to 90%. That's a projection, and the cat has not commented.

### Quantinuum: the one I left out

My first list missed the trapped-ion machines entirely, which was a real omission. Quantinuum's [**Helios**](https://arxiv.org/abs/2511.05465) launched in November 2025 with 98 qubits made of individual barium ions. Its count is small and its accuracy is excellent: the company reports 48 error-corrected logical qubits from those 98. See why chairs are a bad way to judge a restaurant?

## How to read the next headline

There will be another one by Thursday. Ask these five questions:

| The headline says | You ask |
| --- | --- |
| "Record number of qubits" | At what error rate? |
| "Faster than any supercomputer" | On which problem, and does anyone need the answer? |
| "Would take 10,000 years" | Using which classical method, and has anyone tried a better one? |
| "Breakthrough" | Peer-reviewed paper, preprint or press release? |
| "Commercially ready" | Which customer stopped using something else? |

## So, should you do anything?

For almost everyone, the practical deadline has nothing to do with buying a quantum computer. It's encryption. A large enough machine could break the public-key cryptography we use today, and someone can record your encrypted data now and open it later. NIST published [its first post-quantum standards in 2024](https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards).

So do the unglamorous thing. List where you use public-key cryptography, note which data must stay secret for ten years, and ask your vendors for dates. It's less exciting than a chandelier near absolute zero, but it's a race you can win.

Who's ahead overall? Ask me which finish line. Until one machine beats the best classical method at something useful, and keeps beating it after the classical crowd has had a year to respond, I'm keeping my ticket and buying more popcorn.

*Wondering what belongs in your own quantum plan and what can wait? [Happy to compare notes.](/contact/)*

*First published on TechKnowen on 28 February 2025. Corrected and updated in December 2026.*

## References

- [Quantum supremacy using a programmable superconducting processor](https://www.nature.com/articles/s41586-019-1666-5) (Nature, 2019)
- [Leapfrogging Sycamore: 1,432 GPUs for faster random circuit sampling](https://pmc.ncbi.nlm.nih.gov/articles/PMC11881702/) (2024)
- [Quantum error correction below the surface code threshold](https://www.nature.com/articles/s41586-024-08449-y) (Nature, 2024)
- [IBM Quantum processor types](https://quantum.cloud.ibm.com/docs/guides/processor-types) (IBM)
- [Classical simulation of IBM's doped Clifford sampling experiment](https://arxiv.org/abs/2608.13110) (preprint, 2026)
- [Helios: a 98-qubit trapped-ion quantum computer](https://arxiv.org/abs/2511.05465) (preprint, 2025)
- [Amazon announces Ocelot](https://www.aboutamazon.com/news/aws/quantum-computing-aws-ocelot-chip) (Amazon, 2025)
