// main.cpp — Menu and user interaction ONLY.
//
// main.cpp reads what the user types, turns it into the right type
// (text, whole number, decimal number), calls the Library, and prints
// the result. All business rules live in Book / EBook / Library.

#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include "Library.h"

namespace {   // helpers visible only inside this file

const std::string SAVE_FILE = "library.txt";

// Reads a whole line, so titles and names can contain spaces.
std::string readLine(const std::string& prompt) {
    std::cout << prompt;
    std::string line;
    if (!std::getline(std::cin, line)) {
        // Input stream closed (e.g. Ctrl+Z / Ctrl+D): stop cleanly instead of looping forever.
        std::cout << "\nInput closed. Exiting.\n";
        std::exit(0);
    }
    return line;
}

// Reads a whole number. Re-asks until the line contains ONLY an integer,
// so "abc", "12abc" or an empty line never crash or loop endlessly.
int readInt(const std::string& prompt) {
    while (true) {
        std::istringstream stream(readLine(prompt));
        int value;
        char leftover;
        if (stream >> value && !(stream >> leftover)) {
            return value;
        }
        std::cout << "  Please enter a whole number.\n";
    }
}

// Same idea for decimal numbers (e-book size, e.g. 3.2).
double readDouble(const std::string& prompt) {
    while (true) {
        std::istringstream stream(readLine(prompt));
        double value;
        char leftover;
        if (stream >> value && !(stream >> leftover)) {
            return value;
        }
        std::cout << "  Please enter a number (for example 3.2).\n";
    }
}

// Asks for a category and returns false if the choice is unknown.
bool readCategory(Category& category) {
    int choice = readInt("Category (1 = paper book, 2 = e-book): ");
    switch (choice) {
        case 1: category = Category::Paper;   return true;
        case 2: category = Category::Digital; return true;
        default:
            std::cout << "  Unknown category: please choose 1 or 2.\n";
            return false;
    }
}

void printResult(bool success, const std::string& message) {
    std::cout << (success ? "  OK: " : "  ERROR: ") << message << "\n";
}

void showMenu() {
    std::cout << "\n========== LIBRARY MANAGEMENT ==========\n"
              << "1. Add a paper book\n"
              << "2. Add an e-book\n"
              << "3. Display all items\n"
              << "4. Search by author\n"
              << "5. Borrow an item\n"
              << "6. Return an item\n"
              << "7. Download an e-book (simulation)\n"
              << "8. Remove an item\n"
              << "0. Save and quit\n"
              << "========================================\n";
}

} // namespace

int main() {
    Library library;
    std::string message;
    bool running = true;

    while (running) {
        showMenu();
        int choice = readInt("Your choice: ");
        std::cout << "\n";

        switch (choice) {
            case 1: {
                std::string title  = readLine("Title: ");
                std::string author = readLine("Author: ");
                int year           = readInt("Year: ");
                printResult(library.addPaperBook(title, author, year, message), message);
                break;
            }
            case 2: {
                std::string title  = readLine("Title: ");
                std::string author = readLine("Author: ");
                int year           = readInt("Year: ");
                double size        = readDouble("Size in MB: ");
                printResult(library.addEBook(title, author, year, size, message), message);
                break;
            }
            case 3:
                library.displayAll(std::cout);
                break;
            case 4: {
                std::string author = readLine("Author (exact, case-sensitive): ");
                library.searchByAuthor(author, std::cout);
                break;
            }
            case 5: {
                Category category;
                if (readCategory(category)) {
                    int number = readInt("Number shown in the list: ");
                    printResult(library.borrowItem(category, number, message), message);
                }
                break;
            }
            case 6: {
                Category category;
                if (readCategory(category)) {
                    int number = readInt("Number shown in the list: ");
                    printResult(library.returnItem(category, number, message), message);
                }
                break;
            }
            case 7: {
                int number = readInt("E-book number shown in the list: ");
                printResult(library.downloadEBook(number, std::cout, message), message);
                break;
            }
            case 8: {
                Category category;
                if (readCategory(category)) {
                    int number = readInt("Number shown in the list: ");
                    printResult(library.removeItem(category, number, message), message);
                }
                break;
            }
            case 0: {
                bool saved = library.saveToFile(SAVE_FILE, message);
                printResult(saved, message);
                if (saved) {
                    std::cout << "Goodbye!\n";
                    running = false;       // quit only if the save worked
                } else {
                    std::cout << "  Returning to the menu so your data is not lost.\n";
                }
                break;
            }
            default:
                std::cout << "  Unknown choice: please enter a number from the menu.\n";
                break;
        }
    }
    return 0;
}
