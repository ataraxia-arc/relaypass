#!/bin/sh
# Restore pinned contract dependencies. Safe to re-run.
set -eu
cd "$(dirname "$0")"
forge install foundry-rs/forge-std@v1.11.0 --no-commit
forge install OpenZeppelin/openzeppelin-contracts@v5.4.0 --no-commit
if [ ! -d lib/reactive-lib-omni/.git ]; then
  rm -rf lib/reactive-lib-omni
  git clone https://github.com/Reactive-Network/reactive-lib-omni.git lib/reactive-lib-omni
fi
git -C lib/reactive-lib-omni fetch --all --tags
git -C lib/reactive-lib-omni checkout 3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8
echo "forge-std v1.11.0"
echo "openzeppelin-contracts v5.4.0"
echo "reactive-lib-omni 3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8"
