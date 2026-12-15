import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../smart-color-picker.html',import.meta.url),'utf8');
function fixture(){
 const sent=[],parent={postMessage:(data,origin)=>sent.push({data,origin})};let receive;
 const S={grad:{type:'linear',angle:90,stops:[],activeStop:0}};
 const node={classList:{add(){},contains(){return false;},toggle(){}},setAttribute(){}};
 const context=vm.createContext({window:{parent,addEventListener:(type,fn)=>receive=fn},isAllowed:o=>o==='https://content.caddeltai.com',S,
  $:()=>node,clamp:(n,min,max)=>Math.min(max,Math.max(min,n)),hex2rgb:hex=>/^#[a-f\d]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)):null,rgb2hsv:(...rgb)=>rgb,
  localStorage:{setItem(){}},fullUpdate(){},renderGradient(){},emitColor(){},updateTypeButtons(){},updateAngleBar(){}});
 const begin=source.indexOf('        function applyInspectedGradient(data) {'),end=source.indexOf('        function setDirectGradientInfo',begin);
 vm.runInContext(source.slice(begin,end),context);
 const listener=source.indexOf('        window.addEventListener("message", (e) => {',source.indexOf('/* WidgetBridge */'));
 vm.runInContext(source.slice(listener,source.indexOf('        function apiSet',listener)),context);
 return {S,sent,send:(data,origin='https://content.caddeltai.com',sender=parent)=>receive({source:sender,origin,data:{type:'smart-widget',action:'scp:setGradient',data}})};
}
const gradient={requestId:'restore-1',open:true,type:'radial',angle:70,stops:[{pos:0,hex:'#123456',a:.2},{pos:40,hex:'#abcdef',a:.5},{pos:100,hex:'#ff00ee',a:1}]};
test('real bridge restores all stops then acknowledges exact origin and request ID',()=>{
 const f=fixture();f.send(gradient);assert.equal(f.S.grad.stops.length,3);assert.equal(f.S.grad.type,'radial');assert.equal(f.S.grad.stops[1].a,.5);
 assert.equal(f.sent[0].origin,'https://content.caddeltai.com');assert.equal(f.sent[0].data.data.requestId,'restore-1');assert.equal(f.sent[0].data.data.ok,true);
});
test('invalid gradient is rejected without partial replacement',()=>{
 const f=fixture();f.send(gradient);const before=JSON.stringify(f.S);f.send({...gradient,stops:[{pos:0,hex:'not-a-color'},{pos:100,hex:'#ffffff'}]});
 assert.equal(JSON.stringify(f.S),before);assert.equal(f.sent.at(-1).data.data.ok,false);
});
test('same origin spoofed source and foreign origin cannot restore',()=>{
 const f=fixture();f.send(gradient,'https://content.caddeltai.com',{});f.send(gradient,'https://attacker.example');assert.equal(f.sent.length,0);assert.equal(f.S.grad.stops.length,0);
});
