export type Role = "admin" | "student";

export interface Event {
  id: number;
  name: string;
  date: string;
  venue: string;
  capacity: number;
}

export interface User {
  username: string;
  password: string;
  role: Role;
}

export interface Registration {
  eventId: number;
  username: string;
}

interface StoreData {
  events: Event[];
  users: User[];
  registrations: Registration[];
  nextEventId: number;
}

const STORAGE_KEY = "event_dashboard_v1";

const DEFAULT_DATA: StoreData = {
  events: [
    { id: 1, name: "Tech Symposium 2026", date: "2026-05-15", venue: "Auditorium A", capacity: 100 },
    { id: 2, name: "AI Workshop", date: "2026-05-22", venue: "Lab 204", capacity: 30 },
    { id: 3, name: "Cultural Night", date: "2026-06-01", venue: "Open Grounds", capacity: 250 },
  ],
  users: [
    { username: "admin", password: "admin123", role: "admin" },
    { username: "alice", password: "alice123", role: "student" },
    { username: "bob", password: "bob123", role: "student" },
  ],
  registrations: [],
  nextEventId: 4,
};

function loadData(): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw) as StoreData;
    if (!parsed.events || !parsed.users || !parsed.registrations) {
      return structuredClone(DEFAULT_DATA);
    }
    return parsed;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData(data: StoreData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export class RegistrationManager {
  private data: StoreData;
  private listeners: Array<() => void> = [];

  constructor() {
    this.data = loadData();
  }

  private commit(): void {
    saveData(this.data);
    this.listeners.forEach((fn) => fn());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  // ----- Events -----
  getEvents(): Event[] {
    return [...this.data.events];
  }

  getEventById(id: number): Event | undefined {
    return this.data.events.find((e) => e.id === id);
  }

  addEvent(input: Omit<Event, "id">): Event {
    const event: Event = { id: this.data.nextEventId++, ...input };
    this.data.events.push(event);
    this.commit();
    return event;
  }

  deleteEvent(id: number): boolean {
    const before = this.data.events.length;
    this.data.events = this.data.events.filter((e) => e.id !== id);
    if (this.data.events.length === before) return false;
    this.data.registrations = this.data.registrations.filter(
      (r) => r.eventId !== id,
    );
    this.commit();
    return true;
  }

  searchEvents(query: string): Event[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.getEvents();
    return this.data.events.filter((e) =>
      e.name.toLowerCase().includes(q),
    );
  }

  // ----- Users -----
  authenticate(username: string, password: string): User | null {
    const u = this.data.users.find(
      (u) => u.username === username && u.password === password,
    );
    return u ?? null;
  }

  usernameExists(username: string): boolean {
    return this.data.users.some((u) => u.username === username);
  }

  registerStudent(username: string, password: string): boolean {
    if (!username.trim() || !password.trim()) return false;
    if (this.usernameExists(username)) return false;
    this.data.users.push({ username, password, role: "student" });
    this.commit();
    return true;
  }

  // ----- Registrations -----
  isRegistered(eventId: number, username: string): boolean {
    return this.data.registrations.some(
      (r) => r.eventId === eventId && r.username === username,
    );
  }

  countRegistrations(eventId: number): number {
    return this.data.registrations.filter((r) => r.eventId === eventId).length;
  }

  registerForEvent(
    eventId: number,
    username: string,
  ): { ok: true } | { ok: false; reason: string } {
    const event = this.getEventById(eventId);
    if (!event) return { ok: false, reason: "Event not found." };
    if (this.isRegistered(eventId, username))
      return { ok: false, reason: "You are already registered for this event." };
    if (this.countRegistrations(eventId) >= event.capacity)
      return { ok: false, reason: "This event is at full capacity." };
    this.data.registrations.push({ eventId, username });
    this.commit();
    return { ok: true };
  }

  unregisterFromEvent(eventId: number, username: string): boolean {
    const before = this.data.registrations.length;
    this.data.registrations = this.data.registrations.filter(
      (r) => !(r.eventId === eventId && r.username === username),
    );
    if (this.data.registrations.length === before) return false;
    this.commit();
    return true;
  }

  registrantsFor(eventId: number): string[] {
    return this.data.registrations
      .filter((r) => r.eventId === eventId)
      .map((r) => r.username);
  }

  eventsForStudent(username: string): Event[] {
    const ids = this.data.registrations
      .filter((r) => r.username === username)
      .map((r) => r.eventId);
    return this.data.events.filter((e) => ids.includes(e.id));
  }

  // ----- Stats -----
  totalEvents(): number {
    return this.data.events.length;
  }

  totalStudents(): number {
    return this.data.users.filter((u) => u.role === "student").length;
  }

  totalRegistrations(): number {
    return this.data.registrations.length;
  }

  resetAll(): void {
    this.data = structuredClone(DEFAULT_DATA);
    this.commit();
  }
}

export const store = new RegistrationManager();
