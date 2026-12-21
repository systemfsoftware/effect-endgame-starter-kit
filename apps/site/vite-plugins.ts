import { cloudflare } from '@cloudflare/vite-plugin'
import babel from '@rolldown/plugin-babel'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react'
import * as Config from 'effect/Config'
import * as ConfigProvider from 'effect/ConfigProvider'
import * as Effect from 'effect/Effect'

import { siteWorker } from './site-worker.ts'

export const SITE_DEV_PORT = 1337

const env = (name: string): string =>
  Config.String(name).pipe(
    Config.withDefault(''),
    (config) => config.parse(ConfigProvider.fromEnv()),
    Effect.orDie,
    Effect.runSync,
  )

const alchemyInjectsItsCloudflarePlugin = (): boolean => env('ALCHEMY_CLOUDFLARE_VITE_INJECTED') === '1'

const workerdPlugins = (main: string) =>
  alchemyInjectsItsCloudflarePlugin()
    ? []
    : [
      cloudflare({
        viteEnvironment: { name: 'ssr' },
        config: (loadedConfig) => ({
          ...loadedConfig,
          worker: {
            ...loadedConfig.worker,
            name: siteWorker.name,
            entrypoint: main,
            compatibilityDate: siteWorker.compatibilityDate,
            compatibilityFlags: [...siteWorker.compatibilityFlags],
          },
        }),
      }),
    ]

export const sitePlugins = (main: string) => [
  ...workerdPlugins(main),
  tanstackStart(),
  viteReact(),
  babel({ presets: [reactCompilerPreset()] }),
]
