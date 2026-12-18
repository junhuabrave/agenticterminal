"""A starter script to confirm the environment works.

Run it:  crashburn/.venv/bin/python crashburn/hello.py
Or:      source crashburn/.venv/bin/activate && python hello.py

Edit anything here freely. That is the point of this directory.
"""
import sys
from pathlib import Path
from collections import OrderedDict 

def describe_environment() -> None:
    """Print enough to confirm which interpreter is actually running."""
    print(f"Python      {sys.version.split()[0]}")
    print(f"Executable  {sys.executable}")
    print(f"In a venv   {sys.prefix != sys.base_prefix}")
    print(f"Running in  {Path.cwd()}")


def main() -> None:
    describe_environment()
    print()
    print("Environment works. Start writing.")
    od: OrderedDict[str, int] = OrderedDict([("c",1), ("a",2)])
    print(od)
    od["b"] = 3
    print(od)
    od['a'] = 4
    print(od)

if __name__ == "__main__":
    main()
