import config from './playwright.config.mjs';
export default {...config,testIgnore:[],testMatch:'**/submissions-enabled.spec.mjs',outputDir:'test-results/submissions-enabled'};
