const rnPreset = require('@react-native/jest-preset/jest-preset');

module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['**/__tests__/**/*.test.{js,jsx}'],
  transform: {
    ...rnPreset.transform,
    '^.+\\.(js|jsx|ts|tsx)$': rnPreset.transform['^.+\\.(js|ts|tsx)$'],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-screens|react-native-safe-area-context|@react-native-community/netinfo)/)',
  ],
};
