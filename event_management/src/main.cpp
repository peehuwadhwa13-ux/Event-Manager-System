#include "Event.h"
#include "User.h"
#include "RegistrationManager.h"

#include <iostream>
#include <string>
#include <iomanip>
#include <limits>
#include <vector>
#include <algorithm>

static void printHeader(const std::string& title) {
    std::cout << "\n";
    std::cout << "============================================================\n";
    std::cout << "  " << title << "\n";
    std::cout << "============================================================\n";
}

static void pause() {
    std::cout << "\nPress ENTER to continue...";
    std::string s;
    std::getline(std::cin, s);
}

static std::string readLine(const std::string& prompt) {
    std::cout << prompt;
    std::string s;
    std::getline(std::cin, s);
    return s;
}

static int readInt(const std::string& prompt, int minVal, int maxVal) {
    while (true) {
        std::cout << prompt;
        std::string line;
        std::getline(std::cin, line);
        try {
            size_t idx = 0;
            int v = std::stoi(line, &idx);
            if (idx != line.size()) throw std::invalid_argument("trailing");
            if (v < minVal || v > maxVal) {
                std::cout << "  ! Please enter a number between " << minVal
                          << " and " << maxVal << ".\n";
                continue;
            }
            return v;
        } catch (...) {
            std::cout << "  ! Invalid input. Please enter a whole number.\n";
        }
    }
}

static void printEventTableHeader() {
    std::cout << std::left
              << std::setw(5)  << "ID"
              << std::setw(28) << "Name"
              << std::setw(13) << "Date"
              << std::setw(20) << "Venue"
              << std::setw(10) << "Capacity"
              << std::setw(12) << "Registered"
              << "\n";
    std::cout << std::string(88, '-') << "\n";
}

static void printEventRow(const Event& e, int registered) {
    std::string name = e.getName();
    std::string venue = e.getVenue();
    if (name.size() > 27) name = name.substr(0, 24) + "...";
    if (venue.size() > 19) venue = venue.substr(0, 16) + "...";
    std::cout << std::left
              << std::setw(5)  << e.getId()
              << std::setw(28) << name
              << std::setw(13) << e.getDate()
              << std::setw(20) << venue
              << std::setw(10) << e.getCapacity()
              << std::setw(12) << registered
              << "\n";
}

static void listAllEvents(RegistrationManager& mgr) {
    const auto& events = mgr.getEvents();
    if (events.empty()) {
        std::cout << "\n  (No events found.)\n";
        return;
    }
    std::cout << "\n";
    printEventTableHeader();
    for (const auto& e : events) {
        printEventRow(e, mgr.countRegistrations(e.getId()));
    }
}

static void searchEventsFlow(RegistrationManager& mgr) {
    printHeader("Search Events by Name");
    std::string q = readLine("Enter search text: ");
    if (q.empty()) {
        std::cout << "  ! Empty search.\n";
        return;
    }
    auto results = mgr.searchEventsByName(q);
    if (results.empty()) {
        std::cout << "\n  No events matched \"" << q << "\".\n";
        return;
    }
    std::cout << "\n  Found " << results.size() << " match(es):\n\n";
    printEventTableHeader();
    for (const auto& e : results) {
        printEventRow(e, mgr.countRegistrations(e.getId()));
    }
}

static void showStats(RegistrationManager& mgr) {
    printHeader("Dashboard Statistics");
    std::cout << "  Total events ........... " << mgr.totalEvents() << "\n";
    std::cout << "  Total students ......... " << mgr.totalStudents() << "\n";
    std::cout << "  Total registrations .... " << mgr.totalRegistrations() << "\n";

    const auto& events = mgr.getEvents();
    if (events.empty()) return;

    std::cout << "\n  Registrations per event:\n\n";
    int maxLen = 0;
    for (const auto& e : events) {
        maxLen = std::max(maxLen, (int)e.getName().size());
    }
    if (maxLen > 26) maxLen = 26;

    for (const auto& e : events) {
        std::string name = e.getName();
        if ((int)name.size() > maxLen) name = name.substr(0, maxLen - 3) + "...";
        int reg = mgr.countRegistrations(e.getId());
        std::cout << "  " << std::left << std::setw(maxLen + 2) << name
                  << "| " << std::string(reg, '#')
                  << " (" << reg << "/" << e.getCapacity() << ")\n";
    }
}

// ----------------- ADMIN MENU -----------------
static void addEventFlow(RegistrationManager& mgr) {
    printHeader("Add Event");
    std::string name = readLine("Event name: ");
    if (name.empty()) { std::cout << "  ! Name required.\n"; return; }
    std::string date = readLine("Date (YYYY-MM-DD): ");
    if (date.empty()) { std::cout << "  ! Date required.\n"; return; }
    std::string venue = readLine("Venue: ");
    if (venue.empty()) { std::cout << "  ! Venue required.\n"; return; }
    int capacity = readInt("Capacity (1-100000): ", 1, 100000);

    int id = mgr.addEvent(name, date, venue, capacity);
    std::cout << "\n  + Event created with ID " << id << ".\n";
}

static void deleteEventFlow(RegistrationManager& mgr) {
    printHeader("Delete Event");
    listAllEvents(mgr);
    if (mgr.getEvents().empty()) return;
    int id = readInt("\nEnter event ID to delete (0 to cancel): ", 0, 1000000);
    if (id == 0) { std::cout << "  Cancelled.\n"; return; }
    if (mgr.deleteEvent(id)) {
        std::cout << "  - Event " << id << " deleted (and any registrations removed).\n";
    } else {
        std::cout << "  ! No event found with ID " << id << ".\n";
    }
}

static void viewRegisteredFlow(RegistrationManager& mgr) {
    printHeader("View Registered Students");
    listAllEvents(mgr);
    if (mgr.getEvents().empty()) return;
    int id = readInt("\nEnter event ID (0 to cancel): ", 0, 1000000);
    if (id == 0) return;
    Event* e = mgr.findEventById(id);
    if (!e) { std::cout << "  ! No event with that ID.\n"; return; }
    auto regs = mgr.registrantsFor(id);
    std::cout << "\n  Event: " << e->getName() << " (" << e->getDate() << ")\n";
    std::cout << "  Registered: " << regs.size() << "/" << e->getCapacity() << "\n\n";
    if (regs.empty()) {
        std::cout << "  (No students registered yet.)\n";
        return;
    }
    int n = 1;
    for (const auto& u : regs) {
        std::cout << "  " << n++ << ". " << u << "\n";
    }
}

static void adminMenu(RegistrationManager& mgr, const User& user) {
    while (true) {
        printHeader("Admin Dashboard - " + user.getUsername());
        std::cout << "  1. Add Event\n";
        std::cout << "  2. View All Events\n";
        std::cout << "  3. Delete Event\n";
        std::cout << "  4. View Registered Students for an Event\n";
        std::cout << "  5. Search Events by Name\n";
        std::cout << "  6. Dashboard Statistics\n";
        std::cout << "  7. Logout\n";
        int choice = readInt("\nChoose an option (1-7): ", 1, 7);
        switch (choice) {
            case 1: addEventFlow(mgr); pause(); break;
            case 2: printHeader("All Events"); listAllEvents(mgr); pause(); break;
            case 3: deleteEventFlow(mgr); pause(); break;
            case 4: viewRegisteredFlow(mgr); pause(); break;
            case 5: searchEventsFlow(mgr); pause(); break;
            case 6: showStats(mgr); pause(); break;
            case 7: std::cout << "  Logging out...\n"; return;
        }
    }
}

// ----------------- STUDENT MENU -----------------
static void registerForEventFlow(RegistrationManager& mgr, const User& user) {
    printHeader("Register for Event");
    listAllEvents(mgr);
    if (mgr.getEvents().empty()) return;
    int id = readInt("\nEnter event ID to register (0 to cancel): ", 0, 1000000);
    if (id == 0) return;
    Event* e = mgr.findEventById(id);
    if (!e) { std::cout << "  ! No event with that ID.\n"; return; }
    if (mgr.isRegistered(id, user.getUsername())) {
        std::cout << "  ! You are already registered for \"" << e->getName() << "\".\n";
        return;
    }
    if (mgr.countRegistrations(id) >= e->getCapacity()) {
        std::cout << "  ! Event is full.\n";
        return;
    }
    if (mgr.registerForEvent(id, user.getUsername())) {
        std::cout << "  + Successfully registered for \"" << e->getName() << "\".\n";
    } else {
        std::cout << "  ! Registration failed.\n";
    }
}

static void viewMyRegistrationsFlow(RegistrationManager& mgr, const User& user) {
    printHeader("My Registrations - " + user.getUsername());
    auto ids = mgr.eventsForStudent(user.getUsername());
    if (ids.empty()) {
        std::cout << "\n  You have not registered for any events.\n";
        return;
    }
    std::cout << "\n  You are registered for " << ids.size() << " event(s):\n\n";
    printEventTableHeader();
    for (int id : ids) {
        Event* e = mgr.findEventById(id);
        if (e) printEventRow(*e, mgr.countRegistrations(id));
    }
}

static void studentMenu(RegistrationManager& mgr, const User& user) {
    while (true) {
        printHeader("Student Dashboard - " + user.getUsername());
        std::cout << "  1. View Available Events\n";
        std::cout << "  2. Register for Event\n";
        std::cout << "  3. View My Registrations\n";
        std::cout << "  4. Search Events by Name\n";
        std::cout << "  5. Logout\n";
        int choice = readInt("\nChoose an option (1-5): ", 1, 5);
        switch (choice) {
            case 1: printHeader("Available Events"); listAllEvents(mgr); pause(); break;
            case 2: registerForEventFlow(mgr, user); pause(); break;
            case 3: viewMyRegistrationsFlow(mgr, user); pause(); break;
            case 4: searchEventsFlow(mgr); pause(); break;
            case 5: std::cout << "  Logging out...\n"; return;
        }
    }
}

// ----------------- LOGIN FLOWS -----------------
static void adminLoginFlow(RegistrationManager& mgr) {
    printHeader("Admin Login");
    std::string username = readLine("Username: ");
    std::string password = readLine("Password: ");
    User* u = mgr.authenticate(username, password);
    if (!u || u->getRole() != Role::ADMIN) {
        std::cout << "  ! Invalid admin credentials.\n";
        pause();
        return;
    }
    std::cout << "  + Welcome, " << u->getUsername() << "!\n";
    adminMenu(mgr, *u);
}

static void studentLoginFlow(RegistrationManager& mgr) {
    while (true) {
        printHeader("Student Login");
        std::cout << "  1. Login\n";
        std::cout << "  2. Create new student account\n";
        std::cout << "  3. Back\n";
        int choice = readInt("\nChoose an option (1-3): ", 1, 3);
        if (choice == 3) return;
        if (choice == 2) {
            std::string username = readLine("Choose a username: ");
            if (username.empty()) { std::cout << "  ! Username required.\n"; pause(); continue; }
            if (mgr.usernameExists(username)) {
                std::cout << "  ! That username is already taken.\n";
                pause();
                continue;
            }
            std::string password = readLine("Choose a password: ");
            if (password.empty()) { std::cout << "  ! Password required.\n"; pause(); continue; }
            if (mgr.registerStudent(username, password)) {
                std::cout << "  + Account created. You can now log in.\n";
            } else {
                std::cout << "  ! Could not create account.\n";
            }
            pause();
            continue;
        }
        std::string username = readLine("Username: ");
        std::string password = readLine("Password: ");
        User* u = mgr.authenticate(username, password);
        if (!u || u->getRole() != Role::STUDENT) {
            std::cout << "  ! Invalid student credentials.\n";
            pause();
            continue;
        }
        std::cout << "  + Welcome, " << u->getUsername() << "!\n";
        studentMenu(mgr, *u);
        return;
    }
}

int main() {
    std::cout.setf(std::ios::unitbuf); // flush after each output for live console
    RegistrationManager mgr("event_management/data");

    while (true) {
        printHeader("EVENT MANAGEMENT DASHBOARD");
        std::cout << "  1. Admin Login\n";
        std::cout << "  2. Student Login\n";
        std::cout << "  3. Exit\n";
        std::cout << "\n  Demo accounts:\n";
        std::cout << "    Admin   -> admin / admin123\n";
        std::cout << "    Student -> alice / alice123  (or bob / bob123)\n";
        int choice = readInt("\nChoose an option (1-3): ", 1, 3);
        if (choice == 1) adminLoginFlow(mgr);
        else if (choice == 2) studentLoginFlow(mgr);
        else {
            std::cout << "\n  Goodbye!\n\n";
            return 0;
        }
    }
}
