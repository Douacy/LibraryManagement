// ReadingJournal.cpp — Implementation of the reading journal (bonus).
//
// File format, one work per line (9 fields):
//   title;author;genre;finished(0/1);wishlist(0/1);starRating;s1,s2,...,s9;description;review
// Evaluation scores use -1 for "not answered".

#include "ReadingJournal.h"
#include <cmath>
#include <fstream>
#include <sstream>

const std::vector<std::string>& ReadingJournal::genres() {
    // 'static' local variable: built once, the first time the function runs.
    static const std::vector<std::string> list = {
        "Fiction", "Fantasy", "Science Fiction", "Classics", "History", "Romance",
        "Mystery", "Thriller", "Horror", "Dystopia", "Self Help",
        "Non-Fiction", "Educational", "Action"
    };
    return list;
}

const std::vector<std::string>& ReadingJournal::criteria() {
    // Same order as the scores vector. 0-4: universal, 5-6: fiction, 7-8: non-fiction.
    static const std::vector<std::string> list = {
        "Writing Quality", "Organization", "Engagement", "Enjoyment", "Content Value",
        "Characters", "Plot Strength", "Application", "Research"
    };
    return list;
}

bool ReadingJournal::isInList(const std::string& value, const std::vector<std::string>& list) {
    for (const std::string& item : list) {
        if (item == value) {
            return true;
        }
    }
    return false;
}

bool ReadingJournal::isValidStarRating(double rating) {
    // 0 (not rated) or 0.5, 1, 1.5 ... 5  ->  rating * 2 must be a whole number.
    return rating >= 0.0 && rating <= 5.0 && std::floor(rating * 2) == rating * 2;
}

bool ReadingJournal::isSafeText(const std::string& text, std::size_t maxLength) {
    // ';' separates the fields of the file and a line break would end the line.
    return text.size() <= maxLength
        && text.find(';') == std::string::npos
        && text.find('\n') == std::string::npos;
}

int ReadingJournal::answeredCount(const JournalEntry& entry) {
    int count = 0;
    for (int score : entry.scores) {
        if (score != NOT_ANSWERED) {
            ++count;
        }
    }
    return count;
}

double ReadingJournal::finalRating(const JournalEntry& entry) {
    // Same idea as an average of grades: sum of the answered scores / how many.
    int total = 0;
    int answered = 0;
    for (int score : entry.scores) {
        if (score != NOT_ANSWERED) {
            total += score;
            ++answered;
        }
    }
    if (answered == 0) {
        return entry.starRating;            // no evaluation: use the quick stars
    }
    return static_cast<double>(total) / answered;   // cast: avoid integer division
}

bool ReadingJournal::update(const std::string& title, const std::string& author,
                            const JournalEntry& entry, std::string& message) {
    if (title.empty() || author.empty()) {
        message = "Journal: the book's title and author are required.";
        return false;
    }
    if (!entry.genre.empty() && !isInList(entry.genre, genres())) {
        message = "Journal: unknown genre \"" + entry.genre + "\".";
        return false;
    }
    if (!isValidStarRating(entry.starRating)) {
        message = "Journal: the star rating must be between 0 and 5, in half stars.";
        return false;
    }
    if (static_cast<int>(entry.scores.size()) != CRITERIA_COUNT) {
        message = "Journal: the evaluation must have exactly 9 answers (or -1 when skipped).";
        return false;
    }
    for (int score : entry.scores) {
        if (score != NOT_ANSWERED && (score < 0 || score > 5)) {
            message = "Journal: each evaluation answer must be between 0 and 5.";
            return false;
        }
    }
    if (!isSafeText(entry.description, 1000)) {
        message = "Journal: the description is limited to 1000 characters, without ';' or line breaks.";
        return false;
    }
    if (!isSafeText(entry.review, 2000)) {
        message = "Journal: the review is limited to 2000 characters, without ';' or line breaks.";
        return false;
    }

    entries[std::make_pair(title, author)] = entry;   // creates OR replaces
    message = "Journal saved for \"" + title + "\".";
    return true;
}

JournalEntry ReadingJournal::getEntry(const std::string& title, const std::string& author) const {
    auto found = entries.find(std::make_pair(title, author));
    if (found == entries.end()) {
        return JournalEntry();            // no entry yet: default values
    }
    return found->second;                 // ->first is the key, ->second the value
}

bool ReadingJournal::saveToFile(const std::string& filename, std::string& message) const {
    std::ofstream file(filename);
    if (!file) {
        message = "Journal save failed: cannot open \"" + filename + "\" for writing.";
        return false;
    }
    for (const auto& item : entries) {
        const JournalEntry& entry = item.second;
        file << item.first.first << ';' << item.first.second << ';' << entry.genre << ';'
             << (entry.finished ? 1 : 0) << ';' << (entry.wishlist ? 1 : 0) << ';'
             << entry.starRating << ';';
        for (int i = 0; i < CRITERIA_COUNT; ++i) {
            file << (i > 0 ? "," : "") << entry.scores[i];
        }
        file << ';' << entry.description << ';' << entry.review << '\n';
    }
    file.close();   // finish the write now, so the check below can see a failure
    if (!file) {
        message = "Journal save failed while writing \"" + filename + "\".";
        return false;
    }
    message = "Journal saved (" + std::to_string(entries.size()) + " book(s)).";
    return true;
}

bool ReadingJournal::loadFromFile(const std::string& filename, std::string& message) {
    std::ifstream file(filename);
    if (!file) {
        message = "No journal file yet (\"" + filename + "\"): starting an empty journal.";
        return false;
    }
    int loaded = 0;
    int skipped = 0;
    std::string line;
    std::string ignored;
    while (std::getline(file, line)) {
        if (line.empty()) {
            continue;
        }
        std::vector<std::string> fields;
        std::istringstream lineStream(line);
        std::string field;
        while (std::getline(lineStream, field, ';')) {
            fields.push_back(field);
        }
        if (fields.size() == 8) {
            fields.push_back("");            // empty review: getline gives no 9th field
        }

        bool ok = (fields.size() == 9);
        JournalEntry entry;
        if (ok) {
            entry.genre = fields[2];
            // Preserve legacy journal data when retiring a genre.
            if (entry.genre == "Comedy" || entry.genre == "Fanfiction") {
                entry.genre.clear();
            }
            entry.finished = (fields[3] == "1");
            entry.wishlist = (fields[4] == "1");
            std::istringstream starStream(fields[5]);
            ok = static_cast<bool>(starStream >> entry.starRating);

            // "5,4,-1,..." -> split on ',' and convert each part to a number
            std::istringstream scoreStream(fields[6]);
            std::string part;
            entry.scores.clear();
            while (ok && std::getline(scoreStream, part, ',')) {
                std::istringstream number(part);
                int score;
                ok = static_cast<bool>(number >> score);
                entry.scores.push_back(score);
            }
            entry.description = fields[7];
            entry.review = fields[8];
        }
        if (ok) {
            ok = update(fields[0], fields[1], entry, ignored);   // re-applies every rule
        }
        ok ? ++loaded : ++skipped;
    }
    message = "Journal: " + std::to_string(loaded) + " book(s) loaded";
    if (skipped > 0) {
        message += ", " + std::to_string(skipped) + " invalid line(s) skipped";
    }
    message += ".";
    return true;
}
