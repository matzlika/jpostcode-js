#!/usr/bin/env bash
# 郵便番号データを data/json に生成する。
# 生成には jpostcode-data (submodule) の rake タスクを無改造で使う。
# submodule を汚さないよう、一時ディレクトリに展開して実行する。
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

git -C "$root/jpostcode-data" archive HEAD | tar -x -C "$work"
rm -f "$work"/data/json/*.json

cd "$work"
export BUNDLE_GEMFILE="$work/Gemfile"
export BUNDLE_PATH="${BUNDLE_PATH:-$work/vendor/bundle}"
bundle install --quiet
bundle exec rake jpostcode:data:update_all

# 途中で失敗したときに既存データを壊さないよう、生成が済んでから置き換える
rm -rf "$root/data/json"
mkdir -p "$root/data"
cp -r "$work/data/json" "$root/data/json"
echo "Generated $(ls "$root/data/json" | wc -l) files"
