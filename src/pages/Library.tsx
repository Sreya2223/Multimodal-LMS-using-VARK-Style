import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import {
  Eye, Ear, BookOpen, Hand, Video, Image, Headphones, FileText,
  Zap, Search, ArrowLeft, Library as LibIcon, Play, Filter,
} from "lucide-react";

interface ContentItem {
  id: string; title: string; description: string | null; type: string;
  content_format: string; topic: string; difficulty: string;
  file_path: string | null; content_body: string | null;
}

const formatIcons: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />, image: <Image className="h-4 w-4" />,
  audio: <Headphones className="h-4 w-4" />, article: <FileText className="h-4 w-4" />,
  pdf: <FileText className="h-4 w-4" />, quiz: <Zap className="h-4 w-4" />,
};

const styleClasses: Record<string, string> = {
  Visual: "vark-visual", Auditory: "vark-auditory", Reading: "vark-reading", Kinesthetic: "vark-kinesthetic",
};

const styleGradients: Record<string, string> = {
  Visual: "var(--gradient-visual)", Auditory: "var(--gradient-auditory)", Reading: "var(--gradient-reading)", Kinesthetic: "var(--gradient-kinesthetic)",
};

const difficultyColors: Record<string, string> = {
  beginner: "bg-[hsl(var(--reading))] text-[hsl(var(--reading-foreground))]",
  intermediate: "bg-[hsl(var(--auditory))] text-[hsl(var(--auditory-foreground))]",
  advanced: "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]",
};

function isYouTubeUrl(url: string | null): boolean {
  return !!url && (url.includes("youtube.com/embed") || url.includes("youtu.be"));
}

export default function Library() {
  const { user } = useAuth();
  const [content, setContent] = useState<ContentItem[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ContentItem | null>(null);

  useEffect(() => {
    supabase.from("content").select("*").then(({ data }) => {
      if (data) setContent(data as ContentItem[]);
    });
  }, []);

  const filtered = content.filter(
    (c) =>
      (!typeFilter || c.type === typeFilter) &&
      (c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.topic.toLowerCase().includes(search.toLowerCase()) ||
      c.type.toLowerCase().includes(search.toLowerCase()))
  );

  const openContent = async (item: ContentItem) => {
    if (user) {
      await supabase.from("interactions").insert({ user_id: user.id, content_id: item.id, interaction_type: "view" });
    }
    setViewing(item);
  };

  const types = ["Visual", "Auditory", "Reading", "Kinesthetic"];

  if (viewing) {
    return (
      <div className="p-4 md:p-6 max-w-4xl mx-auto animate-scale-in">
        <Button variant="ghost" size="sm" className="mb-4 gap-2" onClick={() => setViewing(null)}>
          <ArrowLeft className="h-4 w-4" /> Back to Library
        </Button>
        <div className="glass-card-elevated p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${styleClasses[viewing.type]}`}>
              {formatIcons[viewing.content_format]} {viewing.content_format}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${difficultyColors[viewing.difficulty] || "bg-muted text-muted-foreground"}`}>
              {viewing.difficulty}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">{viewing.title}</h2>
          {viewing.description && <p className="text-muted-foreground mb-6">{viewing.description}</p>}

          {viewing.content_format === "video" && isYouTubeUrl(viewing.file_path) && (
            <div className="relative w-full rounded-2xl overflow-hidden mb-6" style={{ paddingBottom: "56.25%" }}>
              <iframe src={viewing.file_path!} title={viewing.title} className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            </div>
          )}
          {viewing.content_format === "video" && viewing.file_path && !isYouTubeUrl(viewing.file_path) && (
            <video controls className="w-full rounded-2xl max-h-96 mb-6"><source src={viewing.file_path} type="video/mp4" /></video>
          )}
          {viewing.content_format === "audio" && !viewing.file_path && (
            <div className="rounded-2xl p-8 mb-6 flex flex-col items-center gap-3" style={{ background: "var(--gradient-auditory)" }}>
              <Headphones className="h-16 w-16 text-white" />
              <p className="text-white font-bold">Audio Lecture</p>
            </div>
          )}
          {viewing.content_format === "audio" && viewing.file_path && (
            <audio controls className="w-full mb-6"><source src={viewing.file_path} type="audio/mpeg" /></audio>
          )}
          {viewing.content_format === "image" && viewing.file_path && (
            <div className="rounded-2xl overflow-hidden mb-6 bg-muted/30 p-4">
              <img src={viewing.file_path} alt={viewing.title} className="w-full rounded-xl max-h-[500px] object-contain" />
            </div>
          )}
          {viewing.content_body && (
            <div className="prose prose-sm max-w-none text-foreground dark:prose-invert bg-muted/30 rounded-2xl p-6">
              <ReactMarkdown>{viewing.content_body}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gradient-reading)" }}>
          <LibIcon className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Library</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} learning resources available</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search content..." className="pl-10 rounded-xl" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setTypeFilter(null)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${!typeFilter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
            All
          </button>
          {types.map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${typeFilter === t ? styleClasses[t] : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item, idx) => (
          <button key={item.id} onClick={() => openContent(item)}
            className="glass-card p-5 text-left group animate-fade-up relative overflow-hidden"
            style={{ animationDelay: `${idx * 0.03}s` }}>
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ background: styleGradients[item.type] }} />
            <div className="flex items-center justify-between mb-3">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${styleClasses[item.type]}`}>
                {formatIcons[item.content_format]} {item.type}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${difficultyColors[item.difficulty] || "bg-muted text-muted-foreground"}`}>
                {item.difficulty}
              </span>
            </div>
            <h3 className="font-display text-sm font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{item.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{item.description}</p>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{item.topic}</span>
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Search className="mx-auto h-10 w-10 mb-3 text-muted-foreground/50" />
          <p>No content found matching your search.</p>
        </div>
      )}
    </div>
  );
}
