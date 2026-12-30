/** @type {import('dependency-cruiser').IConfiguration} */

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'shared-is-lowest-layer',
      comment: 'src/shared must not depend on src/pages or src/app',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(pages|app)/' },
    },
    {
      name: 'pages-do-not-import-app',
      comment: 'src/app composes pages, not the other way around',
      severity: 'error',
      from: { path: '^src/pages/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'pages-are-isolated',
      comment: 'A page slice must not import another page slice; promote shared code to src/shared',
      severity: 'error',
      from: { path: '^src/pages/([^/]+)/' },
      to: { path: '^src/pages/', pathNot: '^src/pages/$1/' },
    },
  ],

  options: {
    includeOnly: ['^src'],

    exclude: {
      path: [
        'node_modules',

        '\\.test\\.tsx?$',
        '\\.spec\\.tsx?$',
        '\\.stories\\.tsx?$',
        '\\.d\\.ts$',

        '\\.module\\.css$',
        '\\.msw\\.ts$',
        '\\.zod\\.ts$',

        'shared/lib/test',
      ],
    },

    doNotFollow: {
      path: ['node_modules'],
    },

    tsConfig: {
      fileName: 'tsconfig.json',
    },

    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
