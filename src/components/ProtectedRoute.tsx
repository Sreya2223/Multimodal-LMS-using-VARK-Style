import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // Redirect to VARK quiz if profile missing or assessment not completed
  if (location.pathname !== "/vark") {
    if (!profile || !profile.assessment_completed) {
      return <Navigate to="/vark" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
