import { describe, expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';
import { ecommerceScript } from '../src/lib/ecommerce-model';

const project = runInNewContext(ecommerceScript + '\necommerceProjection') as (input: number[]) => {
 steps: number[]; abandoned: number; reachable: number; recovered: number; total: number; values: number[];
};
describe('Ecommerce business case', () => {
 test('matches the illustrative base and quantifies unanswered opportunities', () => {
  const p=project([10000,80,2,70,50,60,40,50,0]);
  expect(p.steps).toEqual([10000,7000,3500,2100,840]);
  expect(p.total).toBe(840);
  expect(p.values).toEqual([840,8.4,67200,360,6000,0]);
 });
 test('Engage recovers only from checkout abandonment', () => {
  const p=project([10000,80,2,70,50,60,40,50,30]);
  expect(p.abandoned).toBe(1260);
  expect(p.reachable).toBe(630);
  expect(p.recovered).toBe(189);
  expect(p.total).toBe(1029);
  expect(p.values[2]).toBe(82320);
 });
 test('does not double-count or exceed checkouts at extreme rates', () => {
  for(const purchase of [0,1,20,50,99,100]) for(const eligible of [0,50,100]) for(const recovery of [0,50,100]){
   const p=project([17,80,2,100,100,100,purchase,eligible,recovery]);
   expect(p.total).toBeLessThanOrEqual(p.steps[3]);
   expect(p.recovered).toBeLessThanOrEqual(p.abandoned);
   expect(p.total).toBe(p.steps[4]+p.recovered);
  }
 });
 test('zero attention yields zero actual sales and a finite opportunity estimate', () => {
  const p=project([10000,80,2,0,50,60,40,50,30]);
  expect(p.total).toBe(0);
  expect(p.values.every(Number.isFinite)).toBe(true);
 });
});

const impact = runInNewContext(ecommerceScript + '\necommerceImpact') as (base:number[],rates:number[]) => {
 contributions:number[];additional:number;incremental:number;
};
const roi = runInNewContext(ecommerceScript + '\necommerceRoi') as (additional:number,ticket:number,margin:number,investment:number) => {
 profit:number;net:number;roi:number|null;breakEven:number|null;
}|null;
describe('Ecommerce commercial impact', () => {
 const base=[10000,80,2,70,50,60,40,50,0];
 test('isolates direct uplift and recovered purchases without counting a sale twice', () => {
  expect(impact(base,[90,50,60,40,50,30])).toEqual({contributions:[240,0,0,0,243],additional:483,incremental:38640});
 });
 test('handles existing recovery, declines and unchanged settings with exact reconciliation', () => {
  const baseline=[17,80,2,70,50,60,40,50,30];
  for(const a of [0,40,70,100]) for(const b of [0,50,100]) for(const c of [0,60,100]) for(const d of [0,40,100]) for(const e of [0,50,100]) for(const f of [0,30,100]){
   const rates=[a,b,c,d,e,f];const result=impact(baseline,rates);
   expect(result.contributions.reduce((x,y)=>x+y,0)).toBe(result.additional);
   expect(result.incremental).toBe((project([...baseline.slice(0,3),...rates]).total-project(baseline).total)*80);
  }
  expect(impact(baseline,baseline.slice(3))).toEqual({contributions:[0,0,0,0,0],additional:0,incremental:0});
 });
 test('ROI uses contribution margin, covers monthly investment and never divides by zero', () => {
  expect(roi(483,80,30,500)).toEqual({profit:11592,net:11092,roi:2218.4,breakEven:21});
  expect(roi(-2,80,30,500)?.net).toBe(-548);
  expect(roi(-2,80,30,500)?.roi).toBeCloseTo(-109.6);
  expect(roi(-2,80,30,500)?.breakEven).toBe(21);
  expect(roi(1,80,0,500)).toEqual({profit:0,net:-500,roi:-100,breakEven:null});
  expect(roi(1,80,30,0)).toEqual({profit:24,net:24,roi:null,breakEven:0});
  expect(roi(1,80,NaN,500)).toBeNull();expect(roi(1,80,101,500)).toBeNull();expect(roi(1,80,30,-1)).toBeNull();
 });
});
