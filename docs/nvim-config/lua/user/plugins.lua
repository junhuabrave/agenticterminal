-- Bootstrap lazy.nvim
local lazypath = vim.fn.stdpath("data") .. "/lazy/lazy.nvim"
if not vim.uv.fs_stat(lazypath) then
  local out = vim.fn.system({
    "git",
    "clone",
    "--filter=blob:none",
    "https://github.com/folke/lazy.nvim.git",
    "--branch=stable",
    lazypath,
  })
  -- Without this check a failed clone is silent, and every plugin below simply
  -- never loads with no explanation.
  if vim.v.shell_error ~= 0 then
    error("Failed to clone lazy.nvim:\n" .. out)
  end
end
vim.opt.rtp:prepend(lazypath)

-- Define Plugin List
local plugins = {
  -- Color scheme
  { "catppuccin/nvim", name = "catppuccin", priority = 1000 },

  -- Status line
  { "nvim-lualine/lualine.nvim", dependencies = { "nvim-tree/nvim-web-devicons" } },

  -- Directory structure sidebar
  {
    "nvim-tree/nvim-tree.lua",
    dependencies = { "nvim-tree/nvim-web-devicons" },
    config = function()
      require("nvim-tree").setup({
        sync_root_with_cwd = true,
        update_focused_file = { enable = true },
        view = { width = 30, side = "left" },
        -- Colour changed filenames rather than only marking them with a small
        -- icon, so what Claude touched reads at a glance. Press C in the tree
        -- to hide every unchanged file.
        renderer = {
          highlight_git = "name",
          icons = { show = { git = true } },
        },
        git = {
          enable = true,
          show_on_dirs = true,
          show_on_open_dirs = true,
        },
        actions = {
          open_file = {
            -- With more than one code window open, nvim-tree otherwise overlays
            -- a letter on each and waits for you to pick one. Open in the last
            -- used window instead. Terminals, help and quickfix are already
            -- excluded by default, so files never land in the Claude panel.
            window_picker = { enable = false },
          },
        },
      })
    end
  },

  -- Python and Code Highlighting.
  -- Pinned to master: the main branch drops the setup() API below and leaves
  -- highlighting off until it is wired up by hand per filetype.
  {
    "nvim-treesitter/nvim-treesitter",
    branch = "master",
    build = ":TSUpdate",
    config = function()
      require("nvim-treesitter.configs").setup({
        ensure_installed = {
          -- markdown and markdown_inline are deliberately absent: Neovim 0.12
          -- ships its own, and the master-branch versions conflict with it,
          -- throwing "attempt to call method 'range'" on every markdown buffer.
          "python", "typescript", "javascript", "html", "scss", "css",
          "json", "yaml", "lua", "bash",
        },
        -- Off deliberately: with it on, opening a markdown file silently
        -- reinstalls the conflicting parser excluded above.
        auto_install = false,
        highlight = { enable = true },
        indent = { enable = true },
      })
    end
  },

  -- Completion that fires on word characters.
  -- Neovim's built-in vim.lsp.completion only autotriggers on the server's
  -- triggerCharacters -- for pyright that is . [ " ' -- so typing letters never
  -- asks the server. This does, which is what makes completion feel automatic.
  {
    "saghen/blink.cmp",
    version = "1.*",
    opts = {
      -- "default" accepts with <C-y> only, which is traditional vim but not what
      -- anyone reaches for. super-tab makes Tab accept, and falls back to a
      -- normal indent when the menu is closed.
      keymap = { preset = "super-tab" },
      completion = {
        -- Open as soon as you start typing a word, not just after a dot.
        trigger = { show_on_keyword = true },
        documentation = { auto_show = true, auto_show_delay_ms = 200 },
        list = { selection = { preselect = false, auto_insert = false } },
      },
      sources = { default = { "lsp", "path", "buffer" } },
      fuzzy = { implementation = "prefer_rust_with_warning" },
    },
  },

  -- Shows which keys are available after you press leader, so the bindings
  -- are discoverable instead of memorised.
  {
    "folke/which-key.nvim",
    event = "VeryLazy",
    config = function()
      require("which-key").setup({ delay = 300 })
    end
  },

  -- Fuzzy finder: open any file by name, or search the whole project by content
  {
    "nvim-telescope/telescope.nvim",
    dependencies = { "nvim-lua/plenary.nvim" },
    config = function()
      require("telescope").setup({
        defaults = {
          -- node_modules and .git would otherwise drown every result list
          file_ignore_patterns = { "node_modules", "%.git/", "chroma_db", "dist/" },
        },
      })
    end
  },

  -- Live per-line change marks in the gutter
  {
    "lewis6991/gitsigns.nvim",
    config = function()
      require("gitsigns").setup({
        signs = {
          add          = { text = "┃" },
          change       = { text = "┃" },
          delete       = { text = "▁" },
          topdelete    = { text = "▔" },
          changedelete = { text = "~" },
          untracked    = { text = "┆" },
        },
        -- Off by default, which would leave brand-new files with a bare gutter.
        -- New files are the common case with Claude Code, so mark them too.
        attach_to_untracked = true,
        -- Show who last touched the current line, inline at the end of it.
        -- Anything Claude Code just wrote reads as "You, now - Uncommitted changes".
        current_line_blame = true,
        current_line_blame_opts = { delay = 200, virt_text_pos = "eol" },
        on_attach = function(bufnr)
          local gs = require("gitsigns")
          local function map(mode, lhs, rhs, desc)
            vim.keymap.set(mode, lhs, rhs, { buffer = bufnr, desc = desc })
          end

          -- Jump between changed hunks
          map("n", "]h", function() gs.nav_hunk("next") end, "Next change")
          map("n", "[h", function() gs.nav_hunk("prev") end, "Previous change")

          -- Stage without leaving the buffer or typing a git command
          map("n", "<leader>gs", gs.stage_hunk, "Stage change under cursor")
          map("v", "<leader>gs", function()
            gs.stage_hunk({ vim.fn.line("."), vim.fn.line("v") })
          end, "Stage selected lines")
          map("n", "<leader>gS", gs.stage_buffer, "Stage whole file")
          map("n", "<leader>gu", gs.undo_stage_hunk, "Unstage last staged change")

          -- Inspect and undo individual changes
          map("n", "<leader>gp", gs.preview_hunk, "Preview change")
          map("n", "<leader>gr", gs.reset_hunk, "Revert change under cursor")
          map("n", "<leader>gb", function() gs.blame_line({ full = true }) end, "Blame line")
          map("n", "<leader>gt", gs.toggle_current_line_blame, "Toggle inline blame")
        end,
      })
    end
  },

  -- Full git porcelain: :Git status, :Git blame, :Git log, conflict resolution
  { "tpope/vim-fugitive" },

  -- Full changeset review: every file changed, side by side
  {
    "sindrets/diffview.nvim",
    dependencies = { "nvim-lua/plenary.nvim" },
    config = function()
      require("diffview").setup({
        enhanced_diff_hl = true,
        view = {
          merge_tool = { layout = "diff3_mixed" },
        },
      })
    end
  },

  -- Claude Code Bridge
  {
    "greggh/claude-code.nvim",
    dependencies = { "nvim-lua/plenary.nvim" },
    config = function()
      require("claude-code").setup({
        window = { position = "right", size = 50 }
      })
    end
  }
}

-- Initialize lazy.nvim
require("lazy").setup(plugins, {})

-- Trigger configurations
vim.cmd.colorscheme("catppuccin-mocha")
require("lualine").setup()

