// Book.h — Declaration of the paper book class (the base class).
//
// A Book knows its own data (title, author, year, loan status) and the
// rules that concern ONE book: it can display itself, be borrowed,
// be returned, and write itself to a save file.

#ifndef BOOK_H
#define BOOK_H

#include <iostream>
#include <string>

class Book {
public:
    Book(const std::string& newTitle, const std::string& newAuthor, int newYear);

    // Virtual destructor: lets a derived class (EBook) be cleaned up
    // correctly even when it is handled through a Book pointer/reference.
    virtual ~Book() = default;

    // --- Getters: read from outside, but no setters (no direct modification) ---
    const std::string& getTitle() const;
    const std::string& getAuthor() const;
    int getYear() const;
    bool isBorrowed() const;
    std::string getStatusText() const;   // "Available" or "Borrowed", never 0/1

    // --- Loan operations: return true on success, false if refused ---
    // The object never prints here; the caller decides how to report it.
    bool borrow();
    bool giveBack();      // "return" is a C++ keyword, so the method is giveBack()

    // --- Virtual methods: EBook overrides these to add its own details ---
    virtual void display(std::ostream& out) const;
    virtual void save(std::ostream& out) const;

    // --- Validation rules shared by everyone (static = belongs to the class) ---
    static bool isValidText(const std::string& text);  // not empty, not only spaces, no ';'
    static bool isValidYear(int candidateYear);         // strictly positive

protected:
    // protected (not private) helper: derived classes can reuse the common
    // "Title | Author | Year | Status" part without touching the attributes.
    void displayCommonInfo(std::ostream& out) const;
    void saveCommonFields(std::ostream& out) const;

private:
    std::string title;
    std::string author;
    int year;
    bool borrowed;        // false = Available, true = Borrowed
};

#endif // BOOK_H
