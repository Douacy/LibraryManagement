# Makefile — build instructions.
#   make            build the console app (the core version)
#   make gui        build the graphical interface (bonus)
#   make clean      delete the built programs
# On Windows with MSYS2 the command is "mingw32-make" instead of "make".
# Note: recipe lines below MUST start with a TAB, not spaces.

CXX      = g++
CXXFLAGS = -std=c++11 -Wall -Wextra
CORE     = Book.cpp EBook.cpp Library.cpp
HEADERS  = Book.h EBook.h Library.h

ifeq ($(OS),Windows_NT)
    GUI_LIBS = -lws2_32          # Windows network library (needed by the GUI)
else
    GUI_LIBS = -pthread
endif

LibraryManagement: main.cpp $(CORE) $(HEADERS)
	$(CXX) $(CXXFLAGS) main.cpp $(CORE) -o LibraryManagement

gui: gui/gui_main.cpp $(CORE) ReadingJournal.cpp ReadingJournal.h $(HEADERS)
	$(CXX) $(CXXFLAGS) gui/gui_main.cpp $(CORE) ReadingJournal.cpp -o LibraryGUI $(GUI_LIBS)

clean:
	rm -f LibraryManagement LibraryManagement.exe LibraryGUI LibraryGUI.exe

.PHONY: gui clean
