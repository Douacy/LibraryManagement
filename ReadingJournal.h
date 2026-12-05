// ReadingJournal.h — BONUS: a personal reading journal kept NEXT TO the library,
// in its own file journal.txt (genre, finished, wishlist, rating, evaluation,
// description, review).
//
// Why a separate class instead of new attributes in Book?
//   - The brief fixes the library.txt format (5 or 6 fields): it must not change.
//   - A review belongs to the WORK ("Pride and Prejudice" by Jane Austen),
//     not to one physical copy. Two copies of the same book share one entry.
//   - "Finished reading" and "wishlist" are about ME as a reader, not about the
//     loan status (Available / Borrowed) of a copy.

#ifndef READINGJOURNAL_H
#define READINGJOURNAL_H

#include <map>
#include <string>
#include <utility>
#include <vector>

// Number of evaluation questions: 5 universal + 2 fiction add-ons + 2 non-fiction add-ons.
const int CRITERIA_COUNT = 9;
const int NOT_ANSWERED = -1;

// A struct is a small bundle of data with public fields (no rules of its own).
struct JournalEntry {
    std::string genre;                 // one of ReadingJournal::genres(), or "" if not set
    bool finished = false;             // I finished reading it
    bool wishlist = false;             // I want it (whether it is available or not)
    double starRating = 0.0;           // quick rating: 0 = none, else 0.5 .. 5 in half stars
    std::vector<int> scores = std::vector<int>(CRITERIA_COUNT, NOT_ANSWERED); // 0..5 or -1
    std::string description;           // what the book is about
    std::string review;                // what I thought of it
};

class ReadingJournal {
public:
    // Creates or replaces the entry of one work. Returns false (and why) if invalid.
    bool update(const std::string& title, const std::string& author,
                const JournalEntry& entry, std::string& message);

    // Returns the entry of a work, or a default (empty) entry if there is none.
    JournalEntry getEntry(const std::string& title, const std::string& author) const;

    // The rating to display: the average of the answered evaluation questions,
    // or the quick star rating if no question was answered.
    static double finalRating(const JournalEntry& entry);
    static int answeredCount(const JournalEntry& entry);

    bool saveToFile(const std::string& filename, std::string& message) const;
    bool loadFromFile(const std::string& filename, std::string& message);

    static const std::vector<std::string>& genres();
    static const std::vector<std::string>& criteria();

private:
    // std::map = a dictionary: KEY (title, author) -> VALUE (the entry).
    // std::pair groups two values, so the key is the title AND the author.
    std::map<std::pair<std::string, std::string>, JournalEntry> entries;

    static bool isInList(const std::string& value, const std::vector<std::string>& list);
    static bool isValidStarRating(double rating);
    static bool isSafeText(const std::string& text, std::size_t maxLength);
};

#endif // READINGJOURNAL_H
