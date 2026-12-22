#!/usr/bin/env bash
# Every file in examples/rust/*/compile-fail/ is named after the error it must
# produce (E0382-….rs). It has to fail to compile, and fail for that reason.
set -euo pipefail
status=0
for file in examples/rust/*/compile-fail/*.rs; do
  code="$(basename "$file" | cut -d- -f1)"
  if out="$(rustc --edition 2021 --crate-type bin -o /dev/null "$file" 2>&1)"; then
    echo "FAIL  $file compiled, but it should fail with $code"
    status=1
  elif grep -q "error\[$code\]" <<<"$out"; then
    echo "ok    $file → $code"
  else
    echo "FAIL  $file failed, but not with $code:"
    echo "$out"
    status=1
  fi
done
exit $status
