import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Check,
  Info,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  ScrollText,
  Trash2,
  X,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useChat } from "@/lib/chat-store";
import { displayName, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function ChatSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { threads, activeId, selectChat, newChat, renameChat, deleteChat, loadingThreads } =
    useChat();
  const { user, logout } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-warm text-primary-foreground">
              <ScrollText className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-lg leading-none font-semibold">YeTarik AI</p>
              <p className="mt-1 text-xs text-muted-foreground">Ethiopian history, sourced</p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <Button
          className="mt-4 w-full gap-2"
          onClick={() => {
            void newChat();
            onNavigate?.();
          }}
        >
          <Plus className="h-4 w-4" /> New Chat
        </Button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {loadingThreads && (
          <p className="px-3 py-2 text-xs text-muted-foreground">Loading conversations…</p>
        )}
        {!loadingThreads && threads.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground">
            No conversations yet. Start a new chat.
          </p>
        )}

        {threads.map((thread) => {
          const active = thread.id === activeId;
          if (editingId === thread.id) {
            return (
              <div key={thread.id} className="flex items-center gap-1 px-1">
                <Input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      void renameChat(thread.id, draft);
                      setEditingId(null);
                    }
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="h-8 text-sm"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => {
                    void renameChat(thread.id, draft);
                    setEditingId(null);
                  }}
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => setEditingId(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            );
          }

          return (
            <div
              key={thread.id}
              className={cn(
                "group flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "hover:bg-sidebar-accent",
              )}
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                onClick={() => {
                  selectChat(thread.id);
                  onNavigate?.();
                }}
              >
                <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                <span className="truncate">{thread.title || "Untitled conversation"}</span>
              </button>
              <button
                aria-label="Rename conversation"
                className="opacity-0 transition-opacity group-hover:opacity-70 hover:!opacity-100"
                onClick={() => {
                  setEditingId(thread.id);
                  setDraft(thread.title ?? "");
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                aria-label="Delete conversation"
                className="opacity-0 transition-opacity group-hover:opacity-70 hover:!opacity-100"
                onClick={() => setPendingDelete(thread.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="border-t border-sidebar-border p-3">
        <Link
          to="/about"
          className="mb-2 flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        >
          <Info className="h-4 w-4" /> About YeTarik AI
        </Link>
        <div className="flex items-center gap-2 rounded-lg px-2 py-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {displayName(user).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{displayName(user)}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button size="icon" variant="ghost" aria-label="Log out" onClick={logout}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the conversation and all of its messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) void deleteChat(pendingDelete);
                setPendingDelete(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
