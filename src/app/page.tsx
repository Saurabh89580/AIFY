import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { NodeIcon } from "@/components/node-icon";
import { Button } from "@/components/ui/button";
import { NODE_CATALOG, NODE_GROUPS } from "@/features/executions/node-catalog";
import { Reveal } from "@/features/landing/components/reveal";
import { WorkflowDemo } from "@/features/landing/components/workflow-demo";

const REPOSITORY_URL = "https://github.com/Saurabh89580/AIFY";

const BEHAVIOURS = [
  {
    title: "A failure doesn't start over",
    text: "Each node is a separate background step. Failed steps are tried again, and you can retry a failed run from the step that failed.",
  },
  {
    title: "Paths split on your data",
    text: "An If node checks a value and continues on one side. Everything on the other side is skipped, and the run says so.",
  },
  {
    title: "Branches run side by side",
    text: "A node starts as soon as the ones before it have finished, so two slow requests take as long as the slower one.",
  },
  {
    title: "You can always go back",
    text: "Every save is a version. Undo a change on the canvas, or restore how the workflow looked last week.",
  },
  {
    title: "You see it happen",
    text: "Nodes light up on the canvas while they run. Afterwards, open the run to read what each one returned and how long it took.",
  },
  {
    title: "Your keys stay yours",
    text: "API keys are encrypted before they are stored and never sent back to the browser. Stripe events must carry a valid signature.",
  },
];

const Page = () => (
  <div className="min-h-svh bg-background">
    <header className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-4">
      <Link href="/" className="mr-auto flex items-center gap-2 font-semibold">
        <Image src="/logos/icon.svg" alt="" width={28} height={28} />
        AIFY
      </Link>
      <Button variant="ghost" asChild>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild>
        <Link href="/signup">Sign up</Link>
      </Button>
    </header>

    <main>
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-20 md:pt-20">
        <Reveal className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">
            Draw the workflow. Watch it run.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Connect payments, forms, AI models and chat on one canvas. AIFY runs
            them in order and shows you what every step did.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/signup">
                Build a workflow
                <ArrowRightIcon className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={REPOSITORY_URL}>View the code</a>
            </Button>
          </div>
        </Reveal>
        <Reveal delay={0.15} className="mt-14">
          <WorkflowDemo />
        </Reveal>
      </section>

      <section className="border-y bg-muted/60">
        <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-6 py-20 md:grid-cols-2">
          {BEHAVIOURS.map(({ title, text }, index) => (
            <Reveal key={title} delay={(index % 2) * 0.1}>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-2 max-w-md text-muted-foreground">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <h2 className="text-2xl font-semibold">What you can connect</h2>
        </Reveal>
        <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {NODE_GROUPS.flatMap(({ types }) => types).map((type, index) => {
            const { label, description, icon } = NODE_CATALOG[type];
            return (
              <li key={type}>
                <Reveal
                  delay={(index % 3) * 0.06}
                  className="flex items-start gap-4"
                >
                  <span className="rounded-lg border bg-card p-2.5">
                    <NodeIcon icon={icon} />
                  </span>
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="block text-sm text-muted-foreground">
                      {description}
                    </span>
                  </span>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>
    </main>

    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <p>AIFY, built by Saurabh Singh Dhami</p>
        <a
          href={REPOSITORY_URL}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Source on GitHub
        </a>
      </div>
    </footer>
  </div>
);

export default Page;
