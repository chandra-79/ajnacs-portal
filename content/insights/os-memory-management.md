---
title: "Memory Management: Virtual Memory, Page Faults, and Why Your App Runs Out of RAM"
description: "What virtual memory is, how the OS maps it to physical RAM, what a page fault means, and how to diagnose memory pressure before it causes an out-of-memory kill."
date: 2027-10-11
tags: ["Programming", "Fundamentals"]
series: "Operating Systems for Engineers"
seriesOrder: 3
format: article
---

When memory runs short, a server slows down, or the operating system kills one of its programs. To find out why, you need to know how Linux hands out memory and what its numbers mean. This lesson covers both, then shows how to tell a leak from a program that simply needs more room.

## Virtual memory

Each process works with its own set of addresses, called virtual memory. Some of those addresses hold code, some hold libraries, some hold data, and most are not used at all. Having an address does not mean there is real memory behind it. Physical RAM is shared by every process and is often much smaller than all their virtual memory added together.

The operating system keeps a **page table** for each process, which records where each block of virtual memory lives in physical memory. A block is called a page and is commonly 4 KiB on Linux. When your program uses an address, a part of the CPU called the memory management unit looks it up in this table.

This arrangement has three benefits:

- **Isolation:** a process cannot normally read another's private memory. Deliberately shared memory and privileged tools are the exceptions.
- **Flexibility:** a program sees one continuous range, even when the real pages are scattered.
- **Overcommit:** the system can promise more memory than it has, because programs rarely use everything they ask for.

## Page faults

A page fault happens when the CPU cannot complete an access using the current page table. Despite the name, it is usually routine. The operating system fixes the mapping and the program carries on, or it rejects an access that is not allowed.

**Minor page fault.** The page can be supplied without reading from disk. This happens when a program first touches new memory, or when a library is already loaded for someone else. One is cheap. Millions can add up.

**Major page fault.** The data has to be read from disk, either from swap or from a file that the program has mapped. The program waits for the disk, which is far slower than memory. A high count does not prove that you are swapping, because ordinary file reads count too.

```bash
# Monitor system activity, including swap I/O
vmstat 1
# Columns: si and so report swap activity; check the installed vmstat manual for units
# Non-zero si values mean pages are being read from swap — a warning sign

# Resident, swap and peak virtual memory (not page-fault counters)
cat /proc/<PID>/status | grep -E "VmRSS|VmSwap|VmPeak"
```

## Physical memory concepts

**RSS (resident set size)** is the physical memory a process has in use right now. It counts shared pages in full for every process that uses them, so adding up RSS across processes gives too high a total.

**VSZ (virtual size)** is all the address space the process has reserved. It is often much larger than RSS, and a large value on its own is not a problem.

**Swap** is disk space, or compressed memory, where Linux can put pages that have not been used lately. It can start doing so before RAM is completely full. Pages that came from a file do not need swap: Linux can drop them and read the file again.

```bash
# Memory usage summary
free -h
# Watch for 'available' (not just 'free') — this includes reclaimable cache

# Per-process memory sorted by RSS
ps aux --sort=-%mem | head -20

# Detailed memory map for a process
pmap -x <PID>

# System memory events (OOM kills, swap activity)
dmesg | grep -E "oom|Out of memory|Killed process"
```

## Memory leaks

A memory leak is memory that your program no longer needs but never gives back. In C, that may be an allocation nobody freed. In Python or Java, it is usually an object that something still refers to, such as an entry in a cache.

```python
# Subtle Python memory leak: unbounded cache
cache = {}

def get_data(key: str) -> dict:
    if key not in cache:
        cache[key] = fetch_from_database(key)  # stored forever
    return cache[key]
```

Every new key stays forever. In a service that runs for weeks and sees many different keys, this eventually uses all the memory available. A size limit or an expiry time fixes it.

**How to spot one:** record RSS over time, and compare it at points where the program has done similar work. Steady growth is a reason to investigate, not proof. Caches and memory allocators also hold on to memory, and some leaks grow in steps.

```bash
# Watch RSS of a specific process over time
while true; do
  ps -o rss= -p <PID>
  sleep 10
done
```

## The OOM killer

When memory runs out and nothing more can be reclaimed, Linux picks a process and kills it. This is the out-of-memory (OOM) killer. A container has its own limit, so its process can be killed while the host still has plenty of memory free.

Linux chooses mainly by memory use. You can adjust a process's chances with `oom_score_adj`.

```bash
# Check if OOM killer has fired recently
dmesg | grep "oom_kill"
journalctl -k | grep "oom"
```

A killed container often shows exit status 137. That number only says the process was stopped with SIGKILL, which can happen for other reasons. Look for `OOMKilled` in the container's status, and check the kernel log if you can.

With these numbers you can ask the right question: is this a leak, a limit that is too small, a burst of work or a system that is swapping? Each has a different fix.

## Separate the address-space view from the pressure view

Virtual addresses describe what a process can address. Resident pages describe what is currently backed in RAM. Resource accounting describes what a cgroup or system charges to a workload. These views overlap but are not interchangeable. A process mapping a large file may have a large virtual size while touching only a small subset of its pages.

Shared pages make simple addition misleading. If several processes map the same library, each process's RSS may include resident pages shared with the others. Proportional set size apportions shared pages and can help explain attribution, while cgroup accounting answers a different question about the applicable limit. Choose the metric to match the operational decision rather than declaring one memory number universally correct.

Consider a fictional importer under a 512 MiB memory limit. Assume its idle footprint is 180 MiB and each concurrently decoded batch adds 70 MiB at the peak. One batch implies 250 MiB, three imply 390 MiB, and five imply 530 MiB. The chart uses those assumptions. Five batches exceed the nominal limit by 18 MiB before allowing for other overhead. No actual process measurements are represented.

This arithmetic suggests a test, not a safe production setting. The additions may not be linear: buffers can overlap, allocators retain arenas, and garbage collection can delay reclamation. Measure peak charged memory with the intended input distribution and concurrency. Leave headroom based on observed variation and recovery needs, not on an arbitrary percentage copied from another service.

## Design a leak investigation around retention

An upward RSS graph is a symptom, not a diagnosis. It may reflect a warming cache, an allocator retaining freed pages, a growing backlog, larger inputs, or objects that are genuinely no longer needed but remain retained. A leak can also show steps and plateaus rather than a perfectly monotonic line. Compare memory with completed work and active work over a meaningful interval.

For a managed-language service, capture a suitable heap profile in an isolated reproduction and identify which objects retain the growing allocation. For native memory, use tools appropriate to the runtime and allocator. The language heap may remain steady while a native library or mapped buffer grows. Record both the application's own counters and the operating-system view.

Repeat the same bounded workload, then let in-flight work finish. If retained objects keep increasing across cycles with no legitimate cache growth, investigate their ownership. If memory stabilizes but does not return to the OS, determine whether it is reusable inside the process. Lower RSS after a forced collection is not by itself proof that the root cause is fixed.

## A controlled memory-budget lab

Use a disposable environment with a documented limit and synthetic files. Start with one batch, then three, then five, preserving the same file sizes and code version. Record peak memory, completion count, elapsed time, rejected jobs, and termination reason. Do not run an unbounded stressor on a shared production host.

Make the program stop admitting work when its concurrency limit is reached. Verify whether callers wait in a bounded queue or receive a clear overload response. Compare this with allowing all batches to start. The practical result should include whether every accepted job is eventually completed or recoverable, not merely whether the process stays alive.

Then terminate the worker during a batch and restart it. Confirm that partial outputs are either discarded or resumed using an explicit checkpoint rule. Memory protection that causes repeated restarts can still produce a damaging retry loop if accepted jobs are not recoverable. Capacity and correctness have to be assessed together.

## Read out-of-memory evidence in context

Exit status 137 often indicates termination by SIGKILL, but it does not uniquely establish an OOM kill. An operator or supervisor can also send that signal. In a container environment, inspect the recorded termination reason and the relevant cgroup events, then correlate kernel logs when available. Host memory can remain available while a workload hits its own cgroup limit.

Distinguish an OOM kill from an application allocation failure that returns an error. Both can happen under pressure, and the handling path differs. Retain useful logs before the failure and preserve restart counts. A killed process may have substantial earlier logs even though it cannot write a final cleanup message.

The investigation report should state the effective limit, input sizes, concurrency, peak accounting metric, termination evidence, and recovery outcome. That record supports a concrete change: bound admission, reduce retained data, stream a transformation, fix ownership, or change capacity. Raising the limit without understanding growth merely changes when the next incident may occur.

## Further reading and source boundaries

- [Linux kernel: cgroup v2 memory controller](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html)
- [Linux manual: process memory maps](https://man7.org/linux/man-pages/man5/proc_pid_smaps.5.html)
- [Linux manual: process resource statistics](https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html)
- [Linux manual: OOM score adjustment](https://man7.org/linux/man-pages/man5/proc_pid_oom_score_adj.5.html)
