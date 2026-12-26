# Logbook

A reading and viewing journal for Android phones with a physical keyboard, designed for compact screens like the **Unihertz Titan 2 Elite**, **Unihertz Titan** and **Clicks Communicator**. Keep books and audiobooks together, switch to films or TV, and pick up where you left off.

<p>
  <img src="docs/books.png" width="32%" alt="Day theme with two books in Fast lane" />
  <img src="docs/series.png" width="32%" alt="Night theme showing a completed TV season and episode bookmark" />
  <img src="docs/profile.png" width="32%" alt="Monthly goals for books, films and TV seasons" />
</p>

## Try it

This is an early Android preview. To try the interface on a computer, [download the ZIP](https://github.com/gmirabella/logbook/archive/refs/heads/main.zip), extract it and open `index.html` in your browser. For Expo Go, see [Run on a phone](#run-on-a-phone).

Enter your name. Press **Tab** to switch from sample titles to **Empty logbook**, then **Enter** to start. Your library stays on this device. The browser and phone each keep their own copy.

## Add your first book

1. Press **Z** for Books, then **N** for a new title.
2. Type a title. Press **Enter** to use it as written or **Tab** to search online.
3. Pick **B** for Book or **A** for Audio.
4. Press **I** to put it **In progress** immediately. To save it for later, pick **L** for **Fast lane** or **G** for **General**, then **Enter**.

**Fast lane** is your shortlist of what to start next. **General** holds everything else you might want to start. When you finish, press **F**. You can then add a note or go straight back to the list.

## Keyboard guide

| Keys | Action |
| --- | --- |
| **W** / **S** | Move up or down. Keep going to change pages. |
| **A** / **D** | Switch tabs. The active icon has a text label. |
| **Enter** | Open a title or confirm a choice |
| **Esc** / **Back** | Go back |
| **H** | Home |
| **Z** · **C** · **V** | Books · Films · TV series |
| **R** | Search your saved titles, creators and notes |
| **N** · **I** · **F** | New title · In progress · Finish |
| **X** in a title | Drop it and optionally add a note |
| **U** in a closed title | Reopen it |
| **E** / **B** in TV details | Next episode / set a bookmark such as `2.6` |
| **P** | Goals. Use **A** / **D** for month or year, **Enter** to edit, **0** to disable a target. |
| **T** | Switch between Day and Night |
| **B** on Home | Import / Export |
| **?** / **/** | Key guide / command menu |

Arrow keys also work. On keyboards that send scroll events, swipe vertically to move through titles or horizontally to change tabs. Touch controls remain available.

Try `/add audio Dune`, `/find Dune` or `/theme night`. Press **Tab** to complete a command. Books and audio count toward the same goal. For TV, **F** counts a finished season.

## Move your library

Use **Home → Import / Export**. To start with your own library, choose **Empty logbook** on first launch.

- **Import** (`/import`) accepts Goodreads exports and UTF-8 CSV files up to 5 MB. Include the headers `Title` and `Author`. Separate columns with commas or semicolons. Check the preview and confirm. Existing matches are skipped.
- **Export** (`/export`) saves a Logbook CSV with all lists, notes and TV bookmarks. On Android, choose a writable folder. Keep the file private. Goals and profile settings stay on the original device.

```csv
Title,Author,Binding,Exclusive Shelf
Piranesi,Susanna Clarke,Hardcover,currently-reading
Dune,Frank Herbert,Audiobook,to-read
```

Catalogue searches use [Open Library](https://openlibrary.org/), [Wikidata](https://www.wikidata.org/) and [TVmaze](https://www.tvmaze.com/api) (CC BY-SA). Opening a book or film may request artwork using its title, ISBN or catalogue ID. If the artwork is unavailable, the controls still work offline.

## Run on a phone

With Node.js and npm installed, open a terminal in the extracted folder and run

```sh
npm ci
npm start -- --go
```

Connect your phone and computer to the same Wi-Fi and scan the terminal QR code with a compatible Expo Go version. The screenshots above are from a simulated compact viewport. Hardware testing is ongoing.

Typography uses VCR OSD Mono by Riciery Leal and IBM Plex Mono by IBM.
