import * as Cloudflare from '@alchemy.run/cloudflare'
import * as GitHub from '@alchemy.run/github'
import * as Alchemy from 'alchemy'
import * as Output from 'alchemy/Output'
import * as Config from 'effect/Config'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'

import { siteWorker } from './site-worker.ts'

export const isCloudStage = (stage: string): boolean => stage === 'prod' || /^pr-\d+$/.test(stage)

export const Database = Cloudflare.D1.Database('Database', { migrations: 'src/features/guestbook/migrations' })

export const Site = Cloudflare.Website.Vite(
  'Site',
  Effect.gen(function*() {
    const stage = yield* Alchemy.Stage
    const domain = yield* Config.String('SITE_DOMAIN').pipe(Config.withDefault(''), Effect.orDie)
    return {
      main: siteWorker.main,
      compatibility: { date: siteWorker.compatibilityDate, flags: [...siteWorker.compatibilityFlags] },
      assets: { runWorkerFirst: ['/app', '/app/*'] },
      dev: { port: 1337, strictPort: true },
      env: { DB: yield* Database },
      ...(stage === 'prod' && domain !== '' ? { domain } : {}),
    }
  }),
)

const stateOfStage = Layer.unwrap(
  Effect.map(Alchemy.Stage, (stage) => isCloudStage(stage) ? Cloudflare.state() : Alchemy.localState()),
)

export default Alchemy.Stack(
  'Endgame',
  { providers: Layer.mergeAll(GitHub.providers(), Cloudflare.providers()), state: stateOfStage },
  Effect.gen(function*() {
    const site = yield* Site
    const github = yield* GitHub.GitHubEnv
    if (github?.pr !== undefined) {
      yield* GitHub.Comment('preview-comment', {
        owner: github.owner,
        repository: github.repository,
        issueNumber: github.pr,
        body: Output.interpolate`### Preview\n\n${site.url}\n\nCommit \`${github.sha.slice(0, 7)}\``,
      })
    }
    return { url: site.url, workerName: site.workerName }
  }),
)
