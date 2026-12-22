import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))

test('D1 local par défaut et trois Workers distincts', () => {
  const targets = [config, config.env.preproduction, config.env.production]
  assert.equal(new Set(targets.map(t => t.name)).size, 3)
  assert.equal(new Set(targets.map(t => t.assets.directory)).size, 3)
  assert.equal(config.d1_databases[0].database_name, 'fc-fontaine-db-local')
  for (const t of targets) assert.equal(t.d1_databases[0].remote, false)
})

test('déploiement simulé sans accès Cloudflare', t => {
  const dir = mkdtempSync(tmpdir() + '/fc-test-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(dir + '/wrangler', `#!/bin/sh
case "$1" in
  d1) echo "$DATABASES" ;;
  deploy) cat "$3" ;;
  *) exit 1 ;;
esac
`, { mode: 0o700 })
  const dev = { name: 'fc-fontaine-db-dev', uuid: 'dev-id' }
  const prod = { name: 'fc-fontaine-db-prod', uuid: 'prod-id' }
  function run(args, dbs = [prod, dev]) {
    return spawnSync(process.execPath, ['deploy.mjs', ...args], {
      encoding: 'utf8', env: { PATH: dir + ':/bin', DATABASES: JSON.stringify(dbs) }
    })
  }
  assert.notEqual(run(['production']).status, 0)
  assert.notEqual(run(['preproduction'], [prod]).status, 0)
  assert.notEqual(run(['preproduction'], [dev, dev]).status, 0)
  assert.notEqual(run(['preproduction'], [prod, {...dev, uuid: prod.uuid}]).status, 0)
  for (const args of [['preproduction'], ['production', '--confirmer-production']]) {
    const result = run(args)
    assert.equal(result.status, 0, result.stderr)
    const target = JSON.parse(result.stdout).env[args[0]]
    assert.equal(target.d1_databases[0].database_id, args[0] === 'production' ? prod.uuid : dev.uuid)
  }
})
