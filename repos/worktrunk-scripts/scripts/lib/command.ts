const LOADER_ENV_PREFIXES = ['LD_', 'DYLD_']

export type CommandStdio = 'inherit' | 'null' | 'piped'

export type CommandOptions = {
  args?: string[]
  cwd?: string
  stdout?: CommandStdio
  stderr?: CommandStdio
}

export type CommandResult = {
  code: number
  stdout: Uint8Array
  stderr: Uint8Array
}

export type CommandRunner = (
  program: string,
  options?: CommandOptions,
) => Promise<CommandResult>

export function stripLoaderEnv(env: Readonly<Record<string, string>>): Record<string, string> {
  const sanitized: Record<string, string> = {}
  for (const [name, value] of Object.entries(env)) {
    if (!LOADER_ENV_PREFIXES.some((prefix) => name.startsWith(prefix))) {
      sanitized[name] = value
    }
  }
  return sanitized
}

export function createCommandRunner(env: Readonly<Record<string, string>>): CommandRunner {
  const childEnv = { ...env }
  return async (program, options = {}) => {
    const output = await new Deno.Command(program, {
      ...options,
      env: childEnv,
      clearEnv: true,
    }).output()
    const pipedStdout = options.stdout !== 'null' && options.stdout !== 'inherit'
    const pipedStderr = options.stderr !== 'null' && options.stderr !== 'inherit'
    return {
      code: output.code,
      stdout: pipedStdout ? output.stdout : new Uint8Array(),
      stderr: pipedStderr ? output.stderr : new Uint8Array(),
    }
  }
}
