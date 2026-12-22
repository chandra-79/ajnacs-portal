---
title: "Children of the JVM: How New Languages Burst Out of Java"
description: "Groovy, Scala, Clojure and Kotlin all grew inside the Java Virtual Machine, broke out in their own shapes, and then taught Java how to change. Here is the family story, and where each language stands in late 2026."
date: 2026-12-03
tags: ["Java", "JVM", "Programming"]
format: article
---

## A strange kind of family

Java did not just raise one language. It carried a whole brood, and several of them broke out, grew up fast, and went on to tell their mother how to live.

Think of the old science-fiction film scene. A creature grows quietly inside a host, feeding on everything the host eats. One day it bursts out, small and odd-looking, and within weeks it is taller than everyone in the room. That is roughly the story of the languages born on the Java Virtual Machine.

Keep three roles in mind as you read:

- **The mother** is Java the language: steady, verbose, careful, a little slow to change.
- **The womb** is the JVM: the runtime, the garbage collector, the JIT compiler and thirty years of libraries. This is what every child feeds on.
- **The children** are Groovy, Scala, Clojure, Kotlin and their smaller siblings. Each one eats the same food as the mother, but grows into a different shape.

The twist in this family story is a happy one. The mother did not die when the children burst out. She watched them, learned from them, and slowly grew new limbs of her own.

In the picture at the top of this post, each child cracks through the JVM's wall and grows its own way. Kotlin, marked in color, is the one that took over a room of the house. The dashed path shows the best ideas traveling back to the mother.

## Why the JVM made such a good host

The JVM never cared which language wrote the bytecode it runs. That one fact is why so many children could grow inside it.

When Sun shipped Java in 1995, the plan was "write once, run anywhere". The Java compiler turns source code into `.class` files full of bytecode, and the JVM runs that bytecode on any machine. But the JVM only reads bytecode. If you can write a compiler that produces valid class files, the JVM will happily run your language too, with no questions asked.

So a new language got four gifts on day one:

1. **A fast engine.** The HotSpot JIT compiler had years of tuning behind it. A new language got that speed for free.
2. **A garbage collector.** Nobody had to write their own memory manager.
3. **Every Java library ever written.** Database drivers, web servers, logging, XML, messaging. A baby language could call all of it from its first day.
4. **A ready audience.** Millions of Java developers already had the JVM installed at work.

One more gift came later. In Java 7 (2011), the JVM added the `invokedynamic` instruction. It was built mainly for the dynamic children like Groovy and JRuby, so they could call methods without heavy reflection tricks. Java itself later used it for lambdas. That is the first sign of the family pattern: something built for the children ended up feeding the mother.

## The first hatchlings: Groovy, Jython, JRuby

The first children were scripting languages, and they were born out of plain impatience with how much typing Java needed.

In the early 2000s, writing a small Java program meant a class, a `public static void main`, getters, setters and checked exceptions. People who had used Python or Ruby wanted that lighter feel without leaving the JVM.

- **Jython** (late 1990s) put Python on the JVM. It was useful for scripting Java apps, but it stayed on Python 2 for years and slowly faded.
- **JRuby** put Ruby on the JVM. It had a real moment around 2008 to 2012, when teams ran Rails apps on JVM servers for better threads and deployment. It is still maintained today, but it is a niche choice.
- **Groovy** (2003) was the one that stuck. It looked almost like Java, so a Java developer could read it on day one, but it dropped the semicolons, added closures and made lists and maps feel natural.

Groovy found its home in build and test tooling. Gradle build scripts were written in Groovy for years, Jenkins pipelines still are, and the Spock testing framework is a favorite in many Java shops. It is still alive and well: [Apache Groovy 5.0](https://groovy-lang.org/releasenotes/groovy-5.0.html) supports JDK 11 to 25, and it now adds more than 2000 helper methods to over 150 JDK classes. In our story, Groovy is the cheerful first child who never left the house. It helps with chores and gets along with everyone.

## Scala: the clever child who argued at the dinner table

Scala was the first child to openly say that its mother was doing things wrong, and it was right about most of them.

Martin Odersky released Scala in 2004. He was no outsider. He had worked on Java generics and wrote the compiler that became `javac` in Java 1.3. So Scala was born from someone who knew the mother very well and had ideas she was not ready for.

Scala mixed object-oriented and functional programming. From the start it had:

- functions as values, years before Java had lambdas
- immutable collections as the default
- pattern matching and case classes
- type inference, so you wrote far fewer type names
- traits, a richer form of interfaces

Around 2010 to 2015 Scala was the exciting place to be. Twitter moved parts of its backend to it. Apache Spark and Apache Kafka were written in it. Akka brought the actor model for concurrency. If you worked in big data then, you probably met Scala.

Then the child got complicated. Implicits, heavy type-level tricks and long compile times scared away many teams. Binary breaks between 2.x versions made upgrades painful. Kafka slowly moved its newer code to Java.

Scala 3 (2021) was a cleaner rebirth. Today [Scala 3.9 is the long-term support line](https://endoflife.date/scala), released in September 2026 (Scala 3.10 followed in October as the newest feature release), and a [2026 community survey](https://devnewsletter.com/p/state-of-scala-2026/) describes a small but well-paid niche. The clever child did not take over the house, but nearly every idea it shouted at dinner is now part of the mother's own cooking.

## Clojure: the quiet one who looks nothing like the family

Clojure is the child that came out looking completely alien, all parentheses, and still turned out to be one of the most thoughtful members of the family.

Rich Hickey released Clojure in 2007. It is a Lisp, so code looks like `(map inc [1 2 3])` rather than anything Java-shaped. Hickey's big idea was that shared, changing state is the root of most bugs. So in Clojure, data is immutable by default, and the language gives you careful tools (atoms, refs, agents) for the rare places where things must change.

Clojure never tried to win a popularity contest. It found loyal users in finance, data work and companies like Nubank, which runs a huge banking platform on it. It also has ClojureScript, which runs the same ideas in the browser.

What makes Clojure interesting today is how closely it still holds its mother's hand. The [Clojure 1.12 release](https://clojure.org/news/2024/09/05/clojure-1-12-0) was mostly about smoother Java interop: Java methods can now be passed around as plain functions. The [current stable release is 1.12.8](https://clojure.org/releases/downloads), and the team now recommends running it on Java 25.

## Kotlin: the child who took over a whole room of the house

Kotlin is the one child that truly pushed its mother aside, at least on Android.

JetBrains, the company behind IntelliJ IDEA, began work on Kotlin in 2010, unveiled it in 2011 and shipped 1.0 in 2016. Their goal was practical, not academic. They wanted a better Java for their own huge codebase, one that compiled fast, worked with their existing Java code line by line, and fixed the daily annoyances.

Kotlin's main gifts were simple ones that developers felt on the first day:

- **Null safety in the type system.** `String` and `String?` are different types, so most `NullPointerException` bugs are caught at compile time.
- **Data classes**, so a plain value class is one line instead of fifty.
- **Extension functions**, smart casts and sensible defaults.
- **Coroutines**, a friendly way to write async code that reads top to bottom.
- **Full two-way interop.** Kotlin and Java files can live side by side in the same project.

The moment the alien burst out was Google I/O 2017. Google [announced official Kotlin support for Android](https://android-developers.googleblog.com/2022/08/celebrating-5-years-of-kotlin-on-android.html), and in 2019 it went further and declared Android [Kotlin-first](https://developer.android.com/kotlin/first). Jetpack Compose, Android's modern UI toolkit, works only in Kotlin.

Kotlin also grew up fast. Kotlin 2.0 (May 2024) brought the new K2 compiler, and [Kotlin 2.3](https://kotlinlang.org/docs/whatsnew23.html), released in December 2025, added Java 25 support. [Kotlin 2.4](https://kotlinlang.org/docs/whatsnew24.html) followed in June 2026 with stable context parameters and Java 26 support, and Kotlin 2.5.0 shipped on 2 December 2026. It is now used for Spring Boot backends too, and Kotlin Multiplatform lets teams share code across Android, iOS, desktop and web.

## How the children changed their mother

Almost every big Java feature of the last twelve years is something one of the children proved first. The mother watched, waited, and then took the idea in her own careful way.

For a long stretch, Java moved slowly. Java 6 (2006) to Java 7 (2011) took five years, and Java 8 came three years after that. During that gap, Scala, Groovy and later Kotlin showed developers what a friendlier JVM language felt like. Many Java teams felt left behind. That pressure mattered.

In 2017 Java switched to a release every six months. Since then it has borrowed steadily:

| Java feature | Java version | Where the idea was already living on the JVM |
| --- | --- | --- |
| Lambdas and streams | Java 8 (2014) | Groovy closures, Scala functions and collections |
| Local type inference (`var`) | Java 10 (2018) | Scala `val`/`var`, Kotlin `val`/`var` |
| Switch expressions | Java 14 (2020) | Scala `match`, Kotlin `when` |
| Text blocks (multi-line strings) | Java 15 (2020) | Groovy and Scala triple-quoted strings |
| Records | Java 16 (2021) | Scala case classes, Kotlin data classes |
| Sealed classes | Java 17 (2021) | Scala sealed traits, Kotlin sealed classes |
| Pattern matching for switch and record patterns | Java 21 (2023) | Scala pattern matching |
| Virtual threads | Java 21 (2023) | Kotlin coroutines and Akka showed demand for cheap concurrency |
| Compact source files, `void main()` | Java 25 (2025) | Groovy scripts, Kotlin top-level functions |

To be fair to the mother, she rarely copied exactly. Virtual threads, for example, keep the plain blocking style that Java developers already know, instead of asking them to learn async keywords. Records are deliberately simpler than Scala case classes. Java's habit is to wait until an idea has been tested in the wild, then build a version that will still work in twenty years.

The newest long-term support mother, [Java 25](https://www.infoq.com/news/2025/09/java25-released/), arrived on 16 September 2025 as the first long-term support release since Java 21, with 18 JEPs. Feature releases kept coming after it: [Java 27](https://www.oracle.com/news/announcement/oracle-releases-java-27-and-strengthens-post-quantum-cryptography-support-2026-09-15/) shipped on 15 September 2026, and Project Valhalla is now previewing in JDK 28 early-access builds. Java 25 even lets beginners write a program with just `void main()`. [Groovy 5 supported that same style](https://heise.de/-10421922) right away, which is a nice reversal: now the child copies the mother.

One gap remains. Java still has no built-in null safety like Kotlin's `String?`. Work on null-restricted types is under way as part of Project Valhalla, but it has not shipped yet.

## Where the children won, and where the mother held on

Only one child truly replaced Java in a big area, and that is Kotlin on Android. Everywhere else, the children found their own rooms while Java kept the main house.

| Language | Born | Status in late 2026 | Where it beat or replaced Java | Where Java still rules |
| --- | --- | --- | --- | --- |
| Kotlin | 2011 (1.0 in 2016) | Kotlin 2.5 line (2.5.0 shipped December 2026), very active | Android apps (Kotlin-first since 2019); popular for new Spring services | Large existing enterprise codebases |
| Scala | 2004 | Scala 3.9 LTS and 3.10, small but strong community | Data engineering (Spark), functional backends | General enterprise work; Kafka's newer code |
| Groovy | 2003 | Groovy 5.x, stable | Jenkins pipelines, Spock tests, scripting | Application code itself |
| Clojure | 2007 | 1.12.8, slow and steady by design | Data-heavy and finance systems that value immutability | Almost everywhere else |
| JRuby | 2001 | Maintained, niche | Running Ruby apps on JVM servers | Most JVM work |
| Jython | 1997 | Largely faded | Older scripting inside Java tools | Most JVM work |

A few honest notes on this picture:

- **Gradle is a good example of a child moving rooms.** Gradle builds were Groovy for years. Kotlin DSL is now the default for new Gradle projects, so one child quietly passed a room to another.
- **Java itself got more popular with its children around.** Many teams that once moved to Scala for nicer code now find modern Java good enough and easier to hire for.
- **The JVM is the real winner.** Every language on this table depends on it. Improvements like faster garbage collectors and virtual threads help all the children at once.

## Closing thoughts: a family, not a horror film

The alien-birth picture is fun, but the ending is kinder than the film. The children burst out, yes. Yet none of them killed the host, because all of them still need her to live.

If you are choosing today, a simple rule of thumb works well:

- Building an Android app: start with Kotlin.
- Building a typical backend service: modern Java (21 or 25) or Kotlin are both sound choices. Pick what your team reads most easily.
- Doing heavy data work or love functional style: Scala or Clojure will reward the effort.
- Writing build scripts, pipelines or tests: Groovy still earns its keep.

The best part of the story is that you are not really choosing between enemies. You can mix Java and Kotlin in the same project, call Java libraries from Clojure, and run all of them on the same JVM. It is one big, slightly odd-looking family sitting around the same table.

## References and further reading

**Sources used for this article**

- [Android's Kotlin-first approach](https://developer.android.com/kotlin/first) (Android Developers)
- [Celebrating 5 years of Kotlin on Android](https://android-developers.googleblog.com/2022/08/celebrating-5-years-of-kotlin-on-android.html) (Android Developers Blog, 2022)
- [What's new in Kotlin 2.3.0](https://kotlinlang.org/docs/whatsnew23.html) (kotlinlang.org)
- [Kotlin releases](https://kotlinlang.org/docs/releases.html) (kotlinlang.org)
- [Kotlin K2 compiler migration guide](https://kotlinlang.org/docs/k2-compiler-migration-guide.html) (kotlinlang.org)
- [Java 25 released](https://www.infoq.com/news/2025/09/java25-released/) (InfoQ, September 2025)
- [Oracle Releases Java 25](https://www.oracle.com/news/announcement/oracle-releases-java-25-2025-09-16/) (Oracle press release)
- [Oracle Releases Java 27](https://www.oracle.com/news/announcement/oracle-releases-java-27-and-strengthens-post-quantum-cryptography-support-2026-09-15/) (Oracle press release, September 2026)
- [A Java Champion's guide to JDK 25 features](https://www.azul.com/blog/a-java-champions-guide-to-jdk-25-features/) (Azul)
- [Scala release history](https://endoflife.date/scala) (endoflife.date)
- [State of Scala 2026](https://devnewsletter.com/p/state-of-scala-2026/) (Dev Newsletter, February 2026)
- [Release notes for Groovy 5.0](https://groovy-lang.org/releasenotes/groovy-5.0.html) (groovy-lang.org)
- [Apache Groovy 5.0 brings compact source notations](https://heise.de/-10421922) (heise online)
- [Clojure 1.12.0 release notes](https://clojure.org/news/2024/09/05/clojure-1-12-0) (clojure.org)
- [Clojure downloads and current release](https://clojure.org/releases/downloads) (clojure.org)

**Further reading**

- [JEP 0: the JEP index](https://openjdk.org/jeps/0) (OpenJDK): every Java feature proposal, with the reasoning behind it
- [JEP 444: Virtual Threads](https://openjdk.org/jeps/444) (OpenJDK)
- [JEP 395: Records](https://openjdk.org/jeps/395) (OpenJDK)
- [Project Valhalla](https://openjdk.org/projects/valhalla/) (OpenJDK): value classes and the road to null-restricted types
- [JSR 292: invokedynamic](https://jcp.org/en/jsr/detail?id=292) (Java Community Process)
- [Kotlin documentation](https://kotlinlang.org/docs/home.html) and [Kotlin for Java developers](https://kotlinlang.org/docs/java-to-kotlin-idioms-strings.html)
- [Scala 3 Book](https://docs.scala-lang.org/scala3/book/introduction.html) (scala-lang.org)
- [Rationale for Clojure](https://clojure.org/about/rationale) by Rich Hickey (clojure.org)
- [Groovy documentation](https://groovy-lang.org/documentation.html) (groovy-lang.org)
