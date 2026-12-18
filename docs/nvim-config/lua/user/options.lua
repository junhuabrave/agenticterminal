local opt = vim.opt

-- UI & Line numbers
opt.number = true
opt.relativenumber = true
opt.termguicolors = true

-- Python Tabs & Indentation
opt.tabstop = 4
opt.shiftwidth = 4
opt.expandtab = true
opt.smartindent = true

-- Global Clipboard
opt.clipboard:append("unnamedplus")

-- Keep the sign column open so the gutter doesn't jump around
-- as gitsigns adds and removes change marks.
opt.signcolumn = "yes"

-- Completion must never choose for you. Without noselect/noinsert, Neovim
-- selects and inserts the first match the instant the popup opens, so typing a
-- quote would silently append whatever the language server listed first.
opt.completeopt = { "menu", "menuone", "noselect", "noinsert", "popup" }

-- CursorHold drives both the external-reload check and gitsigns' inline blame.
-- The 4000ms default makes both feel laggy; 300ms makes them feel immediate.
opt.updatetime = 300

-- Auto-reload changes made by Claude Code externally
opt.autoread = true
vim.api.nvim_create_autocmd({ "BufEnter", "CursorHold", "CursorHoldI", "FocusGained" }, {
  command = "if mode() != 'c' | checktime | endif",
  pattern = { "*" },
})

-- CursorHold fires only once per idle period, so a file written while you sit
-- perfectly still would go unnoticed until you moved. Poll on a timer too, so
-- external writes land without needing any input from you.
local reload_timer = vim.uv.new_timer()
reload_timer:start(1000, 1000, vim.schedule_wrap(function()
  if vim.fn.mode() == "n" and vim.fn.getcmdwintype() == "" then
    vim.cmd("silent! checktime")
  end
end))

-- Say so when a buffer is reloaded from disk, so an external edit is never silent.
vim.api.nvim_create_autocmd("FileChangedShellPost", {
  pattern = { "*" },
  callback = function()
    vim.notify("Reloaded from disk: " .. vim.fn.expand("<afile>:."), vim.log.levels.INFO)
  end,
})

