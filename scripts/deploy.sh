#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

# Node parses .env because sourcing it would break on unquoted paths with spaces.
foundry=$(node --env-file-if-exists=.env -p 'process.env.FOUNDRY_INSTALL_PATH ?? ""')
modules="${foundry:?FOUNDRY_INSTALL_PATH is required}/Data/modules"

if [[ ! -d $modules ]]; then
  echo "$modules does not exist: set FOUNDRY_INSTALL_PATH to the directory that contains Foundry's Data folder" >&2
  exit 1
fi

if [[ ! -f dist/module.json ]]; then
  echo "dist/ is not built: run 'bun run build' first" >&2
  exit 1
fi

# Foundry requires a module's folder name to match its manifest id.
id=$(node -p 'JSON.parse(fs.readFileSync("dist/module.json", "utf-8")).id ?? ""')
target="$modules/${id:?dist/module.json has no id}"

if [[ -e $target || -L $target ]]; then
  # read fails on EOF; the empty reply then counts as "no".
  read -rp "Delete and replace $target? [y/N] " reply || true
  if [[ $reply != [yY]* ]]; then
    echo "Aborted: $target left unchanged" >&2
    exit 1
  fi
  rm -rf -- "$target"
fi

mkdir -p -- "$target"
cp -Rf -- dist/. "$target"
