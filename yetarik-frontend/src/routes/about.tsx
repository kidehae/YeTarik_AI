import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Quote, ScrollText, Zap } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — YeTarik AI" },
      {
        name: "description",
        content:
          "YeTarik AI is a retrieval-augmented assistant that answers questions on Ethiopian history with page-level citations from archival documents.",
      },
      { property: "og:title", content: "About — YeTarik AI" },
      {
        property: "og:description",
        content: "How YeTarik AI grounds Ethiopian history answers in archival sources.",
      },
    ],
  }),
  component: AboutPage,
});

const FEATURES = [
  {
    icon: BookOpen,
    title: "Grounded in archives",
    body: "Every answer is retrieved from indexed historical documents rather than generated from memory alone.",
  },
  {
    icon: Quote,
    title: "Page-level citations",
    body: "Citation badges reveal the document, page number, and similarity score behind each response.",
  },
  {
    icon: Zap,
    title: "Real-time streaming",
    body: "Responses arrive word by word over a live stream, so you read as the assistant reasons.",
  },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to chat
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-warm text-primary-foreground shadow-elegant">
          <ScrollText className="h-6 w-6" />
        </span>
        <h1 className="mt-8 text-4xl font-semibold">About YeTarik AI</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          YeTarik — "history" in Amharic — is a research companion for Ethiopian history. It pairs a
          retrieval system over digitised archives with a conversational assistant, so questions
          about emperors, dynasties, battles, and everyday life return answers you can trace back to
          a page in a real document.
        </p>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-5">
              <f.icon className="h-5 w-5 text-gold" />
              <h2 className="mt-4 text-lg font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-16 text-2xl font-semibold">A note on accuracy</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Historical sources disagree, and retrieval is imperfect. Treat YeTarik AI as a research
          starting point: open the citation badges, check the referenced pages, and consult the
          original archives before relying on a claim.
        </p>

        <Link
          to="/"
          className="mt-10 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Start a conversation
        </Link>
      </main>
    </div>
  );
}
