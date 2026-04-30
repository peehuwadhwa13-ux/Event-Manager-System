#include "User.h"
#include <sstream>
#include <vector>

User::User() : username(""), password(""), role(Role::STUDENT) {}

User::User(const std::string& username, const std::string& password, Role role)
    : username(username), password(password), role(role) {}

std::string User::getUsername() const { return username; }
std::string User::getPassword() const { return password; }
Role User::getRole() const { return role; }

void User::setUsername(const std::string& v) { username = v; }
void User::setPassword(const std::string& v) { password = v; }
void User::setRole(Role v) { role = v; }

std::string User::roleString() const {
    return role == Role::ADMIN ? "ADMIN" : "STUDENT";
}

static std::string sanitize(const std::string& s) {
    std::string out;
    for (char c : s) {
        if (c == '|' || c == '\n' || c == '\r') out.push_back(' ');
        else out.push_back(c);
    }
    return out;
}

std::string User::toCsvLine() const {
    std::ostringstream oss;
    oss << sanitize(username) << '|' << sanitize(password) << '|' << roleString();
    return oss.str();
}

User User::fromCsvLine(const std::string& line) {
    std::vector<std::string> parts;
    std::string cur;
    for (char c : line) {
        if (c == '|') { parts.push_back(cur); cur.clear(); }
        else cur.push_back(c);
    }
    parts.push_back(cur);

    User u;
    if (parts.size() >= 3) {
        u.username = parts[0];
        u.password = parts[1];
        u.role = (parts[2] == "ADMIN") ? Role::ADMIN : Role::STUDENT;
    }
    return u;
}
