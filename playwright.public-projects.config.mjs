import config from './playwright.config.mjs';
export default {...config,testIgnore:[],testMatch:['**/projects-public.spec.mjs','**/seo-public.spec.mjs'],outputDir:'test-results/public-projects'};
