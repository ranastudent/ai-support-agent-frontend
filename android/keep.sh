#!/bin/sh
# Puts the files of a folder on a branch of their own, in place of what was there.
# Usage: keep.sh <branch> <folder>
set -eu
cd "$2"
git init -q -b "$1"
git add -A
git -c user.name=github-actions -c user.email=github-actions@users.noreply.github.com \
  commit -qm "Output of $GITHUB_WORKFLOW, run $GITHUB_RUN_ID"
git -c "http.extraheader=Authorization: Basic $(printf 'x-access-token:%s' "$GH_TOKEN" | base64 -w0)" \
  push -qf "https://github.com/$GITHUB_REPOSITORY.git" "$1"
