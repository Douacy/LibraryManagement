// EBook.h — Declaration of the e-book class (derived from Book).
//
// "An e-book IS A book, plus a file size."  That "is a" sentence is the
// reason we use inheritance: EBook reuses everything Book already has
// and only adds what is specific to a digital book.

#ifndef EBOOK_H
#define EBOOK_H

#include "Book.h"

class EBook : public Book {
public:
    EBook(const std::string& newTitle, const std::string& newAuthor, int newYear, double newSizeMB);

    double getSizeMB() const;

    // 'override' asks the compiler to check that we really replace a
    // virtual method of Book (a typo would become a compile error).
    void display(std::ostream& out) const override;
    void save(std::ostream& out) const override;

    // Simulated download: only prints messages, never changes the loan status.
    void download(std::ostream& out) const;

    static bool isValidSize(double candidateSize);   // strictly positive

private:
    double sizeMB;    // the ONLY new attribute; title/author/... are inherited
};

#endif // EBOOK_H
