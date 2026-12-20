#!/usr/bin/env -S deno run --allow-read --allow-write --allow-run --allow-env
import { type CommandRunner, createCommandRunner, stripLoaderEnv } from './lib/command.ts'

function sanitizeInstance(name: string): string {
  let s = name.replace(/[^A-Za-z0-9_.-]/g, '-').replace(/--/g, '-')
  s = s.replace(/^[-_.]+/, '').replace(/[-_.]+$/, '')
  return s || 'root'
}

async function commandExists(cmd: string, run: CommandRunner): Promise<boolean> {
  const { code } = await run('which', { args: [cmd], stdout: 'null', stderr: 'null' })
  return code === 0
}

async function provisionMcp(
  worktreePath: string,
  home: string | undefined,
  run: CommandRunner,
): Promise<void> {
  try {
    await Deno.stat(worktreePath)
  } catch {
    console.error(`codegraph-worktree-mcp: no such dir: ${worktreePath}`)
    Deno.exit(1)
  }

  let cg = ''
  if (await commandExists('codegraph', run)) cg = 'codegraph'
  else if (home) {
    const p = `${home}/.local/bin/codegraph`
    try {
      await Deno.stat(p)
      cg = p
    } catch { /* not found */ }
  }
  if (!cg) {
    console.error(
      'codegraph-worktree-mcp: codegraph CLI not found on PATH or at $HOME/.local/bin/codegraph — install omp-infra-bootstrap first',
    )
    Deno.exit(1)
  }

  console.log(`codegraph-worktree-mcp: ensuring instance for ${worktreePath}`)
  {
    const { code } = await run(cg, {
      args: [],
      cwd: worktreePath,
      stdout: 'null',
      stderr: 'null',
    })
    if (code !== 0) {
      console.error('codegraph-worktree-mcp: instance install failed')
      Deno.exit(1)
    }
  }

  const base = worktreePath.replace(/\/+$/, '').split('/').at(-1) ?? 'root'
  const instance = sanitizeInstance(base)
  const socket = `${home}/.local/share/containers/storage/volumes/codegraph-${instance}-data/_data/codegraph.sock`
  const mcpFile = `${worktreePath}/.mcp.json`

  let cfg: Record<string, unknown> = {}
  try {
    const raw = await Deno.readTextFile(mcpFile)
    cfg = JSON.parse(raw)
  } catch (e) {
    if (e instanceof SyntaxError) {
      console.error(`codegraph-worktree-mcp: existing ${mcpFile} unreadable (${e}); overwriting`)
      cfg = {}
    } else if (!(e instanceof Deno.errors.NotFound)) {
      // other IO error, overwrite
      cfg = {}
    }
  }
  const servers = (cfg['mcpServers'] as Record<string, unknown> | undefined) ?? {}
  servers['codegraph'] = {
    type: 'stdio',
    command: 'socat',
    args: ['STDIO', `UNIX-CONNECT:${socket}`],
    enabled: true,
  }
  cfg['mcpServers'] = servers
  await Deno.writeTextFile(mcpFile, JSON.stringify(cfg, null, 2) + '\n')
  console.log(`codegraph-worktree-mcp: ${mcpFile} -> ${socket}`)
}

if (import.meta.main) {
  const wt = Deno.args[0] ?? Deno.cwd()
  const processEnv = Deno.env.toObject()
  const run = createCommandRunner(stripLoaderEnv(processEnv))
  await provisionMcp(wt, processEnv.HOME, run)
}
