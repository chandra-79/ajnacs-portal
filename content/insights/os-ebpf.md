---
title: "eBPF: The Future of Linux Observability and Security"
description: "What eBPF is, how it lets you observe a running Linux kernel safely, and how to start with bpftrace, BCC, Cilium and Falco, including the limits to know."
date: 2027-10-18
tags: ["Programming", "Fundamentals"]
series: "Linux: A Complete Practical Course"
seriesOrder: 25
format: article
---

eBPF lets you run small programs inside the Linux kernel without changing the kernel or loading a custom module. You can use it to see what a busy system is really doing, to handle network traffic and to watch for suspicious behavior.

What you can do depends on your kernel version, its configuration and your privileges. And although the kernel checks each program first, tracing still has a cost, so measure it.

## What eBPF is

BPF first appeared in the early 1990s as a fast way to filter network packets. eBPF extends the idea to many other places in the kernel.

Here is what happens when you load a program:

1. The **verifier** checks it. The program must finish, and it may not read memory it should not.
2. A compiler usually turns it into native machine code, so it runs fast.
3. The program is attached to a **hook**: a point in the kernel, in an application or in the network path.
4. Each time that point is reached, the program runs.

A program can:

- read kernel data
- keep counts and other results in *maps*, which are small tables in kernel memory
- call a limited set of kernel functions
- send data to a tool running outside the kernel

The verifier prevents many mistakes. It does not prove that your program is cheap to run, that its logic is right or that the kernel itself has no bugs.

## Why eBPF changes everything

Before eBPF, you had three main options:

- **Kernel modules** can do anything, including crash the machine, and they often break when the kernel changes.
- **Tools such as `strace`** follow every system call of a process and can slow it down badly.
- **Built-in tracepoints** are safe and stable, but limited to the places the kernel developers chose.

eBPF adds something new:

- you can observe many places in the kernel and in applications without restarting anything
- you can count and summarize inside the kernel, and send out only the result
- with BTF and CO-RE, described below, one program can work on several kernel versions

Larger products build on this. Cilium uses it for Kubernetes networking, and Falco can use it to detect suspicious activity. Both have their own requirements for kernel versions and settings.

## bpftrace: quick questions

`bpftrace` is a small scripting language, a little like awk, for asking the kernel a question right now.

```bash
# Install
apt install bpftrace

# "Hello, world" — trace all execve calls
sudo bpftrace -e 'tracepoint:syscalls:sys_enter_execve { printf("%s execve\n", comm); }'

# Count syscalls by process name, 10-second snapshot
sudo bpftrace -e 'tracepoint:raw_syscalls:sys_enter { @[comm] = count(); } interval:s:10 { print(@); clear(@); exit(); }'

# Use maintained BCC tools for TCP and block-I/O investigations; inspect
# supported options and kernel compatibility before tracing.

# File opens by process
sudo bpftrace -e '
tracepoint:syscalls:sys_enter_openat {
  printf("%-16s %s\n", comm, str(args->filename));
}'

# Discover available user-space symbols before choosing a uprobe.
# Python symbols may live in a shared library rather than this executable.
sudo bpftrace -l 'uprobe:/usr/bin/python3:*'
# A real process-specific probe also needs an appropriate PID filter and bounded duration.

# List available tracepoints
sudo bpftrace -l 'tracepoint:*'
sudo bpftrace -l 'tracepoint:syscalls:*'
sudo bpftrace -l 'kprobe:*tcp*'
```

## BCC: ready-made tools

BCC (BPF Compiler Collection) provides Python/Lua wrappers around eBPF programs, plus a collection of pre-written tools.

```bash
# Install
apt install bpfcc-tools linux-headers-$(uname -r)

# Pre-built tools in BCC (most useful ones):
execsnoop-bpfcc      # trace new process executions
opensnoop-bpfcc      # trace file opens
tcplife-bpfcc        # TCP connection duration
tcptop-bpfcc         # top TCP connections by bandwidth
biolatency-bpfcc     # disk I/O latency histogram
biosnoop-bpfcc       # per-I/O latency trace
runqlat-bpfcc        # CPU run queue latency histogram
profile-bpfcc        # CPU flame graph sampling
funclatency-bpfcc    # function call latency histogram
offcputime-bpfcc     # off-CPU time analysis

# Usage examples
sudo execsnoop-bpfcc                          # show all exec calls system-wide
sudo opensnoop-bpfcc -p 1234                 # file opens for PID 1234
sudo tcplife-bpfcc                            # show completed TCP connections
sudo biolatency-bpfcc -d nvme0n1 10 1        # one 10-second disk-latency interval
sudo runqlat-bpfcc 10 1                      # one 10-second scheduler-latency interval
sudo profile-bpfcc -F 99 -a 30              # CPU sampling for 30 seconds
```

## eBPF for networking: XDP and Cilium

XDP (eXpress Data Path) runs a program on network packets very early, before most of the network code sees them. That makes it useful for dropping unwanted traffic quickly. The speed you get depends on your network card, its driver and what the program does.

```bash
# Inspect an approved test interface; substitute its actual name.
ip -details link show dev test0
# Loading requires a reviewed object, supported mode, and explicit attachment scope.
# The object determines packet behavior; its filename does not prove a safe policy.
# Keep the prior attachment and a tested recovery path before replacing any program.
```

**Cilium** provides networking for Kubernetes. It can:

- replace `kube-proxy`, when it is configured to
- apply rules based on what a workload *is* (its labels) instead of its IP address
- allow only certain HTTP paths, using a proxy for that part
- show you the traffic, through a tool called Hubble

```bash
# Install Cilium in a Kubernetes cluster
helm repo add cilium https://helm.cilium.io/
# Follow the version-specific installation guide for your cluster;
# do not replace an existing CNI with an unreviewed generic install command.

# Inspect Cilium deployment health; verify replacement mode separately.
cilium status --verbose
# Shows: eBPF programs loaded, policies, endpoints

# Check Hubble (the observability layer)
hubble observe --last 50
hubble observe --namespace production --protocol http
```

## eBPF for security: Falco

Falco watches events such as system calls and raises an alert when one matches a rule. It tells you about a problem; it does not stop it. What it can see depends on its rules and on whether any events are lost.

```bash
# Illustrative Falco installation in an approved test cluster.
# Review chart version, privileges, kernel support, and values before installing.
helm repo add falcosecurity https://falcosecurity.github.io/charts
helm install falco falcosecurity/falco \
    --set driver.kind=modern_ebpf \
    --namespace falco --create-namespace

# Example Falco rules (detect common attack patterns)
# - container running shell (interactive shell in a container)
# - writing to /etc from a container
# - outbound connection to unexpected IP
# - chmod of sensitive files
# - ptrace from a container

# Check Falco alerts
kubectl logs -n falco -l app.kubernetes.io/name=falco
```

## BTF and CO-RE: Portability across kernel versions

Kernel data structures change between versions. A program built for one kernel might read the wrong field on another, so many tools used to compile themselves on every machine.

**BTF** is a description of the kernel's types, and **CO-RE** ("compile once, run everywhere") uses it to adjust a program when it is loaded. This solves the layout problem. It cannot add a feature that an older kernel does not have.

```bash
# Check if your kernel has BTF support
ls /sys/kernel/btf/vmlinux   # exists = BTF available

# Check kernel eBPF capabilities
sudo bpftool feature
# Shows: supported program types, helper functions, map types

# Check loaded eBPF programs
sudo bpftool prog list
# Replace 42 with an existing program ID reported by the preceding listing.
sudo bpftool prog show id 42

# Check eBPF maps
sudo bpftool map list
```

## The road from here

You do not need to write eBPF programs to benefit from them. A good order to learn in is:

1. Start with `bpftrace` one-liners to answer real questions.
2. Move on to the ready-made BCC tools for disks, network and CPU scheduling.
3. If you run Kubernetes, compare Cilium with your current networking.
4. If you need to detect threats at run time, try Falco with a few rules of your own.
5. Write your own programs, with libbpf and CO-RE, only when nothing else answers your question.

That completes the path from basic shell commands to the kernel features behind modern infrastructure. The rest of this lesson is about using these tools carefully.

## Begin with a diagnostic question

An eBPF tool is useful when it can observe a mechanism relevant to the problem. “Why is this request slow?” is still too broad for a first probe. A more focused question might be whether the process waits for CPU scheduling, spends time in a particular syscall, or experiences block-I/O latency. Select a tool whose event definition matches that question and whose output you can interpret.

Start with existing application and host metrics when they can answer the question cheaply. A process-level CPU profile, a queue metric, or a database plan may be more direct than kernel instrumentation. eBPF complements those tools. It does not make every other profiler obsolete, and a lower-level observation is not automatically a better explanation of a business-level symptom.

Document the workload and collection window. A trace taken during an idle period may not explain a peak-load incident. A short sample can miss rare events. A system-wide probe can include unrelated processes and make one application's behavior look worse than it is. Filter by an appropriate process, cgroup, or workload identity where the tool supports it, and state what the filter excludes.

## Worked example: event volume versus aggregated output

Suppose a hypothetical probe observes 50,000 events per second for ten seconds. That produces 500,000 observed events. If user space receives a 64-byte record for every event, the payload alone is 32,000,000 bytes, or 32 decimal megabytes, before transport and formatting overhead. If the program instead maintains 100 aggregate entries of 32 bytes each and exports them once, the aggregate payload is 3,200 bytes.

The chart compares 32,000,000 and 3,200 payload bytes. This is synthetic arithmetic, not a benchmark or a claim that aggregation makes tracing free. The kernel program still executes for each event, map updates have cost, and the aggregate may lose details needed for diagnosis. The example shows why output design matters when the event rate is high.

For a real experiment, measure application throughput and latency with and without the probe under comparable load. Record CPU use, memory use, event loss, and output volume. Repeat enough runs to distinguish a stable effect from background variation. Report the kernel, tool version, probe, filter, and workload so that another operator can understand the result's scope.

## The verifier is a boundary, not an operational guarantee

The verifier checks whether a program obeys supported safety constraints before loading. Modern kernels support bounded forms of iteration and other constructs under specific rules; “eBPF has no loops” is an oversimplification. A program can be rejected because the verifier cannot establish the required property even when its author believes it is safe. Read the verifier log and the documentation for the target kernel rather than weakening controls to force a load.

A verified program can still be logically wrong. A network program may drop legitimate traffic, a tracing program may count the wrong event, and a security rule may miss the behavior it intends to detect. Kernel implementation bugs and resource pressure also remain possible. Treat deployment of a persistent eBPF program as a software change with review, testing, observability, and rollback.

Privileges differ by kernel, configuration, and operation. Do not assume that a broad administrative capability is the only way to run a tool, or that an unprivileged user can load every program type. Check the supported capability model and the organization's policy. A tracing agent may gain visibility into filenames, process arguments, network metadata, or other sensitive information, so access and retention deserve explicit controls.

## Choose stable attachment points when possible

Tracepoints expose named events and fields intended for tracing, while kprobes attach to implementation details that can change across kernel builds. Uprobes depend on the target binary, symbols, optimization, and runtime behavior. A function that is inlined or absent may not be attachable under the name used in an example. List available probes and inspect their arguments on the actual host before collecting data.

CO-RE improves portability by allowing supported accesses to adapt to target type information. It does not add a helper or hook that the target kernel lacks. A field may have changed meaning, a feature may be disabled, or a vendor kernel may behave differently. A compatibility test matrix should include the kernel families and configurations operated, not merely one development laptop.

Prefer maintained tools for complicated subsystem measurements. A block-I/O latency probe needs correct pairing of start and completion events, handling of reused identifiers, and cleanup of state. A short one-liner can look convincing while silently missing a path. Inspect the tool's event definition and known limitations before using its histogram as evidence of storage latency.

## Histograms, samples, and missing events

A histogram bucket represents a range, not a precise measurement at its label. Do not derive an exact percentile from coarse buckets without acknowledging the approximation. Keep units explicit: nanoseconds, microseconds, and milliseconds differ by factors of a thousand. A tracing tool may report time spent off CPU, which includes more than storage waiting, or scheduler delay, which is different from total request latency.

Event loss can bias an investigation. If a ring buffer fills during the busiest period, the retained events may underrepresent precisely the condition being studied. Inspect drop counters and the tool's warnings. Increasing a buffer may help but also consumes memory and does not fix an output consumer that cannot keep up indefinitely. Aggregation or narrower filtering may be a better design.

Sampling adds another limitation. A CPU sample profile estimates where sampled execution occurred; it is not an exact accounting of every function call. Very short or infrequent activity may be missed. State the sampling rate and duration, and avoid presenting the absence of a sample as proof that a path never ran.

## A bounded tracing lab

Use a disposable Linux VM with a supported bpftrace package and no sensitive workload. Record uname output and the tool version. List a supported syscall tracepoint, then count events for a short, fixed interval while running a known local command. Prefer an aggregate count over printing every event. Stop the probe and verify that its process has exited before changing the workload.

Repeat the experiment with a different command and explain why the count changes. The exercise is about relating an event definition to behavior, not about obtaining a universal syscall count. Shell startup, dynamic linking, locale, and library versions can alter the observed events. Preserve the command and environment description with the result.

Next, deliberately choose a filter that excludes the workload and observe an empty result. This demonstrates that “nothing observed” can mean an incorrect filter rather than an absence of activity. Inspect the available fields before using a process name as identity; names can be truncated or shared. Where supported, a cgroup or exact process identifier can provide a more suitable scope, with its own lifecycle caveats.

## Networking and security require separate rollout discipline

An XDP program can affect traffic before much of the normal network stack, depending on the attachment mode and driver support. A faulty drop rule can make a host unreachable. Rehearse attachment and removal on an isolated interface with an independent recovery route. Do not attach an unspecified object file to a production interface merely to follow an observability tutorial.

Cilium deployment and kube-proxy replacement depend on cluster configuration and supported migration procedures. Installing a chart is not proof that replacement is enabled or that all service paths work. Test DNS, service access, network policy, ingress, egress, and failure recovery in the intended configuration. Existing connection state may not transfer between datapaths during a migration.

Runtime detection tools such as Falco need an alerting workflow as well as a driver. Test a harmless event that should match a rule, verify that the alert reaches the intended destination, and inspect event-loss metrics. Tune exceptions narrowly and retain the reason. A quiet dashboard can mean normal behavior, an overly broad exception, missing events, or a broken notification path.

The practical takeaway is to connect every probe to a question, every number to a collection method, and every persistent program to an operating owner. eBPF offers powerful visibility and control, but dependable use requires the same engineering discipline as any other privileged component of the system.

## Sources and further reading

- [Linux kernel · libbpf overview](https://docs.kernel.org/bpf/libbpf/libbpf_overview.html)
- [bpftrace · Language reference 0.24](https://bpftrace.org/docs/release_024/language)
- [Cilium · Kube-proxy replacement](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/)
- [Falco · Kubernetes deployment](https://falco.org/docs/setup/kubernetes/)
