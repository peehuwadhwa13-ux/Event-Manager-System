#include "RegistrationManager.h"
#include <fstream>
#include <sstream>
#include <algorithm>
#include <cctype>

static std::string toLower(const std::string& s) {
    std::string out = s;
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char c){ return std::tolower(c); });
    return out;
}

RegistrationManager::RegistrationManager(const std::string& dataDir)
    : eventsFile(dataDir + "/events.csv"),
      registrationsFile(dataDir + "/registrations.csv"),
      usersFile(dataDir + "/users.csv"),
      nextEventId(1) {
    loadEvents();
    loadUsers();
    loadRegistrations();
    seedDefaultsIfEmpty();
}

void RegistrationManager::loadEvents() {
    events.clear();
    std::ifstream in(eventsFile);
    if (!in.is_open()) return;
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        Event e = Event::fromCsvLine(line);
        events.push_back(e);
        if (e.getId() >= nextEventId) nextEventId = e.getId() + 1;
    }
}

void RegistrationManager::saveEvents() const {
    std::ofstream out(eventsFile, std::ios::trunc);
    for (const auto& e : events) {
        out << e.toCsvLine() << '\n';
    }
}

void RegistrationManager::loadRegistrations() {
    registrations.clear();
    std::ifstream in(registrationsFile);
    if (!in.is_open()) return;
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        std::string idPart, userPart;
        size_t pos = line.find('|');
        if (pos == std::string::npos) continue;
        idPart = line.substr(0, pos);
        userPart = line.substr(pos + 1);
        try {
            int eid = std::stoi(idPart);
            registrations.push_back({eid, userPart});
        } catch (...) {}
    }
}

void RegistrationManager::saveRegistrations() const {
    std::ofstream out(registrationsFile, std::ios::trunc);
    for (const auto& r : registrations) {
        out << r.first << '|' << r.second << '\n';
    }
}

void RegistrationManager::loadUsers() {
    users.clear();
    std::ifstream in(usersFile);
    if (!in.is_open()) return;
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        users.push_back(User::fromCsvLine(line));
    }
}

void RegistrationManager::saveUsers() const {
    std::ofstream out(usersFile, std::ios::trunc);
    for (const auto& u : users) {
        out << u.toCsvLine() << '\n';
    }
}

void RegistrationManager::seedDefaultsIfEmpty() {
    bool changed = false;
    if (users.empty()) {
        users.emplace_back("admin", "admin123", Role::ADMIN);
        users.emplace_back("alice", "alice123", Role::STUDENT);
        users.emplace_back("bob", "bob123", Role::STUDENT);
        changed = true;
    }
    if (events.empty()) {
        events.emplace_back(nextEventId++, "Tech Symposium 2026",
                            "2026-05-15", "Auditorium A", 100);
        events.emplace_back(nextEventId++, "AI Workshop",
                            "2026-05-22", "Lab 204", 30);
        events.emplace_back(nextEventId++, "Cultural Night",
                            "2026-06-01", "Open Grounds", 250);
        changed = true;
    }
    if (changed) {
        saveUsers();
        saveEvents();
    }
}

const std::vector<Event>& RegistrationManager::getEvents() const {
    return events;
}

Event* RegistrationManager::findEventById(int id) {
    for (auto& e : events) {
        if (e.getId() == id) return &e;
    }
    return nullptr;
}

int RegistrationManager::addEvent(const std::string& name, const std::string& date,
                                  const std::string& venue, int capacity) {
    int id = nextEventId++;
    events.emplace_back(id, name, date, venue, capacity);
    saveEvents();
    return id;
}

bool RegistrationManager::deleteEvent(int id) {
    auto before = events.size();
    events.erase(std::remove_if(events.begin(), events.end(),
                 [id](const Event& e){ return e.getId() == id; }),
                 events.end());
    if (events.size() == before) return false;

    registrations.erase(std::remove_if(registrations.begin(), registrations.end(),
                        [id](const std::pair<int,std::string>& r){ return r.first == id; }),
                        registrations.end());
    saveEvents();
    saveRegistrations();
    return true;
}

std::vector<Event> RegistrationManager::searchEventsByName(const std::string& query) const {
    std::vector<Event> result;
    std::string q = toLower(query);
    for (const auto& e : events) {
        if (toLower(e.getName()).find(q) != std::string::npos) {
            result.push_back(e);
        }
    }
    return result;
}

User* RegistrationManager::authenticate(const std::string& username, const std::string& password) {
    for (auto& u : users) {
        if (u.getUsername() == username && u.getPassword() == password) {
            return &u;
        }
    }
    return nullptr;
}

bool RegistrationManager::usernameExists(const std::string& username) const {
    for (const auto& u : users) {
        if (u.getUsername() == username) return true;
    }
    return false;
}

bool RegistrationManager::registerStudent(const std::string& username, const std::string& password) {
    if (username.empty() || password.empty()) return false;
    if (usernameExists(username)) return false;
    users.emplace_back(username, password, Role::STUDENT);
    saveUsers();
    return true;
}

bool RegistrationManager::isRegistered(int eventId, const std::string& username) const {
    for (const auto& r : registrations) {
        if (r.first == eventId && r.second == username) return true;
    }
    return false;
}

int RegistrationManager::countRegistrations(int eventId) const {
    int n = 0;
    for (const auto& r : registrations) {
        if (r.first == eventId) ++n;
    }
    return n;
}

bool RegistrationManager::registerForEvent(int eventId, const std::string& username) {
    Event* e = findEventById(eventId);
    if (!e) return false;
    if (isRegistered(eventId, username)) return false;
    if (countRegistrations(eventId) >= e->getCapacity()) return false;
    registrations.push_back({eventId, username});
    saveRegistrations();
    return true;
}

std::vector<std::string> RegistrationManager::registrantsFor(int eventId) const {
    std::vector<std::string> out;
    for (const auto& r : registrations) {
        if (r.first == eventId) out.push_back(r.second);
    }
    return out;
}

std::vector<int> RegistrationManager::eventsForStudent(const std::string& username) const {
    std::vector<int> out;
    for (const auto& r : registrations) {
        if (r.second == username) out.push_back(r.first);
    }
    return out;
}

int RegistrationManager::totalEvents() const { return (int)events.size(); }

int RegistrationManager::totalStudents() const {
    int n = 0;
    for (const auto& u : users) if (u.getRole() == Role::STUDENT) ++n;
    return n;
}

int RegistrationManager::totalRegistrations() const { return (int)registrations.size(); }
