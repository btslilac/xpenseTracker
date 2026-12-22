const os = require('os')
const { getDefaultConfig } = require('expo/metro-config')
const { wrapWithReanimatedMetroConfig } = require('react-native-reanimated/metro-config')

const config = getDefaultConfig(__dirname)

// Bound parallel Metro workers on Windows to prevent EMFILE file-descriptor exhaustion in metro-cache
const cpuCount = Array.isArray(os.cpus()) && os.cpus().length > 0 ? os.cpus().length : 4
config.maxWorkers = Math.max(2, Math.min(4, Math.floor(cpuCount / 2)))

// Ignore native Gradle build outputs and temp test directories so Metro watchers hold minimal handles
const existingBlockList = config.resolver?.blockList
const extraBlocks = [
  /[/\\]android[/\\]app[/\\]build[/\\].*/,
  /[/\\]android[/\\]build[/\\].*/,
  /[/\\]\.tmp-test-out[/\\].*/,
  /[/\\]\.tmp-bundle-check[/\\].*/,
]
config.resolver = {
  ...config.resolver,
  blockList: Array.isArray(existingBlockList)
    ? [...existingBlockList, ...extraBlocks]
    : existingBlockList
      ? [existingBlockList, ...extraBlocks]
      : extraBlocks,
}

module.exports = wrapWithReanimatedMetroConfig(config)
