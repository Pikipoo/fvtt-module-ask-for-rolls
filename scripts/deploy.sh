#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

# Node parses .env because sourcing it would break on unquoted paths with spaces.
target=$(node --env-file-if-exists=.env -p 'process.env.DEPLOY_DIST_PATH ?? ""')
: "${target:?DEPLOY_DIST_PATH is required}"

rm -rf -I -- "$target"
mkdir -p -- "$target"
cp -Rf -- dist/. "$target"
