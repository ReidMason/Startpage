# Startpage

A self-hosted browser new-tab page where each household member has their own personalised page behind a shared login.

## Language

**User**:
A person who signs in through Authentik and owns exactly one Startpage.
_Avoid_: Account, member, profile

**Startpage**:
A User's personal page: their Apps, search (Search engine and Search placeholder), greeting, weather, Theme, Card and Background image. Fully independent from every other User's.
_Avoid_: Dashboard, homepage, config

**App**:
A named link on a Startpage, with a URL and an Iconify icon. Removing one soft-deletes it so it can later be recovered.
_Avoid_: Bookmark, shortcut, link, disabled

**Capitalise app names**:
A Setting that shows each App's name with the first letter of every word capitalised. Display-only: the stored name is unchanged. Off by default.
_Avoid_: Title case, uppercase

**Group**:
A named, ordered, collapsible set of Apps on a Startpage, shown as big tiles or compact rows. The first Group is unlabelled.
_Avoid_: Section, folder, category

**Theme**:
A named colour scheme a User picks for their Startpage from a shared set of presets. Each is either light or dark. With no Theme chosen the Startpage is on System, which follows the browser's light or dark preference.
_Avoid_: Skin, palette

**Card**:
The panel on a Startpage holding the search, greeting, Weather and Apps. Its opacity and blur are Settings, so a Background image can show through it.
_Avoid_: Container, panel, glassy

**Weather**:
The current conditions where the browser is, shown on a Startpage beside the greeting when the User turns it on. Detailed Weather adds rain chance and feels-like temperature.
_Avoid_: Forecast, widget

**Background image**:
A picture a User uploads to show behind their own Startpage. A User keeps up to five, one of them current, so they can switch back. Showing it can be turned off without deleting it.
_Avoid_: Wallpaper, background (a Theme colour)

**Session**:
A signed-in browser's long-lived, revocable authorisation to act as a User.
_Avoid_: Login, token

**Setting**:
A per-User preference on a Startpage, changed from the Settings drawer in edit mode.
_Avoid_: Option, preference, config

**Settings section**:
A named set of related Settings, opened on its own from the icon rail in the Settings drawer.
_Avoid_: Tab, page, panel, bare "section" for a Group

**Search engine**:
The web search a Startpage's search bar sends queries to, chosen by the User from presets or entered as a custom address.
_Avoid_: Provider, search URL

**Search placeholder**:
The hint text shown in the empty search bar, set per User. Falls back to "Search..." when left empty.
_Avoid_: Hint, label

**Filter mode**:
What the search bar does when its query starts with `/`: the Startpage narrows to Apps matching the rest of the query instead of going to the Search engine.
_Avoid_: Command mode, quick find

**Drag preview**:
The copy of an App tile or Group that follows the cursor while the User drags it in edit mode. Looks identical to the original, which is hidden in the grid until the Drop.
_Avoid_: Ghost, overlay, clone

**Drop**:
Releasing a drag preview. It settles from the cursor into its new position, with no detour via the old position.
_Avoid_: Release, snap

**Direct navigation**:
What the search bar does on Enter when its query is a URL: the browser goes straight to it instead of the Search engine.
_Avoid_: Redirect, URL mode
