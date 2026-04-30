#include "Event.h"
#include <sstream>
#include <vector>

Event::Event() : id(0), name(""), date(""), venue(""), capacity(0) {}

Event::Event(int id, const std::string& name, const std::string& date,
             const std::string& venue, int capacity)
    : id(id), name(name), date(date), venue(venue), capacity(capacity) {}

int Event::getId() const { return id; }
std::string Event::getName() const { return name; }
std::string Event::getDate() const { return date; }
std::string Event::getVenue() const { return venue; }
int Event::getCapacity() const { return capacity; }

void Event::setId(int v) { id = v; }
void Event::setName(const std::string& v) { name = v; }
void Event::setDate(const std::string& v) { date = v; }
void Event::setVenue(const std::string& v) { venue = v; }
void Event::setCapacity(int v) { capacity = v; }

static std::string escape(const std::string& s) {
    std::string out;
    out.reserve(s.size());
    for (char c : s) {
        if (c == '|' || c == '\n' || c == '\r') out.push_back(' ');
        else out.push_back(c);
    }
    return out;
}

std::string Event::toCsvLine() const {
    std::ostringstream oss;
    oss << id << '|' << escape(name) << '|' << escape(date) << '|'
        << escape(venue) << '|' << capacity;
    return oss.str();
}

Event Event::fromCsvLine(const std::string& line) {
    std::vector<std::string> parts;
    std::string cur;
    for (char c : line) {
        if (c == '|') { parts.push_back(cur); cur.clear(); }
        else cur.push_back(c);
    }
    parts.push_back(cur);

    Event e;
    if (parts.size() >= 5) {
        try { e.id = std::stoi(parts[0]); } catch (...) { e.id = 0; }
        e.name = parts[1];
        e.date = parts[2];
        e.venue = parts[3];
        try { e.capacity = std::stoi(parts[4]); } catch (...) { e.capacity = 0; }
    }
    return e;
}
