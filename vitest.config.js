const path = require('node:path');

module.exports = {
  resolve: {
    alias: {static: path.resolve(__dirname, 'static')},
  },
  test: {
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
    },
  },
};
