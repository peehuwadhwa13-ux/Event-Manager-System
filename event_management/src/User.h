#ifndef USER_H
#define USER_H

#include <string>

enum class Role { ADMIN, STUDENT };

class User {
private:
    std::string username;
    std::string password;
    Role role;

public:
    User();
    User(const std::string& username, const std::string& password, Role role);

    std::string getUsername() const;
    std::string getPassword() const;
    Role getRole() const;

    void setUsername(const std::string& v);
    void setPassword(const std::string& v);
    void setRole(Role v);

    std::string roleString() const;
    std::string toCsvLine() const;
    static User fromCsvLine(const std::string& line);
};

#endif
