#ifndef REGISTRATION_MANAGER_H
#define REGISTRATION_MANAGER_H

#include "Event.h"
#include "User.h"
#include <string>
#include <vector>
#include <utility>

class RegistrationManager {
private:
    std::string eventsFile;
    std::string registrationsFile;
    std::string usersFile;

    std::vector<Event> events;
    std::vector<User> users;
    std::vector<std::pair<int, std::string>> registrations; // eventId, username

    int nextEventId;

    void loadEvents();
    void saveEvents() const;
    void loadRegistrations();
    void saveRegistrations() const;
    void loadUsers();
    void saveUsers() const;
    void seedDefaultsIfEmpty();

public:
    RegistrationManager(const std::string& dataDir);

    // Events
    const std::vector<Event>& getEvents() const;
    Event* findEventById(int id);
    int addEvent(const std::string& name, const std::string& date,
                 const std::string& venue, int capacity);
    bool deleteEvent(int id);
    std::vector<Event> searchEventsByName(const std::string& query) const;

    // Users
    User* authenticate(const std::string& username, const std::string& password);
    bool registerStudent(const std::string& username, const std::string& password);
    bool usernameExists(const std::string& username) const;

    // Registrations
    bool registerForEvent(int eventId, const std::string& username);
    bool isRegistered(int eventId, const std::string& username) const;
    int countRegistrations(int eventId) const;
    std::vector<std::string> registrantsFor(int eventId) const;
    std::vector<int> eventsForStudent(const std::string& username) const;

    // Stats
    int totalEvents() const;
    int totalStudents() const;
    int totalRegistrations() const;
};

#endif
