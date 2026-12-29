import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../../wallet-share.js',import.meta.url),'utf8');
const link='https://hub.test/billetera-meta/?w='+'a'.repeat(64);
const context={country:'CL',wallet:'no_recurrente',conversations:2000};
function mount(denied=false) {
 const nodes=new Map<string,any>();
 const calls:{route:string,body?:any}[]=[];
 const copies:string[]=[];
 const node=()=>({innerHTML:'',textContent:'',value:'',hidden:false,disabled:false,children:[] as any[],classList:{toggle(){}},setAttribute(){},focus(){},select(){this.selected=true;},selected:false,appendChild(el:any){this.children.push(el);},replaceChildren(){this.children=[];},addEventListener(){},showModal(){},querySelector(sel:string){if(!nodes.has(sel))nodes.set(sel,node());return nodes.get(sel);},querySelectorAll(){return [];}}); 
 const dialog=node();
 const scope={window:{} as any,document:{createElement:(tag:string)=>tag==='dialog'?dialog:node(),getElementById:()=>null,head:node(),body:node(),activeElement:null},crypto:{randomUUID:()=>crypto.randomUUID()},navigator:{clipboard:{writeText:async(value:string)=>{if(denied)throw Error('denied');copies.push(value);}}},URL,AbortController,setTimeout:(fn:()=>Promise<void>)=>{pending=fn;return 1;},clearTimeout(){},fetch:async(route:string,init:any)=>{calls.push({route,body:init.body?JSON.parse(init.body):undefined});return{ok:true,json:async()=>route.includes('/deals?')?{deals:[{id:'123',name:'Demo'}]}:{url:link}};}};
 let pending:()=>Promise<void>;
 vm.runInNewContext(source,scope);
 scope.window.openWalletShare(context);
 const get=(id:string)=>dialog.querySelector('#'+id);
 return {get,dialog,calls,copies,async select(){get('walletDealSearch').value='Demo';get('walletDealSearch').oninput();await pending();get('walletDealResults').children[0].onclick();},async submit(){await get('walletShareForm').onsubmit({preventDefault(){}});}};
}
test('wallet link can be generated and copied with a deal only, without loading contacts or entering an email',async()=>{
 const app=mount();
 expect(app.dialog.innerHTML).not.toContain('walletEmailTo');
 expect(app.get('walletGenerate').disabled).toBe(true);
 await app.submit();expect(app.calls).toHaveLength(0);
 await app.select();expect(app.get('walletGenerate').disabled).toBe(false);
 await app.submit();
 expect(app.calls.map(c=>c.route)).toEqual(['/api/hub/wallet/deals?q=Demo','/api/hub/wallet/create']);
 expect(app.calls[1]?.body).toMatchObject({dealId:'123',context});
 expect(app.copies).toEqual([link]);
 expect(app.get('walletGeneratedLink').value).toBe(link);
 expect(app.get('walletCopyLink').hidden).toBe(false);
 expect(new URL(app.get('walletPreviewLink').href).searchParams.get('preview')).toBe('1');
 await app.submit();expect(app.calls).toHaveLength(2);
 await app.get('walletCopyLink').onclick();expect(app.copies).toEqual([link,link]);
});
test('clipboard refusal keeps the exact generated URL selected and offers manual copying',async()=>{
 const app=mount(true);await app.select();await app.submit();
 expect(app.get('walletGeneratedLink').value).toBe(link);
 expect(app.get('walletGeneratedLink').selected).toBe(true);
 expect(app.get('walletCopyLink').hidden).toBe(false);
 expect(app.get('walletShareStatus').textContent).toContain('Enlace listo');
 expect(app.calls).toHaveLength(2);
});
