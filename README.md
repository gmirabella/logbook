<h1><img src="assets/icon.png" width="40" height="40" alt="" align="absmiddle" /> Logbook</h1>

A reading and viewing journal for Android phones with physical keyboards. Designed around the compact screen of the **Unihertz Titan 2 Elite**, Logbook puts a short list of titles, your place in it and the keys you need on one screen. Other target devices include the **Unihertz Titan** and **Clicks Communicator**.

[Add a title](#add-a-book-film-or-tv-series) · [Keyboard guide](#keyboard-guide) · [Install the preview](#try-the-android-preview) · [Import and export](#bring-your-library)

<p align="center">
  <img src="docs/titan-orange.png" width="430" alt="Logbook on an orange Titan 2 Elite Pro, showing the screen above the physical keyboard" />
</p>

<p>
  <img src="docs/books.png" width="32%" alt="Books in the Fast lane shortlist" />
  <img src="docs/series.png" width="32%" alt="TV series with a season and episode bookmark" />
  <img src="docs/profile.png" width="32%" alt="Monthly goals for books, films and TV seasons" />
</p>

*Design mockups. The three screens come from an earlier preview. The current Android app may look different.*

## Add a book, film or TV series

Press one key at a time. **Z → N** means press **Z**, then **N**. Lowercase works.

| To add | Start with | Online search |
| --- | --- | --- |
| Book or audiobook | **Z → N** | Open Library |
| Film | **C → N** | Wikidata |
| TV series | **V → N** | TVmaze |

1. **Type the title.** Press **Tab** or tap **SEARCH** to look it up online. To use your own spelling or work offline, press **Enter** or tap **MANUAL** and skip to step 3.
2. **Choose a match.** Use **W** and **S** to highlight a result, then **Enter** to choose it. Nothing is saved yet. Press **R** to change your search or **M** to use the title you typed.
3. **Choose the format for books.** Press **B** for a printed book or ebook, **A** for an audiobook. Both share the Books list and count toward the same goal. Films and TV skip this step.
4. **Decide when to start.** Press **I** to save and start now. To save for later, press **L → Enter** for your Fast lane shortlist or **G → Enter** for General.

**Example** · To start listening to *Dune* now, press **Z → N**, type `Dune`, press **Tab**, highlight Frank Herbert’s book and press **Enter → A → I**.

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
| Details of a queued title | **M** | Move between Fast lane and General, then **Enter** to save |
| Details of an unfinished title | **X** | Drop it |
| Finished or dropped details | **Enter** on the note | Write or read a note. Press **Enter** again to save or edit |
| Finished or dropped details | **U** | Reopen the title in its previous tab |

**X** only drops a title when its details are open. Finished books show **READ** or **LISTENED**.

### TV episodes and seasons

Open a series with **Enter**. While watching, press **E** for the next episode or **B** to set your place. Replace the bookmark with `2.6` for season 2, episode 6 and press **Enter**. Press **F** to finish that season. In the finished season’s details, **E** starts the next season at episode 1.

### Goals

Press **P**. Use **A** or **D** to switch between Month and Year, then **W** or **S** to select Books, Films or TV seasons. Press **Enter**, replace the target and press **Enter** to save. Set it to **0** to turn it off.

### Commands

Press **/** once. The slash is already in the field. Type the rest of the command and press **Enter**.

| Example | What happens |
| --- | --- |
| `/add audio Dune` | Opens the save options with Audio selected. Press **I** to start |
| `/add film Arrival` | Opens the save options with the title you typed |
| `/find Dune` | Finds matches in your journal |
| `/books` · `/films` · `/tv` · `/home` | Opens that section |
| `/profile` · `/help` | Opens goals or the key guide |
| `/theme 6` · `/font 1` | Picks Terminal Green or VCR OSD Mono |
| `/import` · `/export` · `/report` | Opens the corresponding screen for review |

## Make it yours

New journals open with VCR OSD Mono on the yellow-green Day background. For black text on pure white, press **T** then **5**. Your choices are saved on this device. Press **T** or **K**, then the number of your choice. The font applies throughout the app, including menus and notes.

| Number | **T** · Theme | **K** · Font |
| --- | --- | --- |
| 1 | Day | VCR OSD Mono |
| 2 | Night | IBM Plex Mono |
| 3 | Catppuccin Mocha | JetBrains Mono |
| 4 | Darcula | Fira Code |
| 5 | Monochrome | Victor Mono Italic |
| 6 | Terminal Green | VT323 |

[![The same whale in all six themes](docs/inks.png)](docs/landscapes.png)

[See all 20 new landscapes](docs/landscapes.png)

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

## Try the Android preview

There’s no APK yet. Future downloads will appear on [GitHub Releases](https://github.com/gmirabella/logbook/releases). The current preview is a native React Native app written in TypeScript.

1. Install Node.js and npm on your computer and **Expo Go for SDK 58** on your Android phone.
2. [Download the source](https://github.com/gmirabella/logbook/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `package.json`.
3. Connect both devices to the same Wi-Fi network. Run the following command and scan the terminal QR code with Expo Go.

```sh
npm ci && npx expo start --go
```

Enter your name, then press **1** for sample titles or **2** for an empty journal. Logbook remembers your last list.

## Privacy and feedback

Your journal is stored locally. Manual entries and saved lists work offline. Online searches send your query to [Open Library](https://openlibrary.org/), [Wikidata](https://www.wikidata.org/) or [TVmaze](https://www.tvmaze.com/api) (CC BY-SA). Opening a title may request artwork using its title, ISBN or catalog ID from Open Library or [Wikimedia Commons](https://commons.wikimedia.org/).

During the preview, `/report` works only when the author has configured a feedback relay. Review the draft and press **Y** to publish. Submitting a report sends the title and description you enter to a **public GitHub issue**. Leave out personal information and private notes. You can also [open an issue directly](https://github.com/gmirabella/logbook/issues/new).

VCR OSD Mono by Riciery Leal. See [font licenses](licenses/) for the other typefaces.
