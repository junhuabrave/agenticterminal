# crashburn

Scratch space for learning Python. Break things here — nothing in this
directory is imported by the app.

## Run a script

```sh
# From the repo root, no activation needed
crashburn/.venv/bin/python crashburn/hello.py

# Or activate the venv for a session
source crashburn/.venv/bin/activate
python crashburn/hello.py
deactivate
```

## Install packages

```sh
crashburn/.venv/bin/pip install requests pandas
```

The venv is isolated, so nothing here can break the backend's dependencies or
your system Python.

## What is tracked

Scripts **are** committed — so changes show up in the gutter and in
`Space g d`, same as the rest of the project. That is deliberate: your learning
history is worth keeping, and it gives you a low-stakes place to practise the
review workflow.

Not committed (see `.gitignore`):

- `.venv/` — machine-specific, recreate with the command below
- `__pycache__/`, `*.pyc`
- Anything named `scratch_*` or `tmp_*`, plus `*.log` — use those prefixes for
  throwaway files you do not want in history

## Recreate the venv

```sh
python3 -m venv crashburn/.venv
crashburn/.venv/bin/python -m pip install --upgrade pip
```

Built with Python 3.14.2. Any 3.11+ works.

## Note on the backend

The app's `backend/` needs Python **3.11** specifically — its pinned
`chromadb` and `numpy` versions will not build on 3.14. This directory has no
such constraint, so it uses the current interpreter.
