#!/usr/bin/env -S deno run --allow-run --allow-env
import { type CommandRunner, createCommandRunner, stripLoaderEnv } from './lib/command.ts'

async function postSwitch(worktreePath: string, run: CommandRunner): Promise<void> {
  await run('git', {
    args: ['-C', worktreePath, 'config', '--unset', 'extensions.relativeWorktrees'],
    stdout: 'null',
    stderr: 'null',
  })
  console.log(`post-switch: done (${worktreePath})`)
}

if (import.meta.main) {
  const p = Deno.args[0]
  if (!p) {
    console.error('worktree_path required')
    Deno.exit(1)
  }
  const run = createCommandRunner(stripLoaderEnv(Deno.env.toObject()))
  await postSwitch(p!, run)
}
