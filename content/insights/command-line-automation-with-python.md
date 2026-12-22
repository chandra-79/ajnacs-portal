---
title: "Command-Line Automation with Python, Taught by a Cow"
description: "Learn subprocess properly with cowsay and lolcat: run a command, capture its output, pipe it onward, handle failure, and meet the two cows that never existed."
date: 2026-12-24
tags: ["Python", "Programming", "Automation", "Developer Tools"]
format: article
---

There are serious ways to learn how Python runs other programs. You could automate a backup. You could parse disk usage.

Or you could make a cow say it, in rainbow colors.

We're going with the cow. It uses exactly the same techniques, and when a backup script fails nobody laughs.

```text
 ____________________________
< subprocess.run() is my jam >
 ----------------------------
        \   ^__^
         \  (oo)\_______
            (__)\       )\/\
                ||----w |
                ||     ||
```

## Gather the herd

You need two small programs. `cowsay` prints an ASCII cow with a speech bubble. `lolcat` prints whatever you give it in rainbow colors. Civilization has peaked.

| System | Command |
| --- | --- |
| Debian or Ubuntu | `sudo apt install cowsay lolcat` |
| macOS or Linux with [Homebrew](https://brew.sh/) | `brew install cowsay lolcat` |
| Windows | [Install WSL](https://learn.microsoft.com/en-us/windows/wsl/install), then use the Ubuntu command |

On Debian and Ubuntu the programs land in `/usr/games`. If your shell says "command not found", add that folder to your `PATH`. Yes, the operating system has filed your cow under games. It isn't wrong.

## The one function you need

Python's [`subprocess`](https://docs.python.org/3/library/subprocess.html) module starts other programs. Its documentation recommends `run()` for everything it can handle, which is nearly everything:

```python
import subprocess

result = subprocess.run(
    ["cowsay", "Moo"],
    capture_output=True,
    text=True,
    check=True,
    timeout=10,
)
print(result.stdout)
```

Each argument earns its place:

- **A list, not a string.** `["cowsay", "Moo"]` hands the words straight to the program. No shell reads them, so nothing in them can turn into a command.
- **`capture_output=True`** brings the output back to Python and keeps it off the screen.
- **`text=True`** gives you a string. Without it you get bytes, and bytes make cows look like `b' _____\n< Moo >'`.
- **`check=True`** raises an exception if the command fails. Without it, failure is silent. Remember this one. It comes back to bite me in about 40 lines.
- **`timeout=10`** stops a stuck program from holding your script hostage.

That first point deserves a demonstration. Suppose a user types their own message, and the user is a menace:

```python
message = "Moo; rm -rf ~"

subprocess.run(["cowsay", message])               # the cow says something rude
subprocess.run(f"cowsay {message}", shell=True)   # please don't run this line
```

The first line gives you a cow reciting a threat. The second gives the threat to your shell, which takes things literally. Keep `shell=True` away from anything a person typed.

![A Python script passes a message to cowsay, captures plain text, then passes it to lolcat. An error at either program stops the script.](/images/techknowen-python-pipeline.svg "Python in the middle, checking both programs. The cow is on the left for tax reasons.")

## Confession: two of my cows were fake

The first version of this article shipped with a script that listed every available cow like this:

```python
result = subprocess.run(["cowsay", "-l"], capture_output=True, text=True)
return result.stdout.split()[1:]  # Remove the first line (header)
```

Read the comment, then read the code. The comment says "first *line*". The code removes the first *word*. The header is `Cow files in /usr/share/cowsay/cows:`, so on Ubuntu my list of cows began like this:

```text
['files', 'in', '/usr/share/cowsay/cows:', 'apt', 'bud-frogs', ...]
```

My script then dutifully asked for a cow named "files", a cow named "in", and a cow named after a directory. `cowsay` refused each time with an error. I hadn't used `check=True`, so Python shrugged, cleared the screen and showed nothing for a few seconds. I probably thought it was a dramatic pause.

Two lessons, both free:

1. A comment is a wish. Run the code and look.
2. Without `check=True`, a failure and a pause for effect look the same.

## The full parade

Here's the repaired version. Save it as `herd.py`:

```python
"""Parade every cow you own through lolcat."""
import shutil
import subprocess
import sys
import time


def require(*commands):
    missing = [name for name in commands if shutil.which(name) is None]
    if missing:
        sys.exit(f"Please install: {', '.join(missing)}")


def cow_names():
    result = subprocess.run(
        ["cowsay", "-l"], capture_output=True, text=True, check=True, timeout=10
    )
    lines = result.stdout.splitlines()
    if lines and lines[0].startswith("Cow files in"):
        lines = lines[1:]
    return " ".join(lines).split()


def moo(cow, message):
    speech = subprocess.run(
        ["cowsay", "-f", cow, message],
        capture_output=True, text=True, check=True, timeout=10,
    )
    subprocess.run(["lolcat"], input=speech.stdout, text=True, check=True, timeout=30)


def main():
    require("cowsay", "lolcat")
    for cow in cow_names():
        print("\033[2J\033[H", end="", flush=True)
        moo(cow, f"Hello, I am {cow}")
        time.sleep(1.5)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nThe herd has gone home.")
```

Run it with `python3 herd.py` and press Ctrl+C when you've had enough cow. I tested it on Ubuntu with Python 3.13. Preview the parade before you share your screen at work, though. Some cow collections were assembled by people with no HR department.

Three details are worth stealing for real scripts:

- **`shutil.which()`** checks that the tools exist and says so politely. The alternative is a `FileNotFoundError` and a stack trace.
- **`input=speech.stdout`** feeds one program's output to the next. For small text this is simpler than wiring two `Popen` objects together. Save `Popen` for output that is huge or never ends.
- **`KeyboardInterrupt`** is handled, because someone will always press Ctrl+C.

## Swap the cow for something useful

The pattern is always the same: check the tool exists, run it with a list, set a timeout, insist on success, read the output. Here's the grown-up version, which reports the size of a folder:

```python
result = subprocess.run(
    ["du", "-sk", "/var/log"],
    capture_output=True, text=True, timeout=60,
)
if result.returncode != 0:
    print("Some folders could not be read:", result.stderr.strip())
if result.stdout:
    kilobytes = int(result.stdout.split()[0])
    print(f"/var/log is using {kilobytes / 1024:.1f} MB")
```

Notice there's no `check=True` here. `du` returns an error code if it can't open even one folder, yet its total is still useful. Deciding what counts as failure is your job. The cow can't do it for you.

One last tip: before you call another program, check whether Python already does the job. `pathlib`, `shutil` and `zipfile` cover a lot of ground without starting anything. There is, regrettably, no standard library module for cows.

## Your turn

Make the script greet you by name each morning. Then make it read the day's first calendar entry. Congratulations: you've built an enterprise notification platform with a bovine front end.

*Have a pile of scripts that only one person dares to run? [Happy to help tame them.](/contact/)*

*First published on TechKnowen on 26 February 2025. Rewritten and retested in December 2026. Two fictional cows were removed.*

## References

- [subprocess: subprocess management](https://docs.python.org/3/library/subprocess.html) (Python documentation)
- [shutil.which](https://docs.python.org/3/library/shutil.html#shutil.which) (Python documentation)
- [cowsay-org, the maintained fork of cowsay](https://github.com/cowsay-org/cowsay) (GitHub)
- [How to install Linux on Windows with WSL](https://learn.microsoft.com/en-us/windows/wsl/install) (Microsoft Learn)
