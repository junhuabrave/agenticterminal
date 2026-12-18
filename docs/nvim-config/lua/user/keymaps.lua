vim.g.mapleader = " "
local keymap = vim.keymap.set
local opts = { noremap = true, silent = true }

-- Clear search highlighting
keymap("n", "<leader>nh", ":nohlsearch<CR>", opts)

-- File Tree Explorer Toggles
keymap("n", "<leader>ee", "<cmd>NvimTreeToggle<CR>", opts)
keymap("n", "<leader>ef", "<cmd>NvimTreeFocus<CR>", opts)

-- Claude Code Window Toggle
keymap("n", "<leader>cc", "<cmd>ClaudeCodeToggle<CR>", opts)

-- Review changes (gitsigns handles per-line marks; these are the big views)
-- <leader>gd  every uncommitted change, side by side
-- <leader>gq  close the review
-- <leader>gh  history of the current file
-- <leader>ga  history of every file
keymap("n", "<leader>gg", "<cmd>Git<CR>", opts)
keymap("n", "<leader>gd", "<cmd>DiffviewOpen<CR>", opts)
keymap("n", "<leader>gq", "<cmd>DiffviewClose<CR>", opts)
keymap("n", "<leader>gh", "<cmd>DiffviewFileHistory %<CR>", opts)
keymap("n", "<leader>ga", "<cmd>DiffviewFileHistory<CR>", opts)

-- Find things (telescope)
-- <leader>ff  open a file by typing part of its name
-- <leader>fg  search every file's contents for a string
-- <leader>fb  switch between files already open
-- <leader>fh  search the built-in help
keymap("n", "<leader>ff", "<cmd>Telescope find_files<CR>", opts)
keymap("n", "<leader>fg", "<cmd>Telescope live_grep<CR>", opts)
keymap("n", "<leader>fb", "<cmd>Telescope buffers<CR>", opts)
keymap("n", "<leader>fh", "<cmd>Telescope help_tags<CR>", opts)

-- Search history by commit message, with the diff previewed beside it.
-- <leader>fc  every commit in the repo
-- <leader>fC  commits touching the current file only
keymap("n", "<leader>fc", "<cmd>Telescope git_commits<CR>", opts)
keymap("n", "<leader>fC", "<cmd>Telescope git_bcommits<CR>", opts)

-- Navigate between open splits (Ctrl + h/j/k/l)
keymap("n", "<C-h>", "<C-w>h", opts)
keymap("n", "<C-j>", "<C-w>j", opts)
keymap("n", "<C-k>", "<C-w>k", opts)
keymap("n", "<C-l>", "<C-w>l", opts)

