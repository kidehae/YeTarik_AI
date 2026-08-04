import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, streamAnswer, type ChatMessage, type ChatThread, type Source } from "./api";

type ChatContextValue = {
  threads: ChatThread[];
  activeId: string | null;
  messages: ChatMessage[];
  loadingThreads: boolean;
  loadingMessages: boolean;
  streaming: boolean;
  lastError: string | null;
  selectChat: (id: string | null) => void;
  newChat: () => Promise<void>;
  renameChat: (id: string, title: string) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  sendMessage: (question: string) => Promise<void>;
  retryLast: () => Promise<void>;
  refreshThreads: () => Promise<void>;
};

const ChatContext = createContext<ChatContextValue | null>(null);

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const lastQuestion = useRef<string | null>(null);

  const refreshThreads = useCallback(async () => {
    try {
      const list = await api.listChats();
      setThreads(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load conversations");
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    void refreshThreads();
  }, [refreshThreads]);

  const selectChat = useCallback((id: string | null) => {
    setActiveId(id);
    setMessages([]);
    setLastError(null);
    if (!id) return;
    setLoadingMessages(true);
    api
      .listMessages(id)
      .then((list) =>
        setMessages(
          list.map((m) => ({
            ...m,
            id: m.id ?? uid(),
            role: m.role === "user" ? "user" : "assistant",
          })),
        ),
      )
      .catch((err: unknown) =>
        toast.error(err instanceof Error ? err.message : "Could not load messages"),
      )
      .finally(() => setLoadingMessages(false));
  }, []);

  const newChat = useCallback(async () => {
    try {
      const chat = await api.createChat("New Conversation");
      if (chat?.id) {
        setThreads((prev) => [chat, ...prev]);
        setActiveId(chat.id);
        setMessages([]);
        setLastError(null);
      }
      void refreshThreads();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create a new chat");
    }
  }, [refreshThreads]);

  const renameChat = useCallback(async (id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const prev = threads;
    setThreads((t) => t.map((c) => (c.id === id ? { ...c, title: trimmed } : c)));
    try {
      await api.renameChat(id, trimmed);
      toast.success("Conversation renamed");
    } catch (err) {
      setThreads(prev);
      toast.error(err instanceof Error ? err.message : "Rename failed");
    }
  }, [threads]);

  const deleteChat = useCallback(
    async (id: string) => {
      try {
        await api.deleteChat(id);
        setThreads((t) => t.filter((c) => c.id !== id));
        if (activeId === id) {
          setActiveId(null);
          setMessages([]);
        }
        toast.success("Conversation deleted");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Delete failed");
      }
    },
    [activeId],
  );

  const runStream = useCallback(
    async (chatId: string, question: string) => {
      const assistantId = uid();
      setStreaming(true);
      setLastError(null);
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", streaming: true },
      ]);

      const patch = (fn: (m: ChatMessage) => ChatMessage) =>
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? fn(m) : m)));

      try {
        await streamAnswer(chatId, question, {
          onToken: (chunk) => patch((m) => ({ ...m, content: m.content + chunk })),
          onSources: (sources: Source[]) => patch((m) => ({ ...m, sources })),
        });
        patch((m) => ({
          ...m,
          streaming: false,
          content: m.content || "No response was returned.",
        }));
        void refreshThreads();
      } catch (err) {
        const message = err instanceof Error ? err.message : "The response stream failed";
        setLastError(message);
        patch((m) => ({
          ...m,
          streaming: false,
          error: true,
          content: m.content || message,
        }));
        toast.error(message);
      } finally {
        setStreaming(false);
      }
    },
    [refreshThreads],
  );

  const sendMessage = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || streaming) return;

      let chatId = activeId;
      if (!chatId) {
        try {
          const chat = await api.createChat("New Conversation");
          chatId = chat?.id ?? null;
          if (chat?.id) setThreads((prev) => [chat, ...prev]);
          if (chatId) setActiveId(chatId);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not start a conversation");
          return;
        }
      }
      if (!chatId) return;

      lastQuestion.current = text;
      setMessages((prev) => [...prev, { id: uid(), role: "user", content: text }]);
      await runStream(chatId, text);
    },
    [activeId, runStream, streaming],
  );

  const retryLast = useCallback(async () => {
    if (!activeId || !lastQuestion.current || streaming) return;
    setMessages((prev) => {
      const copy = [...prev];
      while (copy.length && copy[copy.length - 1]?.role === "assistant") copy.pop();
      return copy;
    });
    await runStream(activeId, lastQuestion.current);
  }, [activeId, runStream, streaming]);

  const value = useMemo(
    () => ({
      threads,
      activeId,
      messages,
      loadingThreads,
      loadingMessages,
      streaming,
      lastError,
      selectChat,
      newChat,
      renameChat,
      deleteChat,
      sendMessage,
      retryLast,
      refreshThreads,
    }),
    [
      threads,
      activeId,
      messages,
      loadingThreads,
      loadingMessages,
      streaming,
      lastError,
      selectChat,
      newChat,
      renameChat,
      deleteChat,
      sendMessage,
      retryLast,
      refreshThreads,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
