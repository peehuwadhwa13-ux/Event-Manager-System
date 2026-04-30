import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Login from "@/pages/Login";
import AdminDashboard from "@/pages/AdminDashboard";
import StudentDashboard from "@/pages/StudentDashboard";
import type { User } from "@/lib/event-store";

const queryClient = new QueryClient();
const SESSION_KEY = "event_dashboard_session_v1";

function App() {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else sessionStorage.removeItem(SESSION_KEY);
  }, [user]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {!user && <Login onLogin={setUser} />}
        {user?.role === "admin" && (
          <AdminDashboard user={user} onLogout={() => setUser(null)} />
        )}
        {user?.role === "student" && (
          <StudentDashboard user={user} onLogout={() => setUser(null)} />
        )}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
