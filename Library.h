// Library.h — Declaration of the library class.
//
// The Library OWNS two separate collections (composition): one vector of
// paper books and one vector of e-books. It handles every catalogue
// operation, so main.cpp never touches the vectors directly.

#ifndef LIBRARY_H
#define LIBRARY_H

#include <iostream>
#include <string>
#include <vector>
#include "Book.h"
#include "EBook.h"

// The two categories a user can choose from.
enum class Category { Paper, Digital };

class Library {
public:
    // Each operation returns true/false and fills 'message' with the
    // reason, so ANY interface (console, GUI...) can show the result.
    bool addPaperBook(const std::string& title, const std::string& author,
                      int year, std::string& message);
    bool addEBook(const std::string& title, const std::string& author,
                  int year, double sizeMB, std::string& message);

    void displayAll(std::ostream& out) const;
    void searchByAuthor(const std::string& author, std::ostream& out) const;

    // 'number' is the number DISPLAYED to the user (starts at 1).
    bool borrowItem(Category category, int number, std::string& message);
    bool returnItem(Category category, int number, std::string& message);
    // BONUS: removes a copy from its collection (refused while it is borrowed).
    // The numbers of the following items move down by one.
    bool removeItem(Category category, int number, std::string& message);
    bool downloadEBook(int number, std::ostream& out, std::string& message) const;

    bool saveToFile(const std::string& filename, std::string& message) const;

    // BONUS: reload a file written by saveToFile(). Invalid lines are skipped.
    bool loadFromFile(const std::string& filename, std::string& message);

    // Displayed numbers (1, 2, ...) of the items written by 'author' in one category.
    // flexible = false: same exact, case-sensitive rule as searchByAuthor() (required).
    // flexible = true (BONUS): ignores case and word order, accepts partial words,
    //   e.g. "austen JA" finds "Jane Austen".
    std::vector<int> matchingNumbers(Category category, const std::string& author,
                                     bool flexible = false) const;

    std::size_t paperCount() const;
    std::size_t ebookCount() const;

    // Read-only access (const reference): an interface can LOOK at the
    // collections to draw them, but cannot modify them directly.
    const std::vector<Book>& getPaperBooks() const;
    const std::vector<EBook>& getEBooks() const;

private:
    std::vector<Book>  paperBooks;   // collection 1: paper books
    std::vector<EBook> ebooks;       // collection 2: e-books

    // Converts a displayed number (1..size) into a safe pointer to the item,
    // or nullptr if the number is out of range. One place = one rule.
    Book* findItem(Category category, int number);
    static std::string categoryName(Category category);

    // Validation shared by addPaperBook() and addEBook(): title, author, year.
    static bool checkCommonFields(const std::string& title, const std::string& author,
                                  int year, std::string& message);

    // The ONE place where the author-matching rule lives (exact, case-sensitive).
    static bool isWrittenBy(const Book& item, const std::string& author);
    static bool looselyMatches(const std::string& author, const std::string& query);
    static std::string toLowerCase(const std::string& text);

    // Text -> number conversions used when reading the save file.
    static bool parseWhole(const std::string& text, int& value);
    static bool parseDecimal(const std::string& text, double& value);
};

#endif // LIBRARY_H
