<h1><img src="assets/icon.png" width="40" height="40" alt="" align="absmiddle" /> Logbook</h1>

A reading and viewing journal for Android phones with physical keyboards. Designed around the compact screen of the **Unihertz Titan 2 Elite**, Logbook puts a short list of titles, your place in it and the keys you need on one screen. Other target devices include the **Unihertz Titan** and **Clicks Communicator**.

[**Download the latest Android APK**](https://github.com/gmirabella/logbook/releases/latest/download/Logbook.apk) · [Release notes and SHA-256](https://github.com/gmirabella/logbook/releases/latest)

[Add a title](#add-a-book-film-or-tv-series) · [Keyboard guide](#keyboard-guide) · [Themes and fonts](#choose-your-theme-and-font) · [Install](#install-on-android) · [Import and export](#bring-your-library)

<p align="center">
  <img src="docs/titan-orange.png" width="48%" alt="Books in Day, with a whale, a reading list and book or audio tags" />
  <img src="docs/titan-catppuccin.png" width="48%" alt="TV series in Catppuccin Mocha, with an empty swing and episode bookmarks" />
</p>

*Titan 2 Elite Pro mockups with sample titles. Books in Day (left) and TV series in Catppuccin Mocha (right).*

**Choose any of 6 themes and 6 fonts.** Press **T → 1** for Day or **T → 3** for Catppuccin Mocha. Both examples use **K → 1** for VCR OSD Mono. [See the full list](#choose-your-theme-and-font).

## Add a book, film or TV series

Press one key at a time. **Z → N** means press **Z**, then **N**. Lowercase works.

| To add | Start with | Online search |
| --- | --- | --- |
| Book or audiobook | **Z → N** | Open Library |
| Film | **C → N** | Wikidata |
| TV series | **V → N** | TVmaze |

1. **Type only the title.** Press **Tab** or tap **SEARCH** to look it up online. Press **Enter** or tap **MANUAL** to enter it yourself.
2. **Add the second line.**
   - **Online** · Use **W** and **S** to highlight a result, then **Enter** to choose it. The second line comes from the result. Press **R** to change your search or **M** to switch to manual entry.
   - **Manual** · Enter the author for books and audiobooks, the director for films or the creator for TV. Press **Enter** to continue. You can leave this field empty.
3. **Choose the format for books.** Press **B** for a printed book or ebook, **A** for an audiobook. Both share the Books list and count toward the same goal. Films and TV skip this step.
4. **Decide when to start.** Press **I** to save and start now. To save for later, press **L → Enter** for your Fast lane shortlist or **G → Enter** for General.

**Example** · To start listening to *Dune* now, press **Z → N**, type `Dune`, press **Tab**, highlight Frank Herbert’s book and press **Enter → A → I**.

**Fix a saved title** · Open it with **Enter**, then press **T**. Edit the title, press **Enter**, edit the second line and press **Enter** to save. Your notes, dates and progress stay in place.

If you saved `Dune, Frank Herbert` with an empty author field, press **Tab** or tap **SPLIT** on the edit screen. Check both fields before pressing **Enter** to save. This splits at the last comma only when you ask for it.

**Already saved it?** Press **R** from Home or a list. Type part of a title, author or note and press **Enter**. This searches your own journal across Books, Films and TV. Use **N** for an online lookup.

## Keyboard guide

The bottom row shows what the keys do on the current screen. While you’re typing, letters go into the field. Press **?** on Home or in a list for a reminder.

### Home and lists

| Key | Action |
| --- | --- |
| **Z** · **C** · **V** | Open Books · Films · TV series |
| **X** | Return to your most recent Films or TV list |
| **H** | Go Home |
| **W** · **S** | Move up · down. Keep going to reach the next page |
| **A** · **D** | Previous tab · next tab within this list |
| **Enter** | Open the highlighted title or confirm a menu choice |
| **N** · **R** | New title · find a saved title |
| **P** | Profile and goals |
| **T** · **K** | Choose theme · choose font |
| **/** | Open the command field |
| **Android Back** | Go back. Outside text fields, **Backspace** also works |

You can also tap the controls or swipe through lists. Some Android keyboards handle **Tab** and keyboard swipes differently in Expo Go. If Tab moves focus, tap **SEARCH**. If swiping on the keyboard does nothing, use **W** and **S**.

### Start, finish or drop a title

**Fast lane** is your shortlist. **General** holds the rest of your backlog. A title moves to **In progress** or **Watching** when you start it.

| Where | Key | Action |
| --- | --- | --- |
| Fast lane or General | **I** | Start now |
| Any unfinished title | **F** | Finish a book, film or the current TV season |
| Details of any title | **T** | Edit the title and its second line |
| Details of a queued title | **M** | Move between Fast lane and General, then **Enter** to save |
| Details of an unfinished title | **X** | Move it to Dropped and keep its history |
| Details of any title | **R** | Review permanent removal on a separate screen |
| Book or audiobook details, in any tab | **N** | Add or read a note. Press **Enter** to edit or save |
| Finished or dropped film or TV details | **N** | Add or read a note. Press **Enter** to edit or save |
| Finished or dropped details | **U** | Reopen the title in its previous tab |

**X** only drops a title when its details are open. Finished books show **READ** or **LISTENED**.

**Remove a title** · Open it with **Enter**, then press **R**. Check the title and author. **Keep** is selected by default. Press **N** or **Back** to cancel, or **Y** to delete permanently. This removes the note, TV bookmarks and all seasons, and adjusts monthly and yearly progress. Existing CSV files stay unchanged. In a list, **R** still opens Find.

To jot something down, tap a book or open it with **Enter**, then choose **Add note**. To change it later, choose **Read note → Enter**. Saving keeps the book in its current tab. In a list, **N** still adds a new title.

### TV episodes and seasons

Open a series with **Enter**. While watching, press **E** for the next episode or **B** to set your place. Replace the bookmark with `2.6` for season 2, episode 6 and press **Enter**. Press **F** to finish that season. In the finished season’s details, **E** starts the next season at episode 1.

### Goals

Press **P**. Use **A** or **D** to switch between Month and Year, then **W** or **S** to select Books, Films or TV seasons. Press **Enter**, replace the target and press **Enter** to save. Set it to **0** to turn it off.

### Commands

Press **/** once. The slash is already in the field. Type the rest of the command and press **Enter**.

| Example | What happens |
| --- | --- |
| `/add audio Dune` | Asks for the author. Press **Enter** to continue, then **I** to start listening |
| `/add film Arrival` | Asks for the director. Press **Enter** to continue |
| `/find Dune` | Finds matches in your journal |
| `/books` · `/films` · `/tv` · `/home` | Opens that section |
| `/profile` · `/help` | Opens goals or the key guide |
| `/theme 6` · `/font 1` | Picks Terminal Green or VCR OSD Mono |
| `/import` · `/export` · `/report` | Opens the corresponding screen for review |

## Choose your theme and font

From Home or a list, press **T** for the theme or **K** for the font. Then press a number from **1** to **6**. You can mix any theme with any font.

For example, press **T → 3**, then **K → 5** for Catppuccin Mocha with Victor Mono Italic. The font applies to the whole app, including menus, shortcuts and notes. Your choices are saved on this device.

New journals start with **Monochrome** and **JetBrains Mono**. To restore both defaults, press **T → 5**, then **K → 3**.

Upgrading from 0.1.0 with Day and VCR OSD Mono? That pair switches to the new defaults once. Press **T → 1**, then **K → 1** to keep the previous look. Other combinations stay as you set them.

| Number | **T** · Theme | **K** · Font |
| --- | --- | --- |
| 1 | Day | VCR OSD Mono |
| 2 | Night | IBM Plex Mono |
| 3 | Catppuccin Mocha | JetBrains Mono |
| 4 | Darcula | Fira Code |
| 5 | Monochrome | Victor Mono Italic |
| 6 | Terminal Green | VT323 |

[![The same whale in all six themes](docs/inks.png)](docs/landscapes.png)

[See all 20 landscapes](docs/landscapes.png)

Logbook picks a different scene for Home, Books, Films, TV and Search each time you open the app or return from the background. Each scene stays in place as you switch tabs or revisit a section. Changing the theme recolors the same drawing. Monochrome and Terminal Green also recolor covers.

Three brief animations mark changes in your journal. A boat sets sail when you add a title, stars appear when you finish one and an anchor drops when you set one aside.

## Bring your library

Press **H → B** to open **Import / Export**. Choose **I** to import or **E** to export. Use `/import` for a Goodreads export or a UTF-8 CSV up to 5 MB. Include `Title` and `Author` headers and separate columns with commas or semicolons. Logbook skips existing matches.

```csv
Title,Author,Binding,Exclusive Shelf
Piranesi,Susanna Clarke,Hardcover,currently-reading
Dune,Frank Herbert,Audiobook,to-read
```

Use `/export` and choose a writable Android folder. The CSV includes all lists, notes and TV bookmarks. **Keep the file private.** Your profile, preferences and goals stay on this device. Export before clearing Expo Go data, uninstalling or moving to a standalone build.

## Install on Android

1. Download [Logbook.apk](https://github.com/gmirabella/logbook/releases/latest/download/Logbook.apk) on your phone. The [release page](https://github.com/gmirabella/logbook/releases/latest) includes the SHA-256 checksum.
2. Open the APK. If prompted, allow installs from the app that opened the file. You can turn that permission off again after installing.
3. Enter your name. Press **1** to try sample titles or **2** to start with an empty journal. Logbook remembers your last list.

**Moving from Expo Go?** Export with **H → B → E** before switching. In the installed app, choose an empty journal and press **H → B → I** to import the CSV. Set up your goals and preferences again.

For updates, install the new APK over the previous version. Keep a CSV backup before changing devices or uninstalling.

### Run the source in Expo Go

For development, try the TypeScript app in Expo Go. The APK includes a native Android keyboard module that Expo Go cannot load.

1. Install Node.js and npm on your computer and **Expo Go for SDK 58** on your Android phone.
2. [Download the source](https://github.com/gmirabella/logbook/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `package.json`.
3. Connect both devices to the same Wi-Fi network. Run the following command and scan the terminal QR code with Expo Go.

```sh
npm ci && npx expo start --go
```

## Privacy and feedback

Your journal is stored locally. Manual entries and saved lists work offline. Online searches send your query to [Open Library](https://openlibrary.org/), [Wikidata](https://www.wikidata.org/) or [TVmaze](https://www.tvmaze.com/api) (CC BY-SA). Opening a title may request artwork using its title, ISBN or catalog ID from Open Library or [Wikimedia Commons](https://commons.wikimedia.org/).

When reporting is enabled, press **G** on Home for **Give feedback**, or type `/report`. Enter a title and description. Review them, then press **Y** to publish or **E** to edit. Only those two fields go to the public [Logbook issues](https://github.com/gmirabella/logbook/issues). Keep personal details and notes out of the report. You can stay in the app without a GitHub account.

**Report received** means publication is pending. **Issue #… published** confirms GitHub has created the issue. In-app reporting is disabled in the public 0.1.3 APK. [Report an issue on GitHub](https://github.com/gmirabella/logbook/issues/new).

VCR OSD Mono by Riciery Leal. See [font licenses](licenses/) for the other typefaces.
