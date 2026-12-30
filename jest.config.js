/**
 * @see https://jestjs.io/docs/configuration
 * @type {import("jest").Config}
 */
module.exports = {
  // jsdom without Node.js Fetch/Web Streams globals breaks MSW v2 (see https://mswjs.io/docs/runbook)
  testEnvironment: 'jest-fixed-jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/shared/lib/test/setup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  transform: {
    '^.+\\.(ts|tsx|js|jsx|mjs)$': [
      'babel-jest',
      {
        presets: ['@babel/preset-env', ['@babel/preset-react', { runtime: 'automatic' }], '@babel/preset-typescript'],
      },
    ],
  },
  // ESM-only packages pulled in by msw v2 and Orval MSW mocks
  transformIgnorePatterns: [
    '/node_modules/(?!(until-async|rettime|@open-draft/deferred-promise|@mswjs/interceptors|outvariant|strict-event-emitter|@faker-js/faker)/)',
  ],
  globals: {
    __API_URL__: 'http://api.test/api',
  },
  moduleNameMapper: {
    '^~app/(.*)$': '<rootDir>/src/app/$1',
    '^~pages/(.*)$': '<rootDir>/src/pages/$1',
    '^~shared/(.*)$': '<rootDir>/src/shared/$1',
    '\\.module\\.css$': 'identity-obj-proxy',
    '\\.svg$': '<rootDir>/src/shared/lib/test/__mocks__/svgMock.js',
  },
  testMatch: ['<rootDir>/src/**/*.{spec,test}.{ts,tsx,js,jsx}'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/shared/api/generated/**',
    '!src/shared/lib/test/**',
  ],
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'lcov'],
};
