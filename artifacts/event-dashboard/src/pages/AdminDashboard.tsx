import { useMemo, useState } from "react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Calendar, Users, ClipboardList, Search, Plus, Trash2, MapPin, CalendarDays,
  GraduationCap,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { store, type User, type Event } from "@/lib/event-store";
import { useStoreVersion } from "@/hooks/use-store";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  useStoreVersion();
  const [search, setSearch] = useState("");

  const events = useMemo(() => store.searchEvents(search), [search]);
  const totalEvents = store.totalEvents();
  const totalStudents = store.totalStudents();
  const totalRegistrations = store.totalRegistrations();

  return (
    <DashboardShell
      title="College Event Admin"
      subtitle={`Signed in as ${user.username}`}
      onLogout={onLogout}
      roleBadge="Admin"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total events" value={totalEvents} icon={<Calendar className="w-5 h-5" />} />
        <StatCard label="Students" value={totalStudents} icon={<Users className="w-5 h-5" />} />
        <StatCard label="Registrations" value={totalRegistrations} icon={<ClipboardList className="w-5 h-5" />} />
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle>Events</CardTitle>
            <CardDescription>
              Manage events and review registrations.
            </CardDescription>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name..."
                className="pl-9"
              />
            </div>
            <AddEventDialog />
          </div>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <EmptyState
              title={search ? "No events match your search" : "No events yet"}
              description={search ? "Try a different search term." : "Click 'Add Event' to create your first one."}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Venue</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead className="w-[180px]">Registrations</TableHead>
                    <TableHead className="text-right w-[140px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RegistrationsChart />
    </DashboardShell>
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

function EventRow({ event }: { event: Event }) {
  const registered = store.countRegistrations(event.id);
  const percent = Math.min(100, Math.round((registered / event.capacity) * 100));
  return (
    <TableRow>
      <TableCell className="font-medium">{event.name}</TableCell>
      <TableCell className="whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <CalendarDays className="w-3.5 h-3.5" />
          {event.date}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="w-3.5 h-3.5" />
          {event.venue}
        </div>
      </TableCell>
      <TableCell>{event.capacity}</TableCell>
      <TableCell>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{registered} / {event.capacity}</span>
            <span className="font-medium">{percent}%</span>
          </div>
          <Progress value={percent} className="h-1.5" />
        </div>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <ViewRegistrationsDialog event={event} />
          <DeleteEventButton event={event} />
        </div>
      </TableCell>
    </TableRow>
  );
}

function AddEventDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [capacity, setCapacity] = useState("50");
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setName(""); setDate(""); setVenue(""); setCapacity("50"); setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cap = Number(capacity);
    if (!name.trim()) return setError("Name is required.");
    if (!date.trim()) return setError("Date is required.");
    if (!venue.trim()) return setError("Venue is required.");
    if (!Number.isInteger(cap) || cap < 1) return setError("Capacity must be a positive whole number.");
    store.addEvent({
      name: name.trim(), date: date.trim(), venue: venue.trim(), capacity: cap,
    });
    reset();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button className="gap-1.5"><Plus className="w-4 h-4" /> Add Event</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a new event</DialogTitle>
          <DialogDescription>Fill in the details below.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="event-name">Name</Label>
            <Input id="event-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hackathon Finals" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="event-date">Date</Label>
              <Input id="event-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-capacity">Capacity</Label>
              <Input id="event-capacity" type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-venue">Venue</Label>
            <Input id="event-venue" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="e.g. Auditorium A" />
          </div>
          {error && (
            <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
          )}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create event</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteEventButton({ event }: { event: Event }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Delete event">
          <Trash2 className="w-4 h-4 text-destructive" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{event.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            This will also remove {store.countRegistrations(event.id)} student registration(s) for this event. This action can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => store.deleteEvent(event.id)}
          >
            Delete event
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ViewRegistrationsDialog({ event }: { event: Event }) {
  const [open, setOpen] = useState(false);
  const registrants = open ? store.registrantsFor(event.id) : [];
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="View registrations">
          <Users className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event.name}</DialogTitle>
          <DialogDescription>
            {event.date} · {event.venue} · {registrants.length} / {event.capacity} registered
          </DialogDescription>
        </DialogHeader>
        {registrants.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No students have registered yet.
          </p>
        ) : (
          <ul className="divide-y rounded-md border max-h-72 overflow-y-auto">
            {registrants.map((u, i) => (
              <li key={u} className="px-4 py-2.5 flex items-center justify-between">
                <span className="font-medium">{u}</span>
                <Badge variant="secondary">#{i + 1}</Badge>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RegistrationsChart() {
  const events = store.getEvents();
  if (events.length === 0) return null;
  const max = Math.max(1, ...events.map((e) => store.countRegistrations(e.id)));
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Registrations per event</CardTitle>
        <CardDescription>Quick visual overview.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {events.map((e) => {
            const reg = store.countRegistrations(e.id);
            const pct = (reg / max) * 100;
            return (
              <div key={e.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium truncate pr-2">{e.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {reg} / {e.capacity}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${Math.max(2, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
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

function DashboardShell({
  title, subtitle, onLogout, roleBadge, children,
}: {
  title: string;
  subtitle: string;
  onLogout: () => void;
  roleBadge: string;
  children: React.ReactNode;
}) {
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
                <h1 className="font-semibold">{title}</h1>
                <Badge variant="secondary">{roleBadge}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <Button variant="outline" onClick={onLogout}>Sign out</Button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
