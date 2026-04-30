import { useMemo, useState } from "react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Calendar, MapPin, CalendarDays, Search, CheckCircle2, Users, Ticket,
  GraduationCap,
} from "lucide-react";
import { store, type User, type Event } from "@/lib/event-store";
import { useStoreVersion } from "@/hooks/use-store";

interface StudentDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function StudentDashboard({ user, onLogout }: StudentDashboardProps) {
  useStoreVersion();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"browse" | "mine">("browse");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const events = useMemo(() => store.searchEvents(search), [search]);
  const myEvents = store.eventsForStudent(user.username);

  function handleRegister(eventId: number) {
    const result = store.registerForEvent(eventId, user.username);
    if (result.ok) {
      setFeedback({ type: "ok", msg: "You're in! See 'My registrations' for details." });
    } else {
      setFeedback({ type: "err", msg: result.reason });
    }
    setTimeout(() => setFeedback(null), 3500);
  }

  function handleUnregister(eventId: number) {
    if (store.unregisterFromEvent(eventId, user.username)) {
      setFeedback({ type: "ok", msg: "Registration cancelled." });
      setTimeout(() => setFeedback(null), 3000);
    }
  }

  return (
    <div className="min-h-screen w-full bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold">College Event Portal</h1>
                <Badge variant="secondary">Student</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Welcome, {user.username}</p>
            </div>
          </div>
          <Button variant="outline" onClick={onLogout}>Sign out</Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard label="Events available" value={store.totalEvents()} icon={<Calendar className="w-5 h-5" />} />
          <StatCard label="My registrations" value={myEvents.length} icon={<Ticket className="w-5 h-5" />} />
          <StatCard label="Students total" value={store.totalStudents()} icon={<Users className="w-5 h-5" />} />
        </div>

        {feedback && (
          <Alert
            variant={feedback.type === "err" ? "destructive" : "default"}
            className="mb-4"
          >
            <AlertDescription>{feedback.msg}</AlertDescription>
          </Alert>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="browse">Browse events</TabsTrigger>
            <TabsTrigger value="mine">
              My registrations
              {myEvents.length > 0 && (
                <Badge variant="secondary" className="ml-2">{myEvents.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="mt-4">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle>Available events</CardTitle>
                  <CardDescription>Find an event and register in one click.</CardDescription>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name..."
                    className="pl-9"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {events.length === 0 ? (
                  <EmptyState
                    title={search ? "No events match your search" : "No events available"}
                    description={search ? "Try a different keyword." : "Check back later."}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {events.map((e) => (
                      <EventCard
                        key={e.id}
                        event={e}
                        registered={store.isRegistered(e.id, user.username)}
                        onRegister={() => handleRegister(e.id)}
                        onCancel={() => handleUnregister(e.id)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mine" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>My registrations</CardTitle>
                <CardDescription>Events you have signed up for.</CardDescription>
              </CardHeader>
              <CardContent>
                {myEvents.length === 0 ? (
                  <EmptyState
                    title="You haven't registered for any events"
                    description="Browse events to find something interesting."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {myEvents.map((e) => (
                      <EventCard
                        key={e.id}
                        event={e}
                        registered
                        onCancel={() => handleUnregister(e.id)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function EventCard({
  event, registered, onRegister, onCancel,
}: {
  event: Event;
  registered: boolean;
  onRegister?: () => void;
  onCancel?: () => void;
}) {
  const reg = store.countRegistrations(event.id);
  const pct = Math.min(100, Math.round((reg / event.capacity) * 100));
  const isFull = reg >= event.capacity;
  return (
    <div className="border rounded-lg p-4 hover-elevate flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold leading-tight">{event.name}</h3>
        {registered && (
          <Badge variant="default" className="gap-1 shrink-0">
            <CheckCircle2 className="w-3 h-3" /> Registered
          </Badge>
        )}
      </div>
      <div className="text-sm text-muted-foreground space-y-1">
        <div className="flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" /> {event.date}
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" /> {event.venue}
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{reg} / {event.capacity} spots</span>
          <span className="font-medium tabular-nums">{pct}%</span>
        </div>
        <Progress value={pct} className="h-1.5" />
      </div>
      <div className="mt-auto flex gap-2 pt-1">
        {registered ? (
          <Button variant="outline" className="flex-1" onClick={onCancel}>
            Cancel registration
          </Button>
        ) : (
          <Button
            className="flex-1"
            disabled={isFull}
            onClick={onRegister}
          >
            {isFull ? "Event full" : "Register"}
          </Button>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label, value, icon,
}: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="text-center py-12">
      <div className="w-12 h-12 mx-auto rounded-full bg-muted flex items-center justify-center mb-3">
        <Calendar className="w-6 h-6 text-muted-foreground" />
      </div>
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground mt-1">{description}</p>
    </div>
  );
}
