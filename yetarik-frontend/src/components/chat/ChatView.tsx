import { useEffect, useRef, useState } from "react";
import { Menu, RefreshCw, Send, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ChatSidebar } from "./ChatSidebar";
import { MessageBubble } from "./MessageBubble";
import { useChat } from "@/lib/chat-store";

const SUGGESTIONS = [
  "Tell me about Emperor Tewodros II",
  "History of the Zagwe Dynasty",
  "What happened at the Battle of Adwa?",
  "Who were the rulers of the Aksumite Empire?",
];

export function ChatView() {
  const { messages, streaming, sendMessage, loadingMessages, lastError, retryLast, activeId } =
    useChat();
  const [input, setInput] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const submit = (text: string) => {
    if (!text.trim() || streaming) return;
    setInput("");
    void sendMessage(text);
  };

  const isEmpty = messages.length === 0 && !loadingMessages;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 border-r border-sidebar-border md:block">
        <ChatSidebar />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Open conversations">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0">
              <SheetTitle className="sr-only">Conversations</SheetTitle>
              <ChatSidebar onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
          <p className="font-display text-lg font-semibold">YeTarik AI</p>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            {loadingMessages && (
              <p className="py-10 text-center text-sm text-muted-foreground">Loading messages…</p>
            )}

            {isEmpty && (
              <div className="flex flex-col items-center py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-warm text-primary-foreground shadow-elegant">
                  <ScrollText className="h-6 w-6" />
                </span>
                <h1 className="mt-6 text-3xl font-semibold">
                  {activeId ? "Ask your first question" : "Welcome to YeTarik AI"}
                </h1>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  Explore Ethiopian history with answers grounded in archival documents, complete
                  with page-level citations.
                </p>
                <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => submit(s)}
                      className="rounded-xl border border-border bg-card p-4 text-left text-sm transition-colors hover:border-gold hover:bg-accent"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-6">
              {messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
            </div>

            {lastError && !streaming && (
              <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
                <span className="text-destructive">{lastError}</span>
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => void retryLast()}>
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </Button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        <div className="border-t border-border bg-background px-4 py-4">
          <form
            className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-elegant"
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(input);
                }
              }}
              placeholder="Ask about Ethiopian history…"
              rows={1}
              className="max-h-40 min-h-11 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
            <Button type="submit" size="icon" disabled={streaming || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {streaming ? "YeTarik AI is writing…" : "Answers are grounded in archival sources."}
          </p>
        </div>
      </main>
    </div>
  );
}
