module.exports = {
  default: {
    require: [
      'test/blackbox/support/CustomUserWorld.js',
      'test/blackbox/support/hooks.ts',
      'test/blackbox/step-definitions/**/*.steps.ts'
    ],
    requireModule: [
      'ts-node/register'
    ],
    format: [
      'progress-bar',
      'json:test/blackbox/reports/cucumber-report.json',
      'html:test/blackbox/reports/cucumber-report.html'
    ],
    paths: [
      'test/blackbox/features/**/*.feature'
    ]
  }
};