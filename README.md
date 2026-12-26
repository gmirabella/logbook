<h1><img src="assets/icon.png" width="40" height="40" alt="" align="absmiddle" /> Logbook</h1>

A reading and viewing journal for Android phones with physical keyboards. Designed around the compact screen of the **Unihertz Titan 2 Elite**, Logbook puts a short list of titles, your place in it and the keys you need on one screen. Other target devices include the **Unihertz Titan** and **Clicks Communicator**.

<p align="center">
  <img src="docs/titan-orange.png" width="430" alt="Logbook on an orange Titan 2 Elite Pro, showing the screen above the physical keyboard" />
</p>

<p>
  <img src="docs/books.png" width="32%" alt="Books in the Fast lane shortlist" />
  <img src="docs/series.png" width="32%" alt="TV series with a season and episode bookmark" />
  <img src="docs/profile.png" width="32%" alt="Monthly goals for books, films and TV seasons" />
</p>

*Design mockups. The three screens come from an earlier preview. The current Android app may look different.*

## Try the Android preview

There’s no APK yet. Future downloads will appear on [GitHub Releases](https://github.com/gmirabella/logbook/releases). The current preview is a native React Native app written in TypeScript.

1. Install Node.js and npm on your computer and **Expo Go for SDK 58** on your Android phone.
2. [Download the source](https://github.com/gmirabella/logbook/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `package.json`.
3. Connect both devices to the same Wi-Fi network. Run the following command and scan the terminal QR code with Expo Go.

```sh
npm ci && npx expo start --go
```

Enter your name, then choose **Sample** to explore a populated library or **Empty** to start with your own titles.

## Log your first audiobook

1. Press **Z** for Books, then **N** for a new title.
2. Type the title. Tap **SEARCH** or press **Tab** to look it up online, then choose a result. For manual entry, press **Enter** in the title field.
3. Press **A** for Audio or **B** for Book. Start it with **I** or pick **L** for Fast lane or **G** for General and press **Enter** to save. **Fast lane** is your shortlist and **General** holds the rest.
4. When you finish, press **F**. You can leave a note then, or when you drop a title.

Books and audiobooks share one list and count equally toward your goals. Finished entries show **READ** or **LISTENED**. Films and TV series have separate lists. For TV, bookmark an episode as `2.6` for season 2, episode 6. Each completed season counts toward your TV goal.

## Keyboard guide

Shortcuts work outside text fields. The bottom row shows the actions available on the current screen.

| Press | Action |
| --- | --- |
| **W** / **S** | Move up or down, continuing onto the next page |
| **A** / **D** | Change tabs |
| **Enter** / **Android Back** | Open or confirm / go back |
| **H** / **P** | Home / profile and goals |
| **Z** / **C** / **V** | Books and audio / films / TV series |
| **X** on Home | Return to your last film or TV list |
| **N** / **I** / **F** | Add a title / start it / finish it |
| **X** in title details | Drop the title |
| **U** on a closed entry | Reopen it |
| **E** / **B** in TV details | Next episode / set a bookmark |
| **B** on Home | Import / Export |
| **R** | Search your saved library |
| **?** / **/** | Show shortcuts / open commands |

Try typing `/add audio Dune`, `/find Dune` or `/art` from a list and pressing **Enter**.

Press **P**, then **A** or **D** to edit monthly and yearly targets for books, films and TV seasons. Set a target to **0** to turn it off.

Hardware testing is ongoing. Some Android keyboards may still show word suggestions during navigation in Expo Go. Android may handle **Tab**, arrow keys and keyboard swipes differently across devices. Use **W** and **S** if the keyboard surface doesn’t scroll. You can also tap the controls or swipe through the lists.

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

Books opens on the whale, Films on a cinema and TV on a snowy diner. Search shows the empty swing.

Type `/art` from Books, Films or TV to choose a landscape for that list. The gallery opens on the whale. Press **D** once for the empty swing.

| In the gallery | Action |
| --- | --- |
| **A** / **D** | Browse 20 new scenes and 20 originals |
| **T** | Change the theme throughout the app while keeping the same picture in view |
| **Enter** | Use this picture for the current list |
| **Back** | Leave the list picture unchanged |

Home shows a random scene. Monochrome and Terminal Green also recolor covers.

Three brief animations mark changes in your journal. A boat sets sail when you add a title, stars appear when you finish one and an anchor drops when you set one aside.

## Bring your library

Press **H** then **B** to open **Import / Export**. Use `/import` for a Goodreads export or a UTF-8 CSV up to 5 MB. Include `Title` and `Author` headers and separate columns with commas or semicolons. Logbook skips existing matches.

```csv
Title,Author,Binding,Exclusive Shelf
Piranesi,Susanna Clarke,Hardcover,currently-reading
Dune,Frank Herbert,Audiobook,to-read
```

Use `/export` and choose a writable Android folder. The CSV includes all lists, notes and TV bookmarks. **Keep the file private.** Your profile, preferences and goals stay on this device. Export before clearing Expo Go data, uninstalling or moving to a standalone build.

## Privacy and feedback

Your journal is stored locally. Manual entries and saved lists work offline. Online searches send your query to [Open Library](https://openlibrary.org/), [Wikidata](https://www.wikidata.org/) or [TVmaze](https://www.tvmaze.com/api) (CC BY-SA). Opening a title may request artwork using its title, ISBN or catalog ID from Open Library or [Wikimedia Commons](https://commons.wikimedia.org/).

During the preview, `/report` works only when the author has configured a feedback relay. Review the draft and press **Y** to publish. Submitting a report sends the title and description you enter to a **public GitHub issue**. Leave out personal information and private notes. You can also [open an issue directly](https://github.com/gmirabella/logbook/issues/new).

VCR OSD Mono by Riciery Leal. See [font licenses](licenses/) for the other typefaces.
