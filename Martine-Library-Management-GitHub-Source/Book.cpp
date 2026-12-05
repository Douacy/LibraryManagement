// Book.cpp — Implementation of the paper book class.

#include "Book.h"

// Constructor: every new book starts Available (borrowed = false).
// The member initialiser list (after the ':') fills attributes directly.
Book::Book(const std::string& newTitle, const std::string& newAuthor, int newYear)
    : title(newTitle), author(newAuthor), year(newYear), borrowed(false) {}

const std::string& Book::getTitle() const  { return title; }
const std::string& Book::getAuthor() const { return author; }
int Book::getYear() const                  { return year; }
bool Book::isBorrowed() const              { return borrowed; }

std::string Book::getStatusText() const {
    return borrowed ? "Borrowed" : "Available";
}

bool Book::borrow() {
    if (borrowed) {
        return false;          // already borrowed: state unchanged, failure reported
    }
    borrowed = true;
    return true;
}

bool Book::giveBack() {
    if (!borrowed) {
        return false;          // already available: state unchanged, failure reported
    }
    borrowed = false;
    return true;
}

void Book::displayCommonInfo(std::ostream& out) const {
    out << "\"" << title << "\" by " << author
        << " (" << year << ") - " << getStatusText();
}

void Book::display(std::ostream& out) const {
    out << "[Paper book] ";
    displayCommonInfo(out);
    out << "\n";
}

void Book::saveCommonFields(std::ostream& out) const {
    // Fields 2 to 5 of the file format: title;author;year;status(0/1)
    out << title << ';' << author << ';' << year << ';' << (borrowed ? 1 : 0);
}

void Book::save(std::ostream& out) const {
    out << "BOOK;";
    saveCommonFields(out);
    out << '\n';
}

bool Book::isValidText(const std::string& text) {
    const std::size_t MAX_LENGTH = 200;   // keeps displays readable; very long input is refused
    if (text.empty() || text.size() > MAX_LENGTH) {
        return false;
    }
    if (text.find(';') != std::string::npos) {
        return false;                     // ';' is the file separator, so it is forbidden
    }
    // find_first_not_of(" \t") == npos means "only spaces/tabs were found"
    return text.find_first_not_of(" \t") != std::string::npos;
}

bool Book::isValidYear(int candidateYear) {
    return candidateYear > 0;
}
