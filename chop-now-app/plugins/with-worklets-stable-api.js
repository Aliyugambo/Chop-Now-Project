const fs = require('fs/promises');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

// Expo Modules Core uses the Worklets C++ API introduced in version 0.14.0.
const compileDefinition = [
  'target_compile_definitions(',
  '  expo-modules-worklets',
  '  PRIVATE',
  '  "WORKLETS_STABLE_API_TARGET=\\"0.14.0\\""',
  ')',
].join('\n');

module.exports = function withWorkletsStableApi(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const cmakePath = path.join(
        modConfig.modRequest.projectRoot,
        'node_modules',
        'expo-modules-core',
        'android',
        'cmake',
        'worklets.cmake',
      );
      const cmake = await fs.readFile(cmakePath, 'utf8');
      if (cmake.includes('WORKLETS_STABLE_API_TARGET')) return modConfig;

      const anchor = 'use_expo_pch(expo-modules-worklets)';
      if (!cmake.includes(anchor)) {
        throw new Error(`Could not find the Worklets CMake insertion point in ${cmakePath}`);
      }

      await fs.writeFile(cmakePath, cmake.replace(anchor, `${anchor}\n\n${compileDefinition}`));
      return modConfig;
    },
  ]);
};
