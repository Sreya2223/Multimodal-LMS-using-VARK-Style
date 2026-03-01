import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { NavLink } from "@/components/NavLink";
import {
  Home, BookOpen, FolderOpen, Library as LibraryIcon, MessageCircle,
  BarChart3, LogOut, ChevronDown, CheckCircle2, Brain, Sparkles,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup,
  SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface Module {
  id: string;
  title: string;
  order_index: number;
}

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: Home, color: "var(--gradient-primary)" },
  { title: "Content", url: "/dashboard/content", icon: FolderOpen, color: "var(--gradient-visual)" },
  { title: "Library", url: "/dashboard/library", icon: LibraryIcon, color: "var(--gradient-reading)" },
  { title: "AI Chat", url: "/dashboard/chat", icon: MessageCircle, color: "var(--gradient-auditory)" },
  { title: "Progress", url: "/dashboard/progress", icon: BarChart3, color: "var(--gradient-kinesthetic)" },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [modules, setModules] = useState<Module[]>([]);
  const [completedModules, setCompletedModules] = useState<Set<string>>(new Set());
  const [modulesOpen, setModulesOpen] = useState(
    location.pathname.startsWith("/dashboard/modules")
  );

  useEffect(() => {
    supabase.from("modules").select("id, title, order_index").order("order_index")
      .then(({ data }) => { if (data) setModules(data); });
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("module_progress").select("module_id").eq("user_id", user.id).eq("completed", true)
      .then(({ data }) => {
        if (data) setCompletedModules(new Set(data.map((d) => d.module_id)));
      });
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <NavLink to="/dashboard" className="hover:bg-transparent" activeClassName="">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl text-white" style={{ background: "var(--gradient-primary)" }}>
                  <Brain className="h-5 w-5" />
                </div>
                {!collapsed && (
                  <div className="flex flex-col">
                    <span className="font-display font-bold text-lg gradient-text">LearnAI</span>
                    <span className="text-[10px] text-muted-foreground -mt-1">Adaptive Learning</span>
                  </div>
                )}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <NavLink to={item.url} className="hover:bg-muted/50 gap-3" activeClassName="bg-primary/10 text-primary font-medium">
                        <div className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${isActive ? "text-white" : "text-muted-foreground"}`}
                          style={isActive ? { background: item.color } : {}}>
                          <item.icon className="h-4 w-4" />
                        </div>
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <Collapsible open={modulesOpen} onOpenChange={setModulesOpen}>
            <CollapsibleTrigger asChild>
              <SidebarGroupLabel className="cursor-pointer hover:text-foreground transition-colors">
                <BookOpen className="h-4 w-4 mr-1 text-primary" />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-xs uppercase tracking-wider">Modules</span>
                    <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary mr-1">{modules.length}</span>
                    <ChevronDown className={`h-3 w-3 transition-transform ${modulesOpen ? "rotate-180" : ""}`} />
                  </>
                )}
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {modules.map((mod, idx) => (
                    <SidebarMenuItem key={mod.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === `/dashboard/modules/${mod.id}`}
                      >
                        <NavLink
                          to={`/dashboard/modules/${mod.id}`}
                          className="hover:bg-muted/50 gap-3"
                          activeClassName="bg-primary/10 text-primary font-medium"
                        >
                          {completedModules.has(mod.id) ? (
                            <CheckCircle2 className="h-4 w-4 text-[hsl(var(--reading))]" />
                          ) : (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-muted-foreground/30 text-[10px] font-bold text-muted-foreground">
                              {idx + 1}
                            </span>
                          )}
                          {!collapsed && (
                            <span className="truncate text-xs">{mod.title}</span>
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout} className="text-destructive hover:bg-destructive/10">
              <LogOut className="h-4 w-4" />
              {!collapsed && <span>Logout</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
