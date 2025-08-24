import { Status } from "allure-js-commons";
import * as os from "node:os";
import * as process from "node:process";

export default {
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
    'html:test/blackbox/reports/cucumber-report.html',
    'allure-cucumberjs/reporter'
  ],
  formatOptions: {
    resultsDir: "allure-results",
    labels: [
      {
        pattern: [/@epic:(.*)/],
        name: "epic",
      },
      {
        pattern: [/@severity:(.*)/],
        name: "severity",
      },
    ],
    links: {
      issue: {
        pattern: [/@issue:(.*)/],
        urlTemplate: "https://issues.lebonplan.com/%s",
        nameTemplate: "ISSUE %s",
      },
      tms: {
        pattern: [/@tms:(.*)/],
        urlTemplate: "https://tms.lebonplan.com/%s",
      },
      jira: {
        pattern: [/@jira:(.*)/],
        urlTemplate: (v) => `https://jira.lebonplan.com/browse/${v}`,
      },
    },
    categories: [
      {
        name: "foo",
        messageRegex: "bar",
        traceRegex: "baz",
        matchedStatuses: [Status.FAILED, Status.BROKEN],
      },
    ],
    environmentInfo: {
      os_platform: os.platform(),
      os_release: os.release(),
      os_version: os.version?.(), // .version() only if available in your Node version
      node_version: process.version,
    },
  },
  paths: [
    'test/blackbox/features/**/*.feature'
  ],
  timeout: 30000,
  worldParameters: {
    timeout: 30000
  }
};
