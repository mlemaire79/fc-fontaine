import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'

const [target, confirmation, ...extra] = process.argv.slice(2)
const expected = new Map([
  ['preproduction', ['fc-fontaine-dev', 'fc-fontaine-db-dev']],
  ['production', ['fc-fontaine', 'fc-fontaine-db-prod']]
])
if (!expected.has(target) || extra.length ||
    confirmation !== (target === 'production' ? '--confirmer-production' : undefined)) {
  throw new Error('Cible refusée. La production exige --confirmer-production.')
}

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
const env = config.env[target]
const [worker, database] = expected.get(target)
const [db] = env.d1_databases
if (env.name !== worker || env.vars.ENVIRONMENT !== target ||
    env.d1_databases.length !== 1 || db.binding !== 'DB' || db.database_name !== database) {
  throw new Error('Incohérence entre environnement, Worker et base D1.')
}

const databases = JSON.parse(execFileSync('wrangler', ['d1', 'list', '--json'], { encoding: 'utf8' }))
const matches = databases.filter(row => row.name === database)
if (matches.length !== 1 || !matches[0].uuid ||
    databases.some(row => row.name !== database && row.uuid === matches[0].uuid)) {
  throw new Error('Base D1 absente ou ambiguë : ' + database)
}
db.database_id = matches[0].uuid
const file = `.deploy-${process.pid}.json`
writeFileSync(file, JSON.stringify(config), { flag: 'wx' })
try {
  execFileSync('wrangler', ['deploy', '--config', file, '--env', target], { stdio: 'inherit' })
} finally {
  rmSync(file)
}
