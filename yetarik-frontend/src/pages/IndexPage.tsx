import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChatProvider } from "@/lib/chat-store";
import { ChatView } from "@/components/chat/ChatView";
import { useAuth } from "@/lib/auth";

export default function IndexPage() {
  const { user, booting } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!booting && !user) navigate("/login", { replace: true });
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
