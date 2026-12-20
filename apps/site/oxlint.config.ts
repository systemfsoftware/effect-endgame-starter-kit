import { defineConfig } from 'oxlint'
import shared from '../../oxlint.shared.ts'

export default defineConfig({
  extends: [shared],
  ignorePatterns: ['**/.cloudflare/**'],
})
