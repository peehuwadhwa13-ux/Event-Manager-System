#ifndef EVENT_H
#define EVENT_H

#include <string>
#include <iostream>

class Event {
private:
    int id;
    std::string name;
    std::string date;
    std::string venue;
    int capacity;

public:
    Event();
    Event(int id, const std::string& name, const std::string& date,
          const std::string& venue, int capacity);

    int getId() const;
    std::string getName() const;
    std::string getDate() const;
    std::string getVenue() const;
    int getCapacity() const;

    void setId(int id);
    void setName(const std::string& name);
    void setDate(const std::string& date);
    void setVenue(const std::string& venue);
    void setCapacity(int capacity);

    std::string toCsvLine() const;
    static Event fromCsvLine(const std::string& line);
};

#endif
