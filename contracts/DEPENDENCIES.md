# Contract dependencies

Restore with `sh contracts/install.sh` from a machine that has Foundry and git.

| Dependency | Pin |
|---|---|
| forge-std | tag `v1.11.0` |
| OpenZeppelin Contracts | tag `v5.4.0` |
| reactive-lib-omni | commit `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8` |
| solc | `0.8.29` (foundry.toml) |

Remappings are in `contracts/remappings.txt`. Do not float these to "latest" without re-reading `AbstractCallback` and `AbstractReactive`.
