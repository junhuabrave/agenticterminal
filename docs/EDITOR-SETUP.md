# Editor setup: reviewing AI-written code in Neovim

This directory contains everything needed to reproduce the editor setup used on
this project, plus the reasoning behind each piece.

**The problem it solves:** Claude Code writes files directly to disk. Without
help, your editor either shows stale content or silently swaps it underneath
you — and either way you cannot tell which lines are new. This setup makes every
AI-written line visible where you are already looking.

- **Browsable version:** https://claude.ai/code/artifact/87fa95bc-825b-4e55-8a6d-a0b99d5986fa
- **Config files:** [`nvim-config/`](nvim-config/) — copy these verbatim
- **Version lock:** [`nvim-config/lazy-lock.json`](nvim-config/lazy-lock.json) — exact plugin commits

---

## Contents

1. [How it works](#1-how-it-works)
2. [Install from scratch](#2-install-from-scratch)
3. [Verify it worked](#3-verify-it-worked)
4. [Where everything lives](#4-where-everything-lives)
5. [What each plugin does](#5-what-each-plugin-does)
6. [Keyboard reference](#6-keyboard-reference)
7. [Working with more than one file](#7-working-with-more-than-one-file)
8. [The working loop](#8-the-working-loop)
9. [Reading history](#9-reading-history)
10. [Running code](#10-running-code)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. How it works

Two halves.

**Git provides the baseline.** Commit a known-good state; anything differing
from it is by definition new work. Without a repository there is no baseline,
and "track changes" can only ever mean *a file was touched* — never *here is
what changed in it*. Every tool below reads from git, so `git init` is not
optional.

**Plugins render the difference** where you are already looking: marks beside
the line numbers, colours in the file tree, a side-by-side review screen.

### Vim in ninety seconds

Vim has **modes**. In *normal mode* — where you start — letter keys are
commands, not text. `i` enters *insert mode*, where typing inserts characters.
`jk` (this config's custom escape) returns to normal mode. Almost every
shortcut below works in normal mode only; if a key does nothing or types a
letter, press `jk` first.

The **leader key** is a user-chosen prefix so plugins can offer shortcuts
without colliding with vim's built-ins. Here it is the **spacebar**. So
`<leader>gd` means: press `Space`, release, press `g`, release, press `d`. A
sequence, not a chord.

### You do not need to memorise anything

`which-key` is installed. Press `Space` and pause — a menu lists every key
available next, with descriptions. Inside the file tree, diffview, or fugitive,
press `g?` for the same thing scoped to that window. Learn those two habits and
the rest is lookup.

---

## 2. Install from scratch

### Prerequisites

```sh
brew install neovim git ripgrep node
npm install -g pyright
```

`ripgrep` powers Telescope's content search. Without it, `<leader>fg` silently
finds nothing — no error, just empty results.

`pyright` is the Python language server behind autocomplete, go-to-definition
and inline type errors. It must be on `PATH` as `pyright-langserver`.

Requires Neovim **0.11+** for the built-in LSP client (developed against
0.12.3). Check with `nvim --version`.

### Install the config

```sh
# Back up anything already there
mv ~/.config/nvim ~/.config/nvim.backup 2>/dev/null

mkdir -p ~/.config/nvim
cp -r docs/nvim-config/* ~/.config/nvim/
```

That gives you:

```
~/.config/nvim/
├── init.lua
├── lazy-lock.json
└── lua/user/{options,keymaps,plugins,lsp}.lua
```

### First launch

```sh
nvim
```

lazy.nvim clones itself, downloads 13 plugins, then treesitter compiles 12
parsers. Takes a few minutes and prints a lot of output. **Quit and reopen once
it settles** — some plugins only initialise fully on a clean start.

### Make your project a git repo

Nothing here works without it.

```sh
cd your-project
git init
git add -A
git commit -m "Baseline before AI-assisted changes"
```

If the project already has history, skip this.

> **Keep `lazy-lock.json`.** It pins every plugin to an exact commit. Copy it
> and you get an identical setup; omit it and you get whatever is current, which
> is how "works on my machine" starts. To deliberately update later:
> `:Lazy update`, then copy the regenerated lockfile back here.

---

## 3. Verify it worked

Do not trust a clean startup — check the three things that fail *quietly*.

```vim
" 1. Treesitter highlighting — the most common silent failure
:lua print(vim.treesitter.highlighter.active[vim.api.nvim_get_current_buf()] ~= nil)
"    must print: true

" 2. gitsigns can see the repo
:lua print(vim.b.gitsigns_head)
"    must print your branch name, not nil

" 3. Everything else, including whether ripgrep was found
:checkhealth
```

Then a real end-to-end test:

```sh
echo "# test" >> README.md
```

Open `README.md` in nvim. A mark should appear in the gutter beside the new
line within about a second, without you pressing anything. Then `git checkout
-- README.md` to undo.

---

## 4. Where everything lives

Four hand-written files. Plugin source is downloaded, never edited.

```
~/.config/nvim/                   ← YOUR CONFIG. Back this up.
├── init.lua                       entry point; leader key, core keymaps
├── lazy-lock.json                 exact plugin commits
└── lua/user/
    ├── options.lua                editor settings, auto-reload wiring
    ├── keymaps.lua                global shortcuts
    ├── plugins.lua                plugin list + each plugin's config
    └── lsp.lua                    language servers, diagnostics, LSP keys

~/.local/share/nvim/lazy/         ← DOWNLOADED. Never edit, safe to delete.
└── <one directory per plugin>
```

`init.lua` loads the other three. `require("user.options")` maps to
`lua/user/options.lua` — the `lua/` prefix and `.lua` suffix are implicit, and
dots are directory separators. That is the whole convention.

### ⚠ `<leader>g*` keys are defined in two places

This confuses everyone once.

| Keys | Defined in | Scope |
|---|---|---|
| `gd` `gq` `gg` `gh` `ga` | `keymaps.lua` | Global — work anywhere |
| `gs` `gS` `gu` `gr` `gp` `gb` `gt` | `plugins.lua`, in gitsigns' `on_attach` | Buffer-local — only where gitsigns attached |

The per-hunk keys are attached per buffer because they only make sense in a
git-tracked file. **If a `g` key does nothing, you are probably in a buffer
gitsigns never attached to** — a terminal, a help page, the tree.

---

## 5. What each plugin does

| Plugin | Job | Why it is here |
|---|---|---|
| **lazy.nvim** | Plugin manager | Downloads and loads everything else. Bootstraps itself — `plugins.lua` clones it on first run if missing. |
| **gitsigns.nvim** | Gutter change marks | **The core of this setup.** Marks every line differing from git, live. `attach_to_untracked` is on so brand-new files get marks — off by default, and new files are the common case with an AI writing code. |
| **diffview.nvim** | Changeset review | The gutter says a line changed; this says what it was before. Compares against **HEAD**, so it shows staged *and* unstaged work — the only view that answers "what changed" without caveats. |
| **vim-fugitive** | Git commands | Staging and commits without leaving the editor. `:Git` opens an interactive status buffer. gitsigns covers hunks; this covers the rest. |
| **which-key.nvim** | Shortcut menu | Makes ~30 bindings discoverable rather than memorised. For anyone new, this is the difference between usable and not. |
| **telescope.nvim** | Fuzzy finder | Open a file by name, or search all file contents. Faster than walking the tree. |
| **nvim-tree.lua** | File sidebar | Project structure with git status coloured onto filenames. `C` hides everything unchanged. |
| **nvim-treesitter** | Syntax highlighting | Parses code into a real syntax tree rather than matching regexes. **Pinned to `master`** — the `main` branch drops the `setup()` API and ships no parsers. |
| **lualine.nvim** | Status line | Shows branch and `+/~/-` counts from its defaults, once the directory is a git repo. |
| **catppuccin** | Colour scheme | Sets the palette the gutter marks and diff colours draw from. |
| **claude-code.nvim** | Claude panel | Toggles Claude in a split. A terminal wrapper — *not* a diff tool, which is why everything above is needed alongside it. |
| **blink.cmp** | Completion menu | Fires on **any word character**. Neovim's built-in `vim.lsp.completion` only autotriggers on the server's `triggerCharacters` — for pyright that is `.` `[` `"` `'` — so typing letters never asked the server. This does. |
| **plenary.nvim**<br>**nvim-web-devicons** | Dependencies | Shared Lua utilities and file-type icons. Never configured directly. |

Language server support needs **no plugin**: Neovim 0.11+ ships its own LSP
client, configured in `lsp.lua` via `vim.lsp.config` and `vim.lsp.enable`.

---

## 6. Keyboard reference

`Space` is the leader. Press keys in sequence, not as a chord. Normal mode only.

### Review and stage changes

| Keys | Does |
|---|---|
| `Space g d` | **Everything since the last commit**, side by side |
| `Space g q` | Close the review (never `:q` here) |
| `Space g g` | Interactive git status — stage and commit from one buffer |
| `Space g s` | **Stage** the change under the cursor |
| `V` … `Space g s` | Select lines first to stage only those |
| `Space g S` | Stage the whole file |
| `Space g u` | Unstage the last thing staged |
| `Space g r` | **Revert** the change under the cursor |
| `Space g p` | Preview the change inline |
| `]h` / `[h` | Next / previous changed block |
| `Space g b` | Full blame for this line |
| `Space g t` | Toggle the inline blame text |
| `Space g h` | History of the current file |
| `Space g a` | History of the whole repo |

### Gutter marks

| Mark | Meaning |
|---|---|
| `┃` green | Added since the last commit |
| `┃` blue | Changed — existed, was modified |
| `▁` red | Deleted just below this point |
| `┆` grey | Untracked — whole file is new to git |
| `~` | Changed and deleted |

### Which view shows what

They disagree on purpose:

| View | Compares against | Shows |
|---|---|---|
| `Space g d` | **HEAD** | Staged *and* unstaged |
| Gutter marks | Index | Unstaged only |
| `git diff` | Index | Unstaged only |
| `git diff --cached` | HEAD | Staged only |

A staged file has a **clean gutter**. That is not a bug — its changes are
already accepted into the index.

### Find and open

| Keys | Does |
|---|---|
| `Space f f` | Open a file by part of its name |
| `Space f g` | Search file contents across the project |
| `Space f b` | Switch between open files |
| `Space f h` | Search nvim's help |
| `Space f c` | **Search commit messages**, diff previewed beside |
| `Space f C` | Same, but only commits touching the current file |

Inside a picker: `Ctrl-j` / `Ctrl-k` move, `Enter` opens, `Ctrl-v` opens in a
vertical split, `Esc` cancels.

### File tree

| Keys | Does |
|---|---|
| `Space e e` | Toggle the sidebar |
| `Space e f` | Jump focus into it |
| `C` | **Show only changed files** |
| `]c` / `[c` | Next / previous changed file |
| `Enter` | Open file in the current window, or expand folder |
| `Ctrl-v` | Open in a **vertical split** (side by side) |
| `Ctrl-x` | Open in a horizontal split (above/below) |
| `Ctrl-t` | Open in a new tab |
| `a` | Create (end with `/` for a folder) |
| `r` / `d` | Rename / delete |
| `f` / `F` | Filter by name / clear filter |
| `H` | Show or hide dotfiles |
| `R` | Refresh if git status looks stale |
| `g?` | Help |

The tree also tracks you: `update_focused_file` is on, so opening it always
highlights and scrolls to the file you are currently editing.

`window_picker` is **disabled** in this config. By default, with two or more
code windows open, nvim-tree overlays a letter on each and waits for you to pick
one. Terminals, help and quickfix are excluded by default — so the Claude panel
was never a candidate — which makes "open in the last used window" the safe and
less interruptive behaviour.

### Windows

| Keys | Does |
|---|---|
| `Ctrl-h/j/k/l` | Move between splits |
| `Space h/j/k/l` | Same, via leader |
| `Space m` | Maximize this pane (again to restore) |
| `Space w s` / `Space w v` | Split horizontally / vertically |
| `Space w c` | Close this pane |
| `Space c c` | Toggle the Claude panel |

### Inside `:Git` (fugitive)

| Key | Does |
|---|---|
| `s` / `u` | Stage / unstage the item under the cursor |
| `=` | Expand the diff inline |
| `cc` | **Commit** — `:wq` confirms, `:q!` aborts |
| `X` | Discard the change (destructive) |
| `g?` | Help |

### Inside the diff view

| Key | Does |
|---|---|
| `g?` | **Help — every binding.** Start here if stuck |
| `j` / `k` then `Enter` | Navigate the file list, open one |
| `Tab` / `Shift-Tab` | Next / previous changed file |
| `Space b` | Hide the file panel for a wider diff |

### Code intelligence (Python)

Provided by pyright through Neovim's built-in LSP client. Buffer-local, so these
only exist where a language server attached.

| Keys | Does |
|---|---|
| `K` | **Show documentation** for the symbol under the cursor |
| `gd` | Go to definition |
| `gr` | Find references |
| `]d` / `[d` | Next / previous problem |
| `Space d d` | Show the problem under the cursor |
| `Space r n` | Rename the symbol everywhere |
| `Space c a` | Code actions |

> ⚠ `gd` is go-to-definition **inside a Python buffer**. `Space g d` (Diffview)
> is a separate, global binding and is unaffected.

Type errors appear inline at the end of the line with a `●` marker.

### Autocomplete

The menu opens on **any word character** — no need to wait for a dot.

| Keys | Does |
|---|---|
| `Ctrl-n` / `Ctrl-p` | Move down / up the list |
| `Tab` | **Accept** the highlighted item |
| `Ctrl-y` | Accept (works in every preset) |
| `Ctrl-e` | Dismiss the menu |
| `Ctrl-space` | Force the menu open |
| `Ctrl-f` / `Ctrl-b` | Scroll the documentation panel |

Nothing is pre-highlighted (`preselect = false`), so the sequence is: type,
`Ctrl-n` to the item you want, then `Tab`. Documentation auto-shows beside the
menu after 200 ms.

**Three traps worth knowing**, all hit while setting this up:

1. **`Tab` and `Enter` do nothing in blink's `default` preset** — it accepts
   with `Ctrl-y` only. This config uses `super-tab` so `Tab` works, falling back
   to a normal indent when the menu is closed.
2. **Never run two completion engines.** Enabling `vim.lsp.completion` *and*
   blink.cmp makes them compete, and the built-in one wins by inserting its
   first item unprompted. `lsp.lua` deliberately does not enable it.
3. **`completeopt` must include `noselect,noinsert`.** Without them Neovim
   selects *and inserts* the first match the instant the popup opens — so typing
   a quote appends whatever the server listed first (`False`, in practice).

### Vim essentials

| Keys | Does |
|---|---|
| `i` | Start typing |
| `jk` | **Stop typing** (custom escape) |
| `:w` / `:q` / `:qa` | Save / close pane / quit everything |
| `u` / `Ctrl-r` | Undo / redo |
| `dd` / `yy` / `p` | Delete line / copy line / paste |
| `gg` / `G` | Top / bottom of file |
| `311G` | Jump to line 311 |
| `5j` | Down 5 lines (relative numbers make this exact) |
| `/` then `n` / `N` | Search, next, previous |
| `Space n h` | Clear search highlighting |

---

## 7. Working with more than one file

### Buffers, windows, tabs

- **Buffers** — files loaded in memory. You can have dozens.
- **Windows** — viewports onto buffers (what splits create).
- **Tabs** — collections of windows.

Opening a second file does **not** close the first. It stays loaded, just
hidden. That is why a file sometimes seems to vanish, then reappear.

| Keys | Does |
|---|---|
| `Space f b` | **List open buffers and jump between them** |
| `Ctrl-^` | Toggle between the last two buffers |
| `:ls` | Text list of everything open |
| `:bn` / `:bp` | Next / previous buffer |
| `:bd` | Close the current buffer for real |

### One file at a time is a fine way to work

Especially while learning. But buffers accumulate whether you intend it or not
— `Space g d`, opening something from the tree, `Space g p`, jumping from a
search result all load one. So "always one file" is a habit, not something you
can enforce. Learn two keys for when reality intrudes: `Space f b` to see what
is open, `:bd` to close it.

There is deliberately **no tab strip** in this config. lualine runs with its
defaults, which show no buffer list. If you are working one file at a time, a
strip of tabs is clutter showing buffers you did not want anyway. Add
`bufferline.nvim` only if you find yourself genuinely juggling files.

### Splits, and the screen budget

`Ctrl-v` from the tree opens a file beside the current one. Useful when
comparing two files — `main.py` against `chat.service.ts`, say — then
`Space w c` closes the split.

Be aware of the arithmetic. In a tiled layout (terminal on half the display,
Chrome on the other, Claude panel inside the terminal half), nvim gets roughly
80 columns. One vertical split halves that to ~35 each, narrower than many
lines in this codebase, so everything wraps or scrolls sideways.

**`Space m`** is the escape hatch: it maximizes the current pane temporarily so
you can read one file full-width without closing the other. Press again to
restore.

---

## 8. The working loop

```
you ask → file written → buffer reloads ≤1s → gutter mark appears
        → dev server rebuilds → browser reloads itself
```

**The one habit that makes this work:** run `git add -A` (or `Space g S`)
*before* giving Claude a task. Every mark that appears afterwards is
unambiguously that task's work, with none of your own edits mixed in. Review,
commit when satisfied, stage again, repeat.

### Auto-reload, and why it needs three parts

`options.lua` wires this up:

1. `autoread` — permits reloading a file changed on disk
2. A `checktime` autocmd on `BufEnter` / `CursorHold` / `FocusGained`
3. A **1-second timer** that calls `checktime` regardless of input

Part 3 matters: `CursorHold` fires only *once* per idle period, so a file
written while you sit perfectly still would go unnoticed until you moved. The
timer closes that gap. `updatetime` is also lowered from its 4000 ms default to
300 ms, or the reload check and inline blame both feel laggy.

A `FileChangedShellPost` autocmd prints `Reloaded from disk: <file>` so an
external edit is never silent.

> **Config edits need a restart; project edits never do.** Anything under
> `~/.config/nvim` is read once at startup — `:qa`, then `nvim .`. Files in the
> project reload on their own within a second.

---

## 9. Reading history

Four ways, from best-for-reading to best-for-searching.

| Keys | Shows |
|---|---|
| `Space g a` | **Repo history** — commit list plus full diffs, side by side |
| `Space g h` | History of the current file only |
| `Space f c` | Fuzzy-search commit messages, diff previewed |
| `Space f C` | Same, scoped to the current file |

`Space g a` is the one to reach for. Inside it: `j`/`k` through commits, `Enter`
to open one, `Tab` between files in that commit, `Space g q` to close.

`Space f c` is better when you half-remember a commit message and want to find
it by typing a few words.

From a terminal, `git log --oneline --graph` and `git log -p <file>` cover the
same ground.

### Publishing to GitHub

A remote makes history far easier to read — the commits page, per-line blame
and permalinks all beat terminal output. With the `gh` CLI authenticated:

```sh
gh repo create <name> --private --source=. --remote=origin --push
```

**Prefer `--private`.** You can make a repository public later; you cannot
reliably un-publish something once it has been fetched or indexed.

**Audit before the first push.** Everything in every commit becomes visible,
including files you deleted later — removing a secret in a subsequent commit
does not remove it from history.

```sh
# Is an environment file tracked?
git ls-files | grep -E '\.env$'

# Scan the whole history for secret-shaped strings
git log --all -p | grep -niE \
  "sk-[a-zA-Z0-9]{20}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20}|BEGIN.*PRIVATE KEY"

# Exactly what would be published
git ls-files
```

This repository passes all three: `.env` is gitignored, and the only
`OPENAI_API_KEY` references are the placeholder in `backend/env_example.txt`
and `os.getenv` reads in `backend/main.py`.

---

## 10. Running code

**Short-lived scripts: run them from nvim.** `:!python3 script.py` prints output
and waits for `Enter`. `:terminal` opens a real shell in a buffer — `Ctrl-\`
then `Ctrl-n` returns to normal mode.

**Long-running servers: a separate pane, always.** `uvicorn` and `ng serve`
never exit. Run one inside nvim and you occupy a buffer you cannot leave, lose
the scrollback when you close it, and have nowhere to watch compile output.

**The split:** edit in nvim, run in panes beside it. `:terminal` is for the
quick one-off — a `git log`, a `curl` against the API — not for anything you
need to keep watching.

### One screen

A browser cannot live inside a terminal pane. Tile two windows instead — on
macOS 15+, `Fn`+`Ctrl`+`←` and `Fn`+`Ctrl`+`→` snap the focused window to each
half.

```
┌──────────────────────────┬──────────────────────────┐
│  nvim         │  Claude  │  Chrome                  │
│  (gutter)     │          │  localhost:4200          │
└──────────────────────────┴──────────────────────────┘
        terminal, left half          right half
```

Chrome, mouse-free: `Cmd-L` address bar, `Cmd-R` reload, `Cmd-Opt-I` devtools,
`Cmd-Opt-←/→` switch tabs, `Tab` moves focus through page controls, `Space`
scrolls.

---

## 11. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| No gutter marks | Not a git repo, or genuinely nothing uncommitted. Check `git status` |
| No syntax colour | Treesitter not active — the verify command in §3 prints `false`. Run `:TSUpdateSync` |
| `Space f g` finds nothing | `ripgrep` missing. `brew install ripgrep` |
| A key does nothing | You are in insert mode — press `jk`. Or the config changed and nvim needs restarting |
| A `g` key does nothing | Buffer-local gitsigns key in a buffer it never attached to (terminal, help, tree) |
| Changes do not appear | Unsaved edits in that buffer — nvim will not clobber your work, it prompts instead |
| No plugins at all | The lazy.nvim clone failed. It now raises an explicit error rather than failing silently |
| Diffview looks broken | You quit it with `:q` instead of `Space g q`. `:tabonly` then reopen |
| No autocomplete | pyright missing. `npm install -g pyright`, then `:lua print(#vim.lsp.get_clients({bufnr=0}))` should print `1` |
| Completion inserts a word unasked | `completeopt` is missing `noselect,noinsert`, or two completion engines are running |
| Imports flagged as missing | pyright resolved the wrong root. Add a `pyrightconfig.json` naming the virtualenv, as `crashburn/` does |
| `E5108` after a plugin update | Files were deleted or replaced beneath a running session. Restart — `:messages` has the traceback if it persists |

### A bug worth knowing about

The original `plugins.lua` bootstrap cloned `https://github.com` rather than the
lazy.nvim repository URL. It worked only because lazy.nvim was already
installed — anyone copying the config from scratch would have got a silent
failure and zero plugins, with no error explaining why. The version here clones
`folke/lazy.nvim.git` and raises an error if the clone fails.
