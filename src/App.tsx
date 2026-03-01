import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VarkQuiz from "./pages/VarkQuiz";
import DashboardHome from "./pages/DashboardHome";
import ContentManagement from "./pages/ContentManagement";
import Library from "./pages/Library";
import ModuleView from "./pages/ModuleView";
import ProgressView from "./pages/ProgressView";
import ChatView from "./pages/ChatView";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/vark" element={<ProtectedRoute><VarkQuiz /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DashboardHome />} />
              <Route path="content" element={<ContentManagement />} />
              <Route path="library" element={<Library />} />
              <Route path="modules/:moduleId" element={<ModuleView />} />
              <Route path="progress" element={<ProgressView />} />
              <Route path="chat" element={<ChatView />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
