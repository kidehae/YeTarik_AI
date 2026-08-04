import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ChatProvider } from "@/lib/chat-store";
import { ChatView } from "@/components/chat/ChatView";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "YeTarik AI — Ethiopian History Chat Assistant" },
      {
        name: "description",
        content:
          "Chat with YeTarik AI to explore Ethiopian history with sourced, citation-backed answers from archival documents.",
      },
      { property: "og:title", content: "YeTarik AI — Ethiopian History Chat Assistant" },
      {
        property: "og:description",
        content: "Sourced, citation-backed answers about Ethiopian history, in real time.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, booting } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!booting && !user) void navigate({ to: "/login", replace: true });
  }, [booting, user, navigate]);

  if (booting || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading YeTarik AI…</p>
      </div>
    );
  }

  return (
    <ChatProvider>
      <ChatView />
    </ChatProvider>
  );
}
