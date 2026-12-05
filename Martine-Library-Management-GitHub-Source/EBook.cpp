// EBook.cpp — Implementation of the e-book class.

#include "EBook.h"

// The Book part is built by calling the Book constructor first,
// then we fill the e-book's own attribute.
EBook::EBook(const std::string& newTitle, const std::string& newAuthor, int newYear, double newSizeMB)
    : Book(newTitle, newAuthor, newYear), sizeMB(newSizeMB) {}

double EBook::getSizeMB() const { return sizeMB; }

void EBook::display(std::ostream& out) const {
    out << "[E-book] ";
    displayCommonInfo(out);              // reuse the shared part from Book
    out << " - " << sizeMB << " MB\n";
}

void EBook::save(std::ostream& out) const {
    out << "EBOOK;";
    saveCommonFields(out);               // reuse the shared fields from Book
    out << ';' << sizeMB << '\n';        // field 6: size in MB
}

void EBook::download(std::ostream& out) const {
    out << "Connecting to the digital library...\n";
    out << "Downloading \"" << getTitle() << "\" (" << sizeMB << " MB)...\n";
    out << "Download complete. (Simulation only: no real file was transferred.)\n";
    out << "Loan status unchanged: " << getStatusText() << "\n";
}

bool EBook::isValidSize(double candidateSize) {
    return candidateSize > 0.0;
}
