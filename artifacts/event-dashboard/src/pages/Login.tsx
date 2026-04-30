import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GraduationCap as Cap, Shield, GraduationCap, UserPlus } from "lucide-react";
import { store, type User } from "@/lib/event-store";

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [tab, setTab] = useState<"admin" | "student" | "register">("admin");

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-primary-foreground mb-4 shadow">
            <Cap className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">College Event Management</h1>
          <p className="text-muted-foreground mt-2">
            Organize campus events, register students, and track turnout.
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle>Sign in to your dashboard</CardTitle>
            <CardDescription>
              Choose your role to continue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="admin" className="gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Admin
                </TabsTrigger>
                <TabsTrigger value="student" className="gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5" /> Student
                </TabsTrigger>
                <TabsTrigger value="register" className="gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" /> Sign up
                </TabsTrigger>
              </TabsList>

              <TabsContent value="admin" className="mt-6">
                <LoginForm
                  expectedRole="admin"
                  onLogin={onLogin}
                  hint="admin / admin123"
                />
              </TabsContent>

              <TabsContent value="student" className="mt-6">
                <LoginForm
                  expectedRole="student"
                  onLogin={onLogin}
                  hint="alice / alice123 or bob / bob123"
                />
              </TabsContent>

              <TabsContent value="register" className="mt-6">
                <RegisterForm onCreated={() => setTab("student")} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Data is saved in your browser. No server required.
        </p>
      </div>
    </div>
  );
}

function LoginForm({
  expectedRole,
  onLogin,
  hint,
}: {
  expectedRole: "admin" | "student";
  onLogin: (u: User) => void;
  hint: string;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const user = store.authenticate(username.trim(), password);
    if (!user) {
      setError("Invalid username or password.");
      return;
    }
    if (user.role !== expectedRole) {
      setError(`This account is not a ${expectedRole}.`);
      return;
    }
    onLogin(user);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" className="w-full">
        Sign in as {expectedRole}
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Demo: <span className="font-mono">{hint}</span>
      </p>
    </form>
  );
}

function RegisterForm({ onCreated }: { onCreated: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const u = username.trim();
    if (!u || !password) {
      setError("Username and password are required.");
      return;
    }
    if (store.usernameExists(u)) {
      setError("That username is already taken.");
      return;
    }
    if (!store.registerStudent(u, password)) {
      setError("Could not create account.");
      return;
    }
    setSuccess("Account created. You can now sign in.");
    setUsername("");
    setPassword("");
    setTimeout(onCreated, 800);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="new-username">Choose a username</Label>
        <Input
          id="new-username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-password">Choose a password</Label>
        <Input
          id="new-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" className="w-full">
        Create student account
      </Button>
    </form>
  );
}
