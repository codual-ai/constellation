# Changelog

All notable changes are listed here, newest first. The `@codual/runner` sections below are its releases from before
it moved to [codual-ai/runner](https://github.com/codual-ai/runner), kept as history. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## 0.10.0 - 2026-12-30

### Changed

- Git ignores the map folder: exploring writes a `.gitignore` there, unless one is already there, since the map
  changes on every run and its screenshots can show private data. Empty `.constellation/.gitignore` to commit the map.
  An existing `--out` folder of another name is left alone, since it may hold your own files.

## 0.9.0 - 2026-12-26

### Added

- `exploreApp` takes a `model`, the agent's own id for the model it runs, passed with the agent's model flag; the
  agent's default when not given.
- `@codual/constellation/map` exports `shownScreenCount`, the screens a map shows counted as the map page does, so a
  program can count them without the page's own code.
- `exploreApp`'s result lists what is left for the user as `needsYou`: signing in, when exploring stopped at or skipped
  a sign-in screen or the agent finished saying the rest needs signing in (`done`'s new `needsSignIn`), and a code
  check that failed, so a host can show it instead of a normal finish.
- `exploreApp` fails with an `ExploreError` whose `kind` says why (`agent-missing`, `build-failed`, `device-busy`,
  `device-timed-out`, `device-failed-to-start`, `app-not-opened`, `app-closed`, `device-not-responding`, `stopped` or
  `other`), so a host no longer reads the message's words.
- Exploring stops once the app closes or the device stops answering, even while the agent is at work, and
  `exploreApp` then fails with `app-closed` or `device-not-responding`, instead of finishing as if all were well. It
  still ties the map to the code and saves it first, since that reads the code, not the device. A sign-in form is
  always a screen of its own, so skipping it never leaves another screen to the user.

### Changed

- Exploring knows a screen by the code that shows it and its fixed title, or the code alone when it has none. A title
  counts only when the navigation bar shows it, not when it is only the bar's id, as under a page whose bar shows a
  logo or nothing, where the id is the page's or the way back's title. The same screen with other rows, results or
  articles, reached another way (with or without a back or home button), or with a search or find bar under way, is no
  longer saved again; the find bar is a state of the screen. A panel the same code opens over a screen, such as a
  filter, is a state of that screen too. The map is version 6; exploring starts afresh from an older map, which still
  reads, and moves the names and modules people chose for its screens (`names.json`, `modules.json`) to the screens'
  new ids, dropping only those it can't match.
- A screen whose title a screen other code shows also has is named by its own code when that says more about the same
  thing, such as "Search settings" or "Preferred languages". A name that is code, such as
  `Reader.SinglePageWebView`, or counts something, such as "4 tabs", reads as its code's name in words, and so does
  a page under a navigation bar that shows no title, such as "Article", instead of "Home" or the first article seen.
  Names that differ only in capitals ("Year in Review", "Year in review") count as shared.
- A title that is a value that changes (a date, a time, a count, a number), or that a text field on the screen holds
  (something the user made and can rename, such as a list), is not the screen's title: the screen is one screen per
  code and is named by its code, such as "List detail", not by the date or the list's name.
- A screen whose title a mode hides, such as a search under way, stays that screen when reached from it: the same code
  under a navigation bar that shows no title, without a way back the titled screen lacked, is a state of that screen
  (marked "title hidden"), keeping its name, however it is reached again.
- The agent is pointed to a screen's untried controls before the links in its text, and is offered only what is on
  screen now.
- `onProgress`, the run's summary and `exploreApp`'s result count screens as the map page does, the screens one code
  view draws once; the result has the count as `screens`. The summary lists links and what is left the same way.
- Uses `@codual/runner` 0.10.2: a computer going to sleep no longer ends exploring, and a project with a desktop app
  and a phone app builds the phone app.
- `agentError` in the result is `{ kind, message }`, its kind `agent-didnt-start`, `agent-signed-out` or
  `agent-failed`; it was the message alone.

## 0.8.0 - 2026-12-25

### Added

- `@codual/constellation/react`: gallery search also matches screens the code has but the map hasn't found yet, listed
  under the results by name and file, with an Open code button when the app passes `onOpenCode`.

## 0.7.1 - 2026-12-24

### Fixed

- A run stopped by its signal stops the agent at once, instead of giving it up to a minute to end its turn.

## 0.7.0 - 2026-12-24

### Added

- `@codual/constellation/explore`: `exploreApp` takes a `buildFolder`, to build the app in another tool's Runner cache
  and reuse its build; the token commands allowed stay in Constellation's own folder.

### Added

- Searching the gallery also lists the screens the code has that the map hasn't found yet, under the results, by
  name, view or file; `onOpenCode` on `Gallery` adds a button that opens each one's code.

### Changed

- A tap at a point is saved by the control's name or id only when no other control on screen has it.

## 0.6.0 - 2026-12-23

### Added

- `@codual/constellation/map`: `showingController` reads the view controller an app shows from what UIKit's
  `_printHierarchy` prints, named the way the map names screens' controllers, as the `ControllerName` type.

### Removed

- `askForViewControllers` is no longer shared. While it stays attached, the debugger it uses holds a crashing app
  frozen instead of letting it crash. Exploring still uses it, for its short runs.

## 0.5.0 - 2026-12-22

### Added

- `@codual/constellation/explore`: `exploreApp` runs exploring from your own Node program, saving the map after every
  step; stopping keeps the map, and the next run carries on from it.
- `askForViewControllers` asks an app running on a simulator which view controller is showing, named as the map
  names it.

### Fixed

- Exploring no longer stops at the start when the simulator is still busy opening; it uses Runner 0.10.1, which
  tries again.

## 0.4.0 - 2026-12-19

### Added

- Screens and modules can be renamed: right-click a screen in the gallery or use the pencil in its panel, and rename a
  module from its menu. Names are kept beside the map, in `.constellation/names.json` and `modules.json`. Apps that
  can save them pass `renameScreen` and `renameModule` in `MapSetup`.

### Changed

- `mapModel` takes the chosen modules and the screens' names together, as `{ modules, names }`, and `parseModules`
  also returns the modules' new names.
- Leaving the field for a new module's name saves it; Escape still cancels.

### Fixed

- Escape while typing in a field no longer closes the screen's panel.

## 0.3.0 - 2026-12-18

### Added

- `@codual/constellation/react`: apps can add their own buttons to each screen's gallery tile and panel, such as
  "Open in code", through `screenActions` in `MapSetup`.
- Modules: each screen is in a module, worked out from the map or chosen by a person, kept in
  `.constellation/modules.json` beside the map. Apps that can save a choice pass `setModule` in `MapSetup`.
- The gallery can be searched by a screen's name or module and filtered to one module; the path list can be searched.
- `ScreenPanel` has a shorter `details="essentials"` view: the screen's module, states, code and APIs.

### Changed

- The gallery says when the map was updated ("updated 5 days ago") and shows only each screen's name.
- A screen whose picture is missing shows as a blank phone.

## 0.2.0 - 2026-12-17

### Added

- `@codual/constellation/react`: the map page's views for other React apps to show a project's map: the gallery of
  screens, the paths, the map and a screen's panel, with their stylesheet. Wrap them in a `MapSetupProvider`, which
  says where pictures load from and starts the layout engine.
- `@codual/constellation/map`: reads and checks a map file, for programs that use one.
- CONTRIBUTING shows how to change and test the code check with only Node and pnpm.

### Changed

- The map opens on the screen or path picked, and when every path starts at the same screen, the list says so once
  and names each path by where it ends.

### Fixed

- String literals with extended delimiters no longer hide declarations or create false ones during the code check.
- `import WidgetKit` inside a comment or string no longer hides a file's screen.

## 0.1.0 - 2026-12-10

First release, for iOS apps, as one npm package: `npx @codual/constellation explore path/to/MyApp`.

### Added

- `@codual/constellation`: the `constellation` command, with `--help` and `--version`, installed from npm as one
  package with the map page inside.
- `constellation explore`: a coding agent explores the app on its own simulator and writes the map of its screens
  and the links between them, with `--agent` (`claude` or `codex`), `--focus` and a time limit. A second run adds to
  the map already there. The agent names each screen by what it's for ("Choose languages"); the name the screen
  shows is kept for matching it to the code.
- `constellation run`: builds and opens the app on its simulator without an agent, and prints the screen it shows;
  `--screenshot <file>` also saves a PNG of it.
- `constellation explore` tells the agent which of the code's screens the map is missing, from the last check, so
  each run goes after them.
- `constellation map`: shows the map in your browser from a local server, as a gallery of every screen with the
  main paths through the app, or as a tree to pan and zoom; it updates when the map file changes.
- `constellation explore` records the app's launch screen, when it shows one, as a screen that leads to the first
  screen by itself (a link of the new kind `auto`).
- `constellation check`, also run at the end of `constellation explore`: ties the map to the app's SwiftUI code,
  giving each screen its view and each link the line that opens it, and says which of the code's screens the map is
  missing ("Missing 2 screens: History, Donate form."), counting SwiftUI screens and leaving out home-screen
  widgets. Map version 4; older maps still read.
- `constellation explore` asks the running app, through Apple's debugger, which view controller shows each new
  screen, and records it in the map. Map version 5; older maps still read.
- `constellation check` ties a UIKit screen to the Swift class of its view controller, when that class is declared
  once (also under the name `@objc(Name)` gives it), and a SwiftUI view shown in UIKit to that view, also through
  the app's own hosting controller classes. A UIKit-only app no longer stops the check.
- `constellation explore` reads `constellation.json` beside the project: launch arguments and environment variables
  for the app's test mode, and an optional token from the environment, passed to the app as
  `CONSTELLATION_AUTH_TOKEN`. `constellation run` stops when that file isn't valid, since it names the secrets to keep
  out of the build.
- `constellation.json` may give a `tokenCommand` instead of `token`, for tokens that expire quickly: a shell command
  of your own, run in the project folder each time the app is launched, whose one printed line is passed to the app
  as `CONSTELLATION_AUTH_TOKEN`. It has 30 seconds, and what it prints is never shown or saved.
- `constellation explore` asks before it first runs a project's `tokenCommand`: it shows the command and waits for
  y or n. A yes is remembered for that project folder and that exact command, in
  `~/Library/Caches/codual-constellation/approved-token-commands.json`, never in the project. Without a terminal
  it stops instead, unless the command was approved before or `--allow-token-command` allows it for that run.
- `constellation map --out <folder>` shows a map kept outside the project, as `explore` and `check` write it.
- `constellation explore` never types a password. At a screen with a password field it waits while you sign in on
  the simulator yourself, then carries on (Enter) or skips that screen (S); nothing is captured meanwhile.
  Ctrl+C stops and keeps the map so far. Without a terminal it skips that screen, keeps exploring the rest of the
  app, and says at the end that a sign-in screen was skipped. The agent can also `ask` you one short question.

### Changed

- `@codual/runner` moved to its own repo, codual-ai/runner; Constellation now uses it from npm, at 0.7.0.
- The UIKit current-screen reader (which screen and class a running app shows) lives in `@codual/constellation-code`
  now, beside the SwiftUI linking, ready for UIKit code links.

## @codual/runner 0.3.1 - 2026-12-05

### Added

- `simulator.launch(bundleId, onLine, { arguments, environment })` launches the app with arguments and environment
  variables, as `openApp` does; variable names are checked, and are only set for the app.
- `adviseOnXcode(tool, stderr)`: what to install or select when a tool failed because Xcode isn't there, the same
  advice the runner gives for its own tools.

### Changed

- Messages say "your mobile app", and a folder with no app says so plainly.

## @codual/runner 0.3.0 - 2026-12-02

### Added

- `openApp`'s `launch` may be a function, called as the app is launched.
- A tool that fails because Xcode is missing, or only its command-line tools are in use, says what to install or
  select.

### Changed

- `openApp` finds the app in the folder before claiming or creating the simulator.
- A tool that leaves a process holding its output open no longer keeps the runner waiting.
- The UI-test helper's bundle id is now `ai.codual.runner.helper`, as it serves every tool.

## @codual/runner 0.2.0 - 2026-12-02

### Added

- `openApp(folder, { launch: { arguments, environment } })` launches the app with arguments and environment
  variables.
- Sign-in checks shared by Codual's tools: `isPasswordField` and `hasPasswordField` find a password field by its
  element type, and `checkTyping(text, screen, { into })` says why text may not be typed (`"password-field"` or
  `"field-hop"`).

### Changed

- Installs keep the app already there, and what it stored.

### Security

- Xcode no longer saves the terminal's environment when the UI-test helper is built or run, nor the variables named
  in `createRunner({ secretVariables })` when an app is built. Other variables are still saved when an app is built.
  Older versions may have saved any of them: deleting the runner's whole cache folder while nothing is running clears
  them, and the next builds start fresh.

## @codual/runner 0.1.0 - 2026-11-30

### Added

- First release, published for Codual's other tools too: `createRunner({ name })` builds an iOS app and runs it on
  that tool's own simulator, with a lock so one run holds it at a time. It launches the app with its printed output
  passed on line by line, reads the screen, taps, swipes, types and takes settled screenshots through a UI-test
  helper that ships inside the package, and stops every tool it starts when its process ends, even when killed.
