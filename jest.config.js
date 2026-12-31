module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  // These packages ship untranspiled code that Jest cannot read as is.
  transformIgnorePatterns: [
    'node_modules/(?!((@react-native|react-native|@react-navigation)[^/]*|@react-native-community)/)',
  ],
};
