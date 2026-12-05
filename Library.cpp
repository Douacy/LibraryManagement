// Library.cpp — Implementation of the library class.

#include "Library.h"
#include <cctype>
#include <fstream>
#include <sstream>

// Checks shared by BOTH kinds of items, written once (no duplicated blocks).
bool Library::checkCommonFields(const std::string& title, const std::string& author,
                                int year, std::string& message) {
    if (!Book::isValidText(title)) {
        message = "Invalid title: it cannot be empty, only spaces, contain ';' or exceed 200 characters.";
        return false;
    }
    if (!Book::isValidText(author)) {
        message = "Invalid author: it cannot be empty, only spaces, contain ';' or exceed 200 characters.";
        return false;
    }
    if (!Book::isValidYear(year)) {
        message = "Invalid year: it must be a strictly positive integer.";
        return false;
    }
    return true;
}

bool Library::addPaperBook(const std::string& title, const std::string& author,
                           int year, std::string& message) {
    if (!checkCommonFields(title, author, year, message)) {
        return false;
    }
    paperBooks.push_back(Book(title, author, year));
    message = "Paper book added successfully.";
    return true;
}

bool Library::addEBook(const std::string& title, const std::string& author,
                       int year, double sizeMB, std::string& message) {
    // Same rules as a paper book, then the e-book's own rule (the size).
    if (!checkCommonFields(title, author, year, message)) {
        return false;
    }
    if (!EBook::isValidSize(sizeMB)) {
        message = "Invalid size: it must be strictly positive.";
        return false;
    }
    ebooks.push_back(EBook(title, author, year, sizeMB));
    message = "E-book added successfully.";
    return true;
}

void Library::displayAll(std::ostream& out) const {
    if (paperBooks.empty() && ebooks.empty()) {
        out << "The library is empty.\n";
        return;
    }

    out << "--- Paper books ---\n";
    if (paperBooks.empty()) {
        out << "  (no paper books)\n";
    }
    for (std::size_t i = 0; i < paperBooks.size(); ++i) {
        out << "  " << (i + 1) << ". ";          // displayed number = index + 1
        paperBooks[i].display(out);
    }

    out << "--- E-books ---\n";
    if (ebooks.empty()) {
        out << "  (no e-books)\n";
    }
    for (std::size_t i = 0; i < ebooks.size(); ++i) {
        out << "  " << (i + 1) << ". ";
        ebooks[i].display(out);
    }
}

void Library::searchByAuthor(const std::string& author, std::ostream& out) const {
    // Gather matches from BOTH collections into one list of Book pointers.
    // Calling display() through a Book pointer uses POLYMORPHISM:
    // the e-book version runs for e-books, the book version for books.
    std::vector<const Book*> results;
    for (const Book& book : paperBooks) {
        if (isWrittenBy(book, author)) {
            results.push_back(&book);
        }
    }
    for (const EBook& ebook : ebooks) {
        if (isWrittenBy(ebook, author)) {
            results.push_back(&ebook);
        }
    }

    if (results.empty()) {
        out << "No item found for author \"" << author << "\".\n";
        return;
    }
    out << results.size() << " item(s) found for \"" << author << "\":\n";
    for (const Book* item : results) {
        out << "  ";
        item->display(out);                         // virtual call
    }
}

Book* Library::findItem(Category category, int number) {
    // Validate BEFORE converting: displayed number 1..size -> index 0..size-1
    if (category == Category::Paper) {
        if (number < 1 || static_cast<std::size_t>(number) > paperBooks.size()) {
            return nullptr;
        }
        return &paperBooks[number - 1];
    }
    if (number < 1 || static_cast<std::size_t>(number) > ebooks.size()) {
        return nullptr;
    }
    return &ebooks[number - 1];     // an EBook* converts safely to a Book*
}

std::string Library::categoryName(Category category) {
    return category == Category::Paper ? "paper book" : "e-book";
}

bool Library::borrowItem(Category category, int number, std::string& message) {
    Book* item = findItem(category, number);
    if (item == nullptr) {
        message = "No " + categoryName(category) + " has the number " + std::to_string(number) + ".";
        return false;
    }
    if (!item->borrow()) {
        message = "\"" + item->getTitle() + "\" is already borrowed.";
        return false;
    }
    message = "\"" + item->getTitle() + "\" is now borrowed.";
    return true;
}

bool Library::returnItem(Category category, int number, std::string& message) {
    Book* item = findItem(category, number);
    if (item == nullptr) {
        message = "No " + categoryName(category) + " has the number " + std::to_string(number) + ".";
        return false;
    }
    if (!item->giveBack()) {
        message = "\"" + item->getTitle() + "\" is not borrowed, so it cannot be returned.";
        return false;
    }
    message = "\"" + item->getTitle() + "\" has been returned and is available again.";
    return true;
}

bool Library::removeItem(Category category, int number, std::string& message) {
    Book* item = findItem(category, number);
    if (item == nullptr) {
        message = "No " + categoryName(category) + " has the number " + std::to_string(number) + ".";
        return false;
    }
    if (item->isBorrowed()) {
        message = "\"" + item->getTitle() + "\" is borrowed: return it before removing it.";
        return false;
    }
    message = "\"" + item->getTitle() + "\" has been removed from the library.";
    // erase() takes a POSITION: begin() is position 0, so begin() + (number - 1)
    // is the chosen item. Everything after it moves one place to the left.
    if (category == Category::Paper) {
        paperBooks.erase(paperBooks.begin() + (number - 1));
    } else {
        ebooks.erase(ebooks.begin() + (number - 1));
    }
    return true;
}

bool Library::downloadEBook(int number, std::ostream& out, std::string& message) const {
    if (number < 1 || static_cast<std::size_t>(number) > ebooks.size()) {
        message = "No e-book has the number " + std::to_string(number) + ".";
        return false;
    }
    ebooks[number - 1].download(out);
    message = "Download simulation finished.";
    return true;
}

bool Library::saveToFile(const std::string& filename, std::string& message) const {
    // std::ofstream opens the file in "truncate" mode by default:
    // each save REPLACES the previous content.
    std::ofstream file(filename);
    if (!file) {
        message = "Save failed: cannot open \"" + filename + "\" for writing.";
        return false;
    }
    for (const Book& book : paperBooks) {
        book.save(file);
    }
    for (const EBook& ebook : ebooks) {
        ebook.save(file);
    }
    file.close();   // finish the write now, so the check below can see a failure
    if (!file) {
        message = "Save failed: an error occurred while writing \"" + filename + "\".";
        return false;
    }
    message = "Library saved to \"" + filename + "\" ("
              + std::to_string(paperBooks.size() + ebooks.size()) + " item(s)).";
    return true;
}

bool Library::loadFromFile(const std::string& filename, std::string& message) {
    std::ifstream file(filename);
    if (!file) {
        message = "No saved library found (\"" + filename + "\"): starting with an empty library.";
        return false;
    }

    int loadedCount = 0;
    int skippedCount = 0;
    std::string line;
    std::string ignoredMessage;

    while (std::getline(file, line)) {
        if (line.empty()) {
            continue;
        }
        // Split the line on ';' into a list of fields.
        std::vector<std::string> fields;
        std::istringstream lineStream(line);
        std::string field;
        while (std::getline(lineStream, field, ';')) {
            fields.push_back(field);
        }

        // Expected: BOOK + 4 fields (5 total) or EBOOK + 5 fields (6 total).
        bool isPaper = (fields.size() == 5 && fields[0] == "BOOK");
        bool isDigital = (fields.size() == 6 && fields[0] == "EBOOK");
        int year = 0;
        int status = -1;
        double sizeMB = 0.0;

        bool numbersOk = (isPaper || isDigital)
                         && parseWhole(fields[3], year)
                         && parseWhole(fields[4], status)
                         && (status == 0 || status == 1);
        if (numbersOk && isDigital) {
            numbersOk = parseDecimal(fields[5], sizeMB);
        }

        // Re-use the normal "add" operations: they apply every validation rule.
        bool added = false;
        if (numbersOk && isPaper) {
            added = addPaperBook(fields[1], fields[2], year, ignoredMessage);
        } else if (numbersOk && isDigital) {
            added = addEBook(fields[1], fields[2], year, sizeMB, ignoredMessage);
        }

        if (!added) {
            ++skippedCount;              // damaged line: skip it, keep going
            continue;
        }
        if (status == 1) {               // restore the "Borrowed" state
            Category category = isPaper ? Category::Paper : Category::Digital;
            int lastNumber = static_cast<int>(isPaper ? paperBooks.size() : ebooks.size());
            borrowItem(category, lastNumber, ignoredMessage);
        }
        ++loadedCount;
    }

    message = "Loaded " + std::to_string(loadedCount) + " item(s) from \"" + filename + "\"";
    if (skippedCount > 0) {
        message += " (" + std::to_string(skippedCount) + " invalid line(s) skipped)";
    }
    message += ".";
    return true;
}

std::vector<int> Library::matchingNumbers(Category category, const std::string& author,
                                          bool flexible) const {
    std::vector<int> numbers;
    if (category == Category::Paper) {
        for (std::size_t i = 0; i < paperBooks.size(); ++i) {
            const std::string& name = paperBooks[i].getAuthor();
            if (flexible ? looselyMatches(name, author) : isWrittenBy(paperBooks[i], author)) {
                numbers.push_back(static_cast<int>(i + 1));
            }
        }
    } else {
        for (std::size_t i = 0; i < ebooks.size(); ++i) {
            const std::string& name = ebooks[i].getAuthor();
            if (flexible ? looselyMatches(name, author) : isWrittenBy(ebooks[i], author)) {
                numbers.push_back(static_cast<int>(i + 1));
            }
        }
    }
    return numbers;
}

bool Library::isWrittenBy(const Book& item, const std::string& author) {
    return item.getAuthor() == author;          // exact, case-sensitive
}

std::string Library::toLowerCase(const std::string& text) {
    std::string result = text;
    for (char& letter : result) {               // & = change the letters IN the copy
        letter = static_cast<char>(std::tolower(static_cast<unsigned char>(letter)));
    }
    return result;
}

bool Library::looselyMatches(const std::string& author, const std::string& query) {
    // Every word of the query must appear somewhere in the author's name,
    // in any order and any case: "austen ja" -> "jane austen" contains "austen" and "ja".
    std::string name = toLowerCase(author);
    std::istringstream words(toLowerCase(query));
    std::string word;
    bool hasWord = false;
    while (words >> word) {                     // >> reads one word at a time
        hasWord = true;
        if (name.find(word) == std::string::npos) {
            return false;
        }
    }
    return hasWord;                             // an empty search matches nothing
}

bool Library::parseWhole(const std::string& text, int& value) {
    std::istringstream stream(text);
    char leftover;
    return (stream >> value) && !(stream >> leftover);
}

bool Library::parseDecimal(const std::string& text, double& value) {
    std::istringstream stream(text);
    char leftover;
    return (stream >> value) && !(stream >> leftover);
}

std::size_t Library::paperCount() const { return paperBooks.size(); }
std::size_t Library::ebookCount() const { return ebooks.size(); }

const std::vector<Book>& Library::getPaperBooks() const { return paperBooks; }
const std::vector<EBook>& Library::getEBooks() const { return ebooks; }
