---
title: "Processes, Threads, and Concurrency: What Every Engineer Must Understand"
description: "The difference between a process and a thread, how concurrency works in production systems, and why your program behaves differently on a multi-core server than on your laptop."
date: 2027-08-23
tags: ["Programming", "Fundamentals"]
series: "Operating Systems for Engineers"
seriesOrder: 2
format: article
---

Some of the hardest production bugs depend on timing. Two operations that should happen one after the other overlap, and only under load, or only on a server with many cores.

To diagnose them you need a clear picture of three things: what a process isolates, what threads share, and what the order of events does and does not guarantee.

## Process: The unit of isolation

A process is a running instance of a program. It has:

- its own virtual address space, private unless memory is deliberately shared
- its own table of file descriptors (open files and network connections)
- at least one thread of execution
- a process ID (PID) assigned by the operating system

Running a Python script, starting a web server or launching a database each creates one or more processes. The operating system keeps them apart: one process cannot normally read or write another's private memory. Shared memory, debuggers and other privileged tools are the deliberate exceptions.

```bash
# List running processes on Linux
ps aux
# Show process hierarchy
pstree
# Show resource usage per process
top
htop  # more readable version
```

## Thread: The unit of execution within a process

Threads run inside a process. All the threads in one process share:

- memory, including the heap and global variables
- open file descriptors
- other process-wide state, such as the working directory

Each thread has its own:

- stack, which holds local variables and the chain of function calls
- program counter, which marks the instruction it is executing
- CPU register state

Threads are usually cheaper to create than processes, and they can exchange data simply by sharing memory. The gap is smaller than many people expect, because Linux `fork` copies memory pages only when one side changes them. The price of sharing is that you must protect shared data from conflicting changes.

## The race condition

A race condition exists when the result depends on an order of events that nothing controls. It does not need two cores. Threads taking turns on a single core can interleave their reads and writes in a harmful order too.

```python
# Two threads both execute this:
count = count + 1

# Conceptual read-modify-write model, not exact Python instructions:
# 1. Read the current count
# 2. Compute an incremented value
# 3. Store the new value

# Thread A reads count = 5
# Thread B reads count = 5 (before A has written back)
# Thread A writes 6
# Thread B writes 6
# Final count: 6 — should be 7
```

This is one possible interleaving, called a lost update. Whether this exact line of Python shows it depends on the interpreter version and build, so the code may appear to work for years. Load makes the bad ordering more likely. A test that forces the ordering, described below, is better than waiting for production to find it.

**Fix: use a lock (mutex) to enforce exclusive access**:

```python
import threading
lock = threading.Lock()

def increment():
    global count
    with lock:          # One holder of this lock at a time
        count += 1      # All competing accesses must follow the same rule
```

## Concurrency vs parallelism

These terms are often used interchangeably. They describe different things.

**Concurrency** means several tasks are in progress over the same period. They may not be running at the same instant. A single core can run concurrent tasks by switching between them.

**Parallelism** means several tasks are running at the same instant, on different cores.

A server with 1,000 requests in progress is concurrent. It is parallel only if its workers actually run on several cores at once. One event loop can juggle many waiting requests while its application code uses a single core.

## Python's GIL: A special case

The standard build of CPython, the reference Python implementation, has a global interpreter lock (GIL). It lets only one thread at a time run Python bytecode in an interpreter. The lock simplifies memory management, and the cost is that threads do not run Python code in parallel.

Since version 3.13, CPython also comes in a free-threaded build that can run without the GIL. Importing an extension module that does not support it can switch the lock back on. To see what you are running, check `python -VV` for "free-threading build" and call `sys._is_gil_enabled()`.

What this means in practice:

- **CPU-heavy Python code:** with the GIL, extra threads rarely make it faster. Separate processes can use more cores, at the cost of starting them and passing data between them. Some native extensions release the lock while they work, so measure your own case.
- **Python code that mostly waits:** threads help, because blocking input and output usually releases the lock. `asyncio` can also handle many waiting tasks, provided the libraries you call do not block.
- **Java, Go, C# and Rust:** their common runtimes have no equivalent lock, so threads can run in parallel. Shared data still needs synchronization.

## Practical: Reading CPU and thread state

```bash
# CPUs this process may use, then all CPUs on the host
nproc
lscpu | grep "^CPU(s)"

# Threads per process (Linux)
ls /proc/<PID>/task | wc -l

# System-wide thread count
ps -eo nlwp | tail -n +2 | awk '{sum+=$1} END {print sum}'

# Thread and CPU usage breakdown
pidstat -t -p <PID> 1
```

These commands show how much work is running, not why something is waiting. Suppose a process has 200 threads and the host CPU is 85% idle. That alone does not prove the database is the bottleneck. Thread stacks, traces and database lock records might show 40 requests waiting on one lock. A CPU quota on the container could produce the same symptoms, so check that as well.

The next lesson covers memory at the operating system level: virtual memory, page faults, swap and the `/proc` files that expose them.

## Start with the invariant, not the thread count

An invariant is a property that must remain true across operations. For a fictional ticket service, one seat must not be sold twice. A lock around an in-memory counter can protect threads in one process, but it does not coordinate two independent application processes or an external database writer. The protection must exist at the scope where competing updates occur.

For a database-backed seat reservation, inspect the transaction and uniqueness or conditional-update rule. If the application checks availability and then performs an unrelated write, another request can change the seat between those steps. Adding more web workers makes the timing easier to encounter but does not create the underlying correctness problem. The issue is the unprotected read-modify-write contract.

A race condition need not involve simultaneous physical execution. Two tasks on one core can interleave across waits and produce an invalid result. Conversely, two tasks executing on separate cores can be safe when they operate on independent state or use appropriate synchronization. Concurrency describes overlapping progress; correctness depends on the allowed interleavings.

## Work through a capacity model

Assume a fictional worker requires 25 milliseconds of CPU time and 75 milliseconds waiting for an external response per job. Serial processing takes 100 milliseconds per job, or at most ten jobs per second under these simplified assumptions. One fully available CPU can supply at most 1,000 / 25 = 40 jobs per second of CPU work. Four overlapping jobs could hide the assumed waits enough to approach that CPU ceiling, if the dependency and scheduler permit it.

The chart compares the ten-job serial ceiling and the forty-job CPU ceiling. It does not predict actual throughput or guarantee that four threads achieve it. Queueing, variable service time, network limits, lock contention, and memory overhead are excluded. The model helps identify what to measure before increasing concurrency.

At forty jobs per second, if the external service slows from 75 to 750 milliseconds, much more work remains in flight. A fixed worker limit may cause queue growth; an unlimited policy may consume memory and connections. Set an admission limit, a deadline, and an overload response. Concurrency is a resource budget, not a free optimization.

## Build a deterministic race exercise

Use synthetic state and two workers. Instead of hoping a loop reproduces a race, place a barrier after each worker reads the shared value and before either writes it. Both workers can then deliberately act on the same old value. Verify the incorrect final state, add the synchronization or atomic operation, and verify the invariant again.

In Python, keep the example's scope correct: a function assigning a module-level counter needs `global count`, or the state should be stored in an explicit object. Do not assume a particular bytecode sequence or interpreter scheduling makes a high-level operation safe. Document the interpreter build, especially when comparing conventional GIL-enabled CPython with free-threaded builds or native extensions that release the GIL.

Next test cancellation. Stop a worker after it reserves a ticket but before it acknowledges the request. Determine whether the reservation remains, expires, or is rolled back. A caller timing out does not automatically undo a database commit. This exercise connects local concurrency to the externally visible request contract.

## Interpret thread observations carefully

Two hundred threads do not imply two hundred active CPU consumers. Some may sleep, wait on a condition variable, or block in a dependency. A sampled blocked state also does not identify its business cause by itself. Correlate thread stacks, lock ownership, application traces, and dependency measurements over the same interval.

CPU percentages need a denominator. A process using one full core may appear as 100% in one tool and a fraction of total machine capacity in another. A container with a quota of one CPU can be constrained on a many-core host. Record effective quota and affinity alongside utilization before concluding that the host has enough available capacity for the process.

Locks introduce their own failure modes: inconsistent acquisition order can deadlock, a long critical section can serialize unrelated work, and cancellation can leave resources unreleased if cleanup is wrong. Keep critical sections small enough to explain, avoid remote calls while holding a lock when possible, and test failure paths. The goal is not maximum parallelism. It is correct progress within a measured resource envelope.

## Further reading and source boundaries

- [Linux manual: threads](https://man7.org/linux/man-pages/man7/pthreads.7.html)
- [Linux manual: fork](https://man7.org/linux/man-pages/man2/fork.2.html)
- [Linux kernel: cgroup v2](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html)
- [Python: free-threaded execution](https://docs.python.org/3/howto/free-threading-python.html)
