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
