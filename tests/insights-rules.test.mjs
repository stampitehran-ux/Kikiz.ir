import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveInsights,insightCoverage,validateInsightRanking} from '../src/lib/insights.ts';
const input=()=>({period:30,analytics:null,followup:null,search:null,traffic:null});
const analytics=(current,previous,missing=0)=>({days:30,start_day:'2026-01-01',end_exclusive:'2026-01-31',as_of:'2026-01-31T12:00:00Z',content:[{kind:'projects',published:5,missing_seo:missing}],submissions:[{kind:'collaboration',total:current,previous_total:previous}],daily:[]});
const followup=(received,contacted)=>({days:30,start_day:'2025-12-25',end_exclusive:'2026-01-24',observation_days:7,records:[{kind:'recruitment',received,contacted_within_7d:contacted}]});
const search=(currentClicks=1,previousClicks=5,impressions=20)=>({days:30,start_day:'2025-12-25',end_exclusive:'2026-01-24',source:'manager_import',timezone:'America/Los_Angeles',imported_at:'2026-01-25T12:00:00Z',records:Array.from({length:14},(_,i)=>({day:new Date(Date.UTC(2026,0,10+i)).toISOString().slice(0,10),clicks:i<7?previousClicks:currentClicks,impressions}))});
test('unavailable or stale input creates no evidence; explicit coverage remains unknown',()=>{
 assert.deepEqual(deriveInsights(input()),[]);
 assert.deepEqual(insightCoverage(input()),{analytics:false,followup:false,search:null,traffic:null});
 assert.deepEqual(deriveInsights({...input(),period:7,analytics:analytics(5,20,1),followup:followup(10,2),search:search()}),[]);
 assert.deepEqual(insightCoverage({...input(),traffic:{days:30,recorded_days:0}}),{analytics:false,followup:false,search:null,traffic:0});
});
test('metadata and equal complete intake periods show concrete facts; small baseline suppressed',()=>{
 const rows=deriveInsights({...input(),analytics:analytics(10,20,2)});
 assert.deepEqual(rows.map(x=>x.code),['missing_metadata','intake_change']);
 assert.equal(rows[0].missing,2);assert.equal(rows[0].published,5);assert.equal(rows[1].previous,20);assert.equal(rows[1].current,10);
 assert.deepEqual(rows[1].previousWindow,{start:'2025-12-02',end:'2026-01-01',timezone:'Asia/Tehran'});
 assert.deepEqual(deriveInsights({...input(),analytics:analytics(10,0)}),[]);
 assert.deepEqual(deriveInsights({...input(),analytics:analytics(9,12)}),[]);
});
test('mature followup threshold does not treat zero or small denominator as a warning',()=>{
 assert.deepEqual(deriveInsights({...input(),followup:followup(0,0)}),[]);
 assert.deepEqual(deriveInsights({...input(),followup:followup(9,0)}),[]);
 assert.deepEqual(deriveInsights({...input(),followup:followup(10,7)}),[]);
 const [item]=deriveInsights({...input(),followup:followup(10,6)});
 assert.deepEqual([item.code,item.received,item.contacted],['followup_review',10,6]);assert.equal(item.window.end,'2026-01-24');
});
test('search CTR comparison requires 14 distinct complete PT dates and sufficient impressions',()=>{
 const s=search(),[item]=deriveInsights({...input(),search:s});
 assert.deepEqual([item.code,item.previousClicks,item.previousImpressions,item.currentClicks,item.currentImpressions],['search_ctr_drop',35,140,7,140]);
 assert.deepEqual(item.window,{start:'2026-01-17',end:'2026-01-24',timezone:'America/Los_Angeles'});
 assert.deepEqual(deriveInsights({...input(),search:{...s,records:s.records.slice(1)}}),[]);
 assert.deepEqual(deriveInsights({...input(),search:search(1,5,10)}),[]);
 assert.deepEqual(deriveInsights({...input(),search:search(4,4)}),[]);
});
test('future ranking contract permits only complete unique ordering of existing evidence IDs, no prose or invented facts',()=>{
 const rows=deriveInsights({...input(),analytics:analytics(10,20,2),followup:followup(10,6),search:search()});const ids=rows.map(x=>x.id);
 assert.deepEqual(validateInsightRanking({ordered_ids:[...ids].reverse()},rows),{ordered_ids:[...ids].reverse()});
 for(const bad of [{ordered_ids:ids,explanation:'made up facts'},{ordered_ids:['fiction',...ids.slice(1)]},{ordered_ids:[ids[0],...ids.slice(0,-1)]},{ordered_ids:ids.slice(1)},null])assert.throws(()=>validateInsightRanking(bad,rows));
});
