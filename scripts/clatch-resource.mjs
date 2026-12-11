import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'

export async function prepareClatch(repo, resources, platform, arch) {
  const dest = path.join(resources, 'clatch')
  const goarch = { x64: 'amd64', arm64: 'arm64' }[arch]
  if (platform !== 'win32' || !goarch) {
    // All targets share the same Tauri resource directory.
    await fs.rm(dest, { recursive: true, force: true })
    return
  }

  const submodule = 'third_party/clatch'
  const source = path.join(repo, submodule)
  const git = (...args) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
  const revision = git('rev-parse', `:${submodule}`)
  await fs.access(path.join(source, '.git')).catch(() => {
    git('submodule', 'update', '--init', '--', submodule)
  })
  if (
    git('-C', source, 'rev-parse', 'HEAD') !== revision ||
    git('-C', source, 'status', '--porcelain')
  ) {
    throw new Error(
      'Clatch must match the staged submodule revision. Save local Clatch changes, then run git submodule update --init -- third_party/clatch.',
    )
  }

  const env = {
    ...process.env,
    GOOS: 'windows',
    GOARCH: goarch,
    CGO_ENABLED: '0',
    GOWORK: 'off',
  }
  await fs.mkdir(dest, { recursive: true })
  execFileSync(
    'go',
    [
      'build',
      // Go may discover the enclosing Verge repository instead of the gitlink.
      '-buildvcs=false',
      '-mod=readonly',
      '-trimpath',
      '-ldflags=-s -w -H=windowsgui',
      '-o',
      path.join(dest, 'clatch-desktop.exe'),
      './cmd/clatch-desktop',
    ],
    { cwd: source, env, stdio: 'inherit' },
  )

  git(
    '-C',
    source,
    'archive',
    '--format=zip',
    '--prefix=Clatch/',
    '-o',
    path.join(dest, 'source.zip'),
    revision,
  )
  const goroot = execFileSync('go', ['env', 'GOROOT'], {
    cwd: source,
    env,
    encoding: 'utf8',
  }).trim()
  await fs.writeFile(
    path.join(dest, 'LICENSE-Go'),
    await fs.readFile(path.join(goroot, 'LICENSE')),
  )
  await fs.copyFile(path.join(source, 'LICENSE'), path.join(dest, 'LICENSE'))
  await fs.writeFile(
    path.join(dest, 'SOURCE.txt'),
    `Clatch (GPL-2.0-only)\nhttps://github.com/3Craft/Clatch/tree/${revision}\nSource included in source.zip\n`,
  )
}
