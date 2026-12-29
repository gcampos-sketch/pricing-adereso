import { expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Script, runInNewContext } from 'node:vm';
import { walletDocument, walletSources, createWalletPublicGateway } from '../src/lib/wallet-public';
const root=resolve(import.meta.dir,'../..'),origin='https://hub.example.test';
const read=(path:string)=>readFile(resolve(root,path));
const hub=await readFile(resolve(root,'index.html'),'utf8'),standalone=await readFile(resolve(root,'wallet-standalone.js'),'utf8');
test('wallet export publishes only the wallet with its exact shared source formulas',()=>{
 const page=walletDocument(hub,standalone);expect(page).toContain('id="waArea"');expect(page).toContain('Estima tu consumo de WhatsApp');expect(page).toContain('id="waWal">+${feePct}%');expect(page).toContain('Estimación de mensajes, plantillas y minutos');expect(page).toContain('<div class="wa-calc open">');expect(page).not.toContain('data-wa-calc');expect(page).not.toContain('Total a recargar');expect(page).not.toContain('7 días para recargar');expect(page).not.toContain('¿Cómo funciona la billetera?');expect(page).toContain('Al cierre del período se factura el consumo real.');expect(page).not.toContain('data-wa-wallet');expect(page).not.toContain('data-wa-fee');
 for(const marker of ['id="homeGrid"','id="s1"','id="roiArea"','id="s5"','id="s7"','id="ppTpl"','const BAG=','const SETUP=','DASHBOARD_SALES_URL','/hub-content/wallet-share.js','/api/hub/wallet/'])expect(page).not.toContain(marker);
 expect(()=>new Script(page.match(/<script>([\s\S]*?)<\/script>/)![1]!)).not.toThrow();
 const s=walletSources(hub),functions=s.rates+s.formulas+s.calculator;
 const calc=(existing:boolean,service:number,wallet:string,fee:number|null)=>runInNewContext(functions+'\nJSON.stringify({base:metaBase(),total:metaEst(),range:svRange()})',{state:{existing,whatsapp:true,engage:true,out:{whatsapp:true,wacall:true},wa:{country:'CL',wallet,fee,service,marketing:100,utility:0,authentication:0,minutes:0,svPer:4,svConvs:2000}},roiVolume:()=>2000});
 for(const existing of [false,true])for(const wallet of ['no_recurrente','recurrente'])for(const fee of [null,0,12,20]){const result=JSON.parse(calc(existing,10000,wallet,fee));expect(result.base).toBeCloseTo(188.89);expect(result.total).toBeCloseTo(207.779);expect(result.range.mid).toBe(8000);}
});
test('missing or duplicate markers fail closed; query strings cannot expose other Hub files',async()=>{
 expect(()=>walletDocument(hub.replace('function walletManual()','function other()'),standalone)).toThrow();
 expect(()=>walletDocument(hub+'function waService()',standalone)).toThrow();
 const gateway=createWalletPublicGateway(read);
 for(const path of ['', 'brand-system.css','logoadereso.webp'])expect((await gateway(new Request(origin+'/billetera-meta/'+path)))?.status).toBe(200);
 const result=await gateway(new Request(origin+'/billetera-meta/?vista=pricing&template=index.html'));
 expect(await result?.text()).toBe(walletDocument(hub,standalone));expect(result?.headers.get('set-cookie')).toBeNull();
 for(const path of ['index.html','wallet-share.js','wallet-standalone.js','.env','academy/index.html','%2e%2e%2findex.html'])expect((await gateway(new Request(origin+'/billetera-meta/'+path)))?.status).toBe(404);
 expect((await gateway(new Request(origin+'/billetera-meta/',{method:'POST'})))?.status).toBe(405);
 expect(await gateway(new Request(origin+'/hub-content/index.html'))).toBeNull();
 expect((await gateway(new Request(origin+'/billetera-meta?w=test')))?.headers.get('location')).toBe('/billetera-meta/?w=test');
});
test('query input is numeric/enum allowlisted and cannot become private state or markup',()=>{
 const state=JSON.parse(runInNewContext(standalone+'\nJSON.stringify(state)',{URLSearchParams,location:{search:'?c='+encodeURIComponent(JSON.stringify({country:'<script>',existing:true,conversations:-1,fee:200,amount:Infinity,quantities:{service:1000,email:'private'},email:'private',access_token:'forged'}))},window:{matchMedia:()=>({matches:false})}}));
 expect(state.wa.country).toBe('CL');expect(state.wa.wallet).toBe('no_recurrente');expect(state.wa.fee).toBe(10);expect(state.wa.service).toBe(1000);expect(state.wa.email).toBeUndefined();expect(state.email).toBeUndefined();expect(state.access_token).toBeUndefined();
});
test('the sharing controller is private and appears once in the Hub head',()=>{
 const script='<script src="/hub-content/wallet-share.js" defer></script>';
 expect(hub.slice(0,hub.indexOf('</head>'))).toContain(script);expect(hub.split(script)).toHaveLength(2);expect(hub).toContain('data-wallet-share');
});

test('wallet scripts are included in the private deployment package and excluded from Pages',async()=>{
 const ignore=await readFile(resolve(root,'.dockerignore'),'utf8'),docker=await readFile(resolve(root,'dashboard-sales/Dockerfile'),'utf8'),pages=await readFile(resolve(root,'_config.yml'),'utf8');
 for(const asset of ['wallet-share.js','wallet-standalone.js']){expect(ignore.split('\n')).toContain('!'+asset);expect(docker).toContain(asset);expect(pages).toContain('  - "'+asset+'"');}
});


test('shared legacy estimates recalculate at the current fee while manual amounts remain intact',()=>{
 const initial=(manual:boolean)=>JSON.parse(runInNewContext(standalone+'\nJSON.stringify(state)',{URLSearchParams,location:{search:'?c='+encodeURIComponent(JSON.stringify({wallet:'recurrente',fee:12,amount:500,manual,quantities:{marketing:100}}))},window:{matchMedia:()=>({matches:false})}}));
 expect(initial(false).wa).toMatchObject({wallet:'no_recurrente',fee:10,amount:0,amountSource:'estimate'});
 expect(initial(true).wa).toMatchObject({wallet:'no_recurrente',fee:10,amount:500,amountSource:'manual'});
});
