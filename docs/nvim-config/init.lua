require("user.options")
require("user.keymaps")
require("user.plugins")
require("user.lsp")
-- ====================================================================
-- LEADERS AND ESSENTIAL CORE KEYMAPS
-- ====================================================================

-- 1. Set Space as the leader key (Must be at the very top of the file)
vim.g.mapleader = " "
vim.g.maplocalleader = " "

-- 2. Fast escape from Insert Mode using 'jk'
vim.keymap.set("i", "jk", "<Esc>", { desc = "Exit insert mode" })

-- 3. Remap window commands to bypass the Claude Ctrl+W conflict
vim.keymap.set("n", "<leader>w", "<C-w>", { desc = "Window commands prefix" })

-- 4. BONUS: Ultra-fast split navigation (Space + h/j/k/l)
vim.keymap.set("n", "<leader>h", "<C-w>h", { desc = "Move to left window" })
vim.keymap.set("n", "<leader>j", "<C-w>j", { desc = "Move to lower window" })
vim.keymap.set("n", "<leader>k", "<C-w>k", { desc = "Move to upper window" })
vim.keymap.set("n", "<leader>l", "<C-w>l", { desc = "Move to right window" })

-- Toggle maximize current window (Full Screen)
vim.keymap.set("n", "<leader>m", function()
  -- If we are already in a single window tab, close the tab to go back
  if #vim.api.nvim_tabpage_list_wins(0) == 1 and #vim.api.nvim_list_tabpages() > 1 then
    vim.cmd("tabclose")
  else
    -- Otherwise, open the current window in a full-screen temporary tab
    vim.cmd("tab split")
  end
end, { desc = "Toggle maximize window" })

