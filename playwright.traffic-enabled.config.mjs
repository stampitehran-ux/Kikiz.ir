import config from './playwright.config.mjs'
export default {...config,testIgnore:[],testMatch:'**/traffic-enabled.spec.mjs',outputDir:'test-results/traffic-enabled'}
