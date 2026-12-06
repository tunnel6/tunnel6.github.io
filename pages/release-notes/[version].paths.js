import { readdirSync } from 'node:fs'

// Page templates live under pages/; the version content store stays in the
// root release-notes/ directory.
const directory = new URL('../../release-notes/', import.meta.url)

export default {
  paths: readdirSync(directory)
    .filter(path => /^v[\w.-]+$/.test(path))
    .sort((left, right) => right.localeCompare(left))
    .map(version => ({ params: { version } }))
}
