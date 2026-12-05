// gui/gui_main.cpp — BONUS: graphical interface (GUI) in the web browser.
//
// How it works:
//   - The browser page (gui/web/) shows the library and sends each action
//     (for example "borrow paper #1") to this local server.
//   - This program passes the request to the same Library object the console uses,
//     then sends the result back to the page as JSON.
//   - Book, EBook and Library were not changed for the GUI: the business logic
//     stays separate from the interface.
//
// The only external piece is cpp-httplib (third_party/httplib.h, one header file,
// MIT licence), which handles the network plumbing (HTTP) for us.

#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include "../third_party/httplib.h"
#include "../Library.h"
#include "../ReadingJournal.h"

namespace {

const std::string DEFAULT_LIBRARY_FILE = "library.txt";
const std::string JOURNAL_FILE = "journal.txt";
const int PORT = 8080;

// ---------- Small helpers to write JSON (the text format browsers understand) ----------

// Makes a piece of text safe to put between JSON quotes.
std::string jsonText(const std::string& text) {
    std::string result = "\"";
    for (char c : text) {
        switch (c) {
            case '"':  result += "\\\""; break;
            case '\\': result += "\\\\"; break;
            case '\n': result += "\\n";  break;
            case '\r': result += "\\r";  break;
            case '\t': result += "\\t";  break;
            default:
                if (static_cast<unsigned char>(c) < 0x20) {
                    result += ' ';       // other invisible control characters
                } else {
                    result += c;
                }
        }
    }
    return result + "\"";
}

std::string jsonNumbers(const std::vector<int>& numbers) {
    std::string result = "[";
    for (std::size_t i = 0; i < numbers.size(); ++i) {
        if (i > 0) result += ",";
        result += std::to_string(numbers[i]);
    }
    return result + "]";
}

// The common part of every item: title, author, year, status.
std::string jsonList(const std::vector<std::string>& items) {
    std::string result = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        if (i > 0) result += ",";
        result += jsonText(items[i]);
    }
    return result + "]";
}

std::string jsonDecimal(double value) {
    std::ostringstream text;
    text << value;
    return text.str();
}

// The common part of every item (title, author, year, loan status)
// + its journal entry (genre, finished, wishlist, ratings, description, review).
std::string jsonCommonFields(const Book& item, int number, const ReadingJournal& journal) {
    JournalEntry entry = journal.getEntry(item.getTitle(), item.getAuthor());
    std::vector<int> scores = entry.scores;
    return "\"number\":" + std::to_string(number)
         + ",\"title\":" + jsonText(item.getTitle())
         + ",\"author\":" + jsonText(item.getAuthor())
         + ",\"year\":" + std::to_string(item.getYear())
         + ",\"status\":" + jsonText(item.getStatusText())
         + ",\"genre\":" + jsonText(entry.genre)
         + ",\"finished\":" + (entry.finished ? "true" : "false")
         + ",\"wishlist\":" + (entry.wishlist ? "true" : "false")
         + ",\"starRating\":" + jsonDecimal(entry.starRating)
         + ",\"scores\":" + jsonNumbers(scores)
         + ",\"answered\":" + std::to_string(ReadingJournal::answeredCount(entry))
         + ",\"finalRating\":" + jsonDecimal(ReadingJournal::finalRating(entry))
         + ",\"description\":" + jsonText(entry.description)
         + ",\"review\":" + jsonText(entry.review);
}

std::string catalogueJson(const Library& library, const ReadingJournal& journal) {
    std::ostringstream json;
    json << "{\"paper\":[";
    const std::vector<Book>& paper = library.getPaperBooks();
    for (std::size_t i = 0; i < paper.size(); ++i) {
        if (i > 0) json << ",";
        json << "{" << jsonCommonFields(paper[i], static_cast<int>(i + 1), journal) << "}";
    }
    json << "],\"ebooks\":[";
    const std::vector<EBook>& ebooks = library.getEBooks();
    for (std::size_t i = 0; i < ebooks.size(); ++i) {
        if (i > 0) json << ",";
        json << "{" << jsonCommonFields(ebooks[i], static_cast<int>(i + 1), journal)
             << ",\"sizeMB\":" << ebooks[i].getSizeMB() << "}";
    }
    json << "]}";
    return json.str();
}

std::string resultJson(bool ok, const std::string& message) {
    return std::string("{\"ok\":") + (ok ? "true" : "false")
         + ",\"message\":" + jsonText(message) + "}";
}

// ---------- Helpers to read what the browser sent ----------

// Same strict rule as the console: the whole text must be a number.
bool toWhole(const std::string& text, int& value) {
    std::istringstream stream(text);
    char leftover;
    return (stream >> value) && !(stream >> leftover);
}

bool toDecimal(const std::string& text, double& value) {
    std::istringstream stream(text);
    char leftover;
    return (stream >> value) && !(stream >> leftover);
}

bool toCategory(const std::string& text, Category& category) {
    if (text == "paper")  { category = Category::Paper;   return true; }
    if (text == "ebook")  { category = Category::Digital; return true; }
    return false;
}

void sendJson(httplib::Response& response, const std::string& json) {
    response.set_content(json, "application/json; charset=utf-8");
}

} // namespace

// argc/argv = the words typed after the program name.
// ".\\LibraryGUI.exe my_library.txt" opens my_library.txt instead of library.txt.
int main(int argc, char* argv[]) {
    const std::string libraryFile = (argc > 1) ? argv[1] : DEFAULT_LIBRARY_FILE;
    Library library;
    ReadingJournal journal;
    std::string message;

    // BONUS: reload the previous session's data at startup.
    library.loadFromFile(libraryFile, message);
    std::cout << message << "\n";
    journal.loadFromFile(JOURNAL_FILE, message);
    std::cout << message << "\n";

    // Saves BOTH files; the result is OK only if both worked.
    auto saveAll = [&](std::string& reply) {
        std::string journalReply;
        bool libraryOk = library.saveToFile(libraryFile, reply);
        bool journalOk = journal.saveToFile(JOURNAL_FILE, journalReply);
        reply += " " + journalReply;
        return libraryOk && journalOk;
    };

    httplib::Server server;

    // The page itself (HTML/CSS/JS) and the optional cover images.
    server.set_mount_point("/", "./gui/web");
    server.set_mount_point("/covers", "./covers");
    server.set_mount_point("/assets", "./gui/assets");

    // ----- Each "route" = one thing the page can ask for -----

    server.Get("/api/catalogue", [&](const httplib::Request&, httplib::Response& response) {
        sendJson(response, catalogueJson(library, journal));
    });

    server.Get("/api/options", [&](const httplib::Request&, httplib::Response& response) {
        sendJson(response, "{\"genres\":" + jsonList(ReadingJournal::genres())
                         + ",\"criteria\":" + jsonList(ReadingJournal::criteria()) + "}");
    });

    server.Post("/api/journal", [&](const httplib::Request& request, httplib::Response& response) {
        JournalEntry entry;
        entry.genre = request.get_param_value("genre");
        entry.finished = request.get_param_value("finished") == "1";
        entry.wishlist = request.get_param_value("wishlist") == "1";
        entry.description = request.get_param_value("description");
        entry.review = request.get_param_value("review");
        if (!toDecimal(request.get_param_value("starRating"), entry.starRating)) {
            sendJson(response, resultJson(false, "Journal: invalid star rating."));
            return;
        }
        // "5,4,-1,..." -> nine whole numbers
        entry.scores.clear();
        std::istringstream scoreStream(request.get_param_value("scores"));
        std::string part;
        while (std::getline(scoreStream, part, ',')) {
            int score = 0;
            if (!toWhole(part, score)) {
                sendJson(response, resultJson(false, "Journal: invalid evaluation answer."));
                return;
            }
            entry.scores.push_back(score);
        }
        bool ok = journal.update(request.get_param_value("title"),
                                 request.get_param_value("author"), entry, message);
        sendJson(response, resultJson(ok, message));
    });

    server.Get("/api/search", [&](const httplib::Request& request, httplib::Response& response) {
        std::string author = request.get_param_value("author");
        bool flexible = request.get_param_value("mode") != "exact";   // GUI default: flexible (bonus)
        sendJson(response, "{\"paper\":" + jsonNumbers(library.matchingNumbers(Category::Paper, author, flexible))
                         + ",\"ebooks\":" + jsonNumbers(library.matchingNumbers(Category::Digital, author, flexible)) + "}");
    });

    server.Post("/api/add", [&](const httplib::Request& request, httplib::Response& response) {
        std::string type   = request.get_param_value("type");
        std::string title  = request.get_param_value("title");
        std::string author = request.get_param_value("author");
        int year = 0;
        if (!toWhole(request.get_param_value("year"), year)) {
            sendJson(response, resultJson(false, "Invalid year: please enter a whole number."));
            return;
        }
        bool ok;
        if (type == "ebook") {
            double size = 0.0;
            if (!toDecimal(request.get_param_value("size"), size)) {
                sendJson(response, resultJson(false, "Invalid size: please enter a number (for example 3.2)."));
                return;
            }
            ok = library.addEBook(title, author, year, size, message);
        } else {
            ok = library.addPaperBook(title, author, year, message);
        }
        sendJson(response, resultJson(ok, message));
    });

    // Borrow, return and remove share the same steps, so one helper builds the 3 routes.
    enum class Action { Borrow, Return, Remove };
    auto itemRoute = [&](Action action) {
        return [&library, action](const httplib::Request& request, httplib::Response& response) {
            Category category;
            int number = 0;
            std::string reply;
            if (!toCategory(request.get_param_value("category"), category)
                || !toWhole(request.get_param_value("number"), number)) {
                sendJson(response, resultJson(false, "Invalid category or number."));
                return;
            }
            bool ok = false;
            switch (action) {
                case Action::Borrow: ok = library.borrowItem(category, number, reply); break;
                case Action::Return: ok = library.returnItem(category, number, reply); break;
                case Action::Remove: ok = library.removeItem(category, number, reply); break;
            }
            sendJson(response, resultJson(ok, reply));
        };
    };
    server.Post("/api/borrow", itemRoute(Action::Borrow));
    server.Post("/api/return", itemRoute(Action::Return));
    server.Post("/api/remove", itemRoute(Action::Remove));

    server.Post("/api/download", [&](const httplib::Request& request, httplib::Response& response) {
        int number = 0;
        if (!toWhole(request.get_param_value("number"), number)) {
            sendJson(response, resultJson(false, "Invalid number."));
            return;
        }
        // download() writes to an std::ostream: here we give it a STRING stream
        // instead of std::cout, and send the captured text to the browser.
        std::ostringstream captured;
        bool ok = library.downloadEBook(number, captured, message);
        sendJson(response, resultJson(ok, ok ? captured.str() : message));
    });

    server.Post("/api/save", [&](const httplib::Request&, httplib::Response& response) {
        bool ok = saveAll(message);
        sendJson(response, resultJson(ok, message));
    });

    server.Post("/api/quit", [&](const httplib::Request&, httplib::Response& response) {
        bool ok = saveAll(message);
        sendJson(response, resultJson(ok, message));
        if (ok) {
            server.stop();               // quit only if the save worked (same rule as the console)
        }
    });

    std::string address = "http://localhost:" + std::to_string(PORT);
    std::cout << "Library GUI running at " << address << "\n"
              << "Use \"Save & quit\" in the page (or Ctrl+C here) to stop.\n";

#ifdef _WIN32
    std::system(("start " + address).c_str());   // open the default browser on Windows
#endif

    if (!server.listen("localhost", PORT)) {
        std::cout << "Could not start the GUI: port " << PORT << " is already in use?\n";
        return 1;
    }
    std::cout << "GUI stopped. Goodbye!\n";
    return 0;
}
