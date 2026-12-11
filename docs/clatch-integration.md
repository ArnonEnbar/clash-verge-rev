# Clatch in this Windows fork

In **Settings → System settings**, select **Open Clatch host protection**. Verge starts the bundled Clatch desktop client. Preview the IPv4 allowlist there before enabling protection. To restore direct access, open Clatch and remove protection. Its rules persist after either application exits. Clatch filters all interfaces, so a TUN or Fake-IP setup can lose connectivity even when the remote proxy's IPv4 address is allowed.

## Build from a fresh checkout

Use the [Verge development prerequisites](../CONTRIBUTING.md) plus a Go toolchain compatible with [Clatch's go.mod](../third_party/clatch/go.mod). Run these commands in PowerShell for x64 Windows. For ARM64 use `aarch64-pc-windows-msvc` in both target arguments.

```powershell
git clone --recurse-submodules https://github.com/ArnonEnbar/clash-verge-rev.git
cd clash-verge-rev
pnpm install --frozen-lockfile
pnpm run prebuild x86_64-pc-windows-msvc
pnpm build --target x86_64-pc-windows-msvc
```

The Windows package contains the Clatch executable, its license and the matching source archive in `resources/clatch/`. The commit recorded at `third_party/clatch` determines which Clatch revision ships.

Verge's built-in updater uses the official Verge releases. To keep the Clatch integration on upgrade, sync the source as described below and install the resulting fork build.

## Update Clash Verge Rev

In a fresh clone, add the official Verge repository once.

```powershell
git remote add upstream https://github.com/clash-verge-rev/clash-verge-rev.git
```

Start from your fork's integrated `dev` branch and merge the official `dev` into an update branch. Resolve conflicts in the integration files, build, then submit the branch to **your fork's dev**.

```powershell
git switch dev
git pull --ff-only origin dev
git switch -c sync/verge-upstream
git fetch upstream dev
git merge upstream/dev
git submodule update --init -- third_party/clatch
git push -u origin HEAD
```

## Update Clatch

The submodule tracks the official `3Craft/Clatch` repository's `main` branch. To take an update, review the new commits and record the chosen revision in Verge. A normal clone and build reuse that revision.

```powershell
git switch dev
git pull --ff-only origin dev
git switch -c sync/clatch-upstream
git submodule update --init --remote -- third_party/clatch
git diff --submodule=log -- third_party/clatch
git add third_party/clatch
git commit -m "chore(clatch): update bundled host protection"
git push -u origin HEAD
```

Build the updated client and open a PR against the fork's `dev`. Use a fresh branch name for each later update. To select a particular release instead, fetch tags in the submodule and check out the desired tag before staging `third_party/clatch`.
