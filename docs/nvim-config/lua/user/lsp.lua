-- Language server support.
--
-- Neovim 0.11+ ships its own LSP client and completion engine, so this needs no
-- plugins at all: vim.lsp.config declares a server, vim.lsp.enable starts it for
-- matching filetypes, and vim.lsp.completion drives the popup.

-- Python. Requires the server on PATH:  npm install -g pyright
vim.lsp.config("pyright", {
  cmd = { "pyright-langserver", "--stdio" },
  filetypes = { "python" },
  -- Marks the project root, which decides where imports resolve from.
  -- pyrightconfig.json comes first so a subdirectory with its own virtualenv
  -- (crashburn/) is treated as its own root rather than inheriting the repo's.
  root_markers = { "pyrightconfig.json", "pyproject.toml", "setup.py", "requirements.txt", ".git" },
  settings = {
    python = {
      analysis = {
        typeCheckingMode = "basic",
        autoSearchPaths = true,
        useLibraryCodeForTypes = true,
      },
    },
  },
})

vim.lsp.enable("pyright")

vim.api.nvim_create_autocmd("LspAttach", {
  callback = function(args)
    local client = vim.lsp.get_client_by_id(args.data.client_id)
    if not client then
      return
    end

    -- Completion is deliberately NOT enabled here. blink.cmp drives it, and
    -- running vim.lsp.completion alongside it means two engines competing --
    -- which is what caused the popup to insert its first item unprompted.

    local function map(keys, fn, desc)
      vim.keymap.set("n", keys, fn, { buffer = args.buf, desc = desc })
    end

    map("gd", vim.lsp.buf.definition, "Go to definition")
    map("gr", vim.lsp.buf.references, "Find references")
    map("K", vim.lsp.buf.hover, "Show documentation")
    map("<leader>rn", vim.lsp.buf.rename, "Rename symbol")
    map("<leader>ca", vim.lsp.buf.code_action, "Code action")
    map("[d", function() vim.diagnostic.jump({ count = -1 }) end, "Previous problem")
    map("]d", function() vim.diagnostic.jump({ count = 1 }) end, "Next problem")
    map("<leader>dd", vim.diagnostic.open_float, "Show problem under cursor")
  end,
})

-- Show problems inline at the end of the line, not only in the sign column.
vim.diagnostic.config({
  virtual_text = { prefix = "●" },
  severity_sort = true,
  float = { border = "rounded", source = true },
})
