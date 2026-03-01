import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { streamChat } from "@/lib/streamChat";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { MessageCircle, Send, Brain, Loader2, Sparkles, Bot, User } from "lucide-react";

interface ChatMessage { role: "user" | "assistant"; content: string; }

export default function ChatView() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || isStreaming) return;
    const userMsg = input.trim();
    setInput("");
    const newMsgs: ChatMessage[] = [...messages, { role: "user", content: userMsg }];
    setMessages(newMsgs);
    setIsStreaming(true);
    let assistantSoFar = "";

    await streamChat({
      messages: newMsgs,
      learningStyle: profile?.dominant_style || "Reading",
      onDelta: (chunk) => {
        assistantSoFar += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
          }
          return [...prev, { role: "assistant", content: assistantSoFar }];
        });
      },
      onDone: () => {
        setIsStreaming(false);
        if (user) {
          supabase.from("chatbot_logs").insert({
            user_id: user.id, user_message: userMsg, bot_response: assistantSoFar,
            detected_intent: "ai_chat", learning_style_used: profile?.dominant_style || "Unknown",
          });
        }
      },
      onError: (err) => { setIsStreaming(false); toast.error(err); },
    });
  };

  const suggestions = [
    { text: "Explain backpropagation", emoji: "🧠" },
    { text: "What is Dijkstra's algorithm?", emoji: "🔍" },
    { text: "How does virtual memory work?", emoji: "💾" },
    { text: "Explain TCP/IP protocol", emoji: "🌐" },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Header */}
      <div className="border-b border-border p-4" style={{ background: "linear-gradient(135deg, hsl(var(--card)), hsl(var(--primary) / 0.05))" }}>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl flex items-center justify-center text-white" style={{ background: "var(--gradient-auditory)" }}>
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              AI Learning Assistant <Sparkles className="h-4 w-4 text-[hsl(var(--accent))]" />
            </h1>
            <p className="text-xs text-muted-foreground">Personalized for your <span className="font-medium text-primary">{profile?.dominant_style}</span> learning style</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-16 animate-fade-up">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl text-white pulse-glow"
              style={{ background: "var(--gradient-hero)" }}>
              <Brain className="h-10 w-10" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground mb-2">How can I help you learn?</h2>
            <p className="text-muted-foreground mb-6 text-sm">Ask me anything about your courses. I'll adapt to your learning style.</p>
            <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
              {suggestions.map((q) => (
                <button key={q.text} onClick={() => setInput(q.text)}
                  className="glass-card rounded-full px-4 py-2 text-xs text-foreground hover:text-primary transition-colors flex items-center gap-2">
                  <span>{q.emoji}</span> {q.text}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fade-up`}>
            {msg.role === "assistant" && (
              <div className="flex-shrink-0 h-8 w-8 rounded-xl flex items-center justify-center text-white mt-1"
                style={{ background: "var(--gradient-auditory)" }}>
                <Bot className="h-4 w-4" />
              </div>
            )}
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
              msg.role === "user"
                ? "text-white rounded-br-md"
                : "bg-muted text-foreground rounded-bl-md"
            }`}
              style={msg.role === "user" ? { background: "var(--gradient-primary)" } : {}}>
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none dark:prose-invert"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
              ) : <div className="whitespace-pre-wrap">{msg.content}</div>}
            </div>
            {msg.role === "user" && (
              <div className="flex-shrink-0 h-8 w-8 rounded-xl flex items-center justify-center text-white mt-1"
                style={{ background: "var(--gradient-warm)" }}>
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
        {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-3 items-start animate-fade-up">
            <div className="h-8 w-8 rounded-xl flex items-center justify-center text-white" style={{ background: "var(--gradient-auditory)" }}>
              <Bot className="h-4 w-4" />
            </div>
            <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-4 bg-card/80 backdrop-blur-md">
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 max-w-3xl mx-auto">
          <Input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about any topic..."
            className="flex-1 rounded-xl" disabled={isStreaming} />
          <Button type="submit" size="icon" disabled={!input.trim() || isStreaming}
            className="rounded-xl h-10 w-10"
            style={{ background: "var(--gradient-primary)" }}>
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}
