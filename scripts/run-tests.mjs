import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const outDir = path.join(root, '.tmp-test-out')

function cleanup() {
  fs.rmSync(outDir, { recursive: true, force: true })
}

cleanup()

const tscPath = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc')
const compile = spawnSync(
  process.execPath,
  [
    tscPath,
    '--ignoreConfig',
    '--ignoreDeprecations',
    '6.0',
    '--module',
    'commonjs',
    '--moduleResolution',
    'node',
    '--target',
    'es2022',
    '--esModuleInterop',
    '--skipLibCheck',
    '--outDir',
    outDir,
    path.join('tests', 'complianceAndSms.test.ts'),
    path.join('tests', 'analyticsPeriods.test.ts'),
    path.join('tests', 'lendingLifecycleAndEngagement.test.ts'),
    path.join('tests', 'inputsDarkModeAndUpdates.test.ts'),
    path.join('tests', 'penaltyRolloverPdfAndReminders.test.ts'),
    path.join('tests', 'navigationPerformanceAudit.test.ts'),
    path.join('tests', 'uxExperienceRedesign.test.ts'),
    path.join('tests', 'env.d.ts'),
  ],
  { stdio: 'inherit', cwd: root }
)

if (compile.status !== 0) {
  cleanup()
  process.exit(compile.status ?? 1)
}

const compiledTestFiles = [
  'complianceAndSms.test.js',
  'analyticsPeriods.test.js',
  'lendingLifecycleAndEngagement.test.js',
  'inputsDarkModeAndUpdates.test.js',
  'penaltyRolloverPdfAndReminders.test.js',
  'navigationPerformanceAudit.test.js',
  'uxExperienceRedesign.test.js',
].map((name) => path.join(outDir, 'tests', name))
const run = spawnSync(process.execPath, ['--test', ...compiledTestFiles], {
  stdio: 'inherit',
  cwd: root,
})

cleanup()
process.exit(run.status ?? 1)
