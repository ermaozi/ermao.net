<script setup>
import { onMounted, ref } from 'vue'

const props = defineProps({
  kind: { type: String, required: true },
})
const root = ref(null)
onMounted(() => {
  const host = root.value
  if (!host) return
  if (props.kind === 'rsa') {
    initRsa(host)
  } else if (props.kind === 'ml-kem') {
    initMlKem(host)
  }
})
function initRsa(host) {
(()=>{
const q=x=>host.querySelector('#rsa-'+x), primes=[17,19,23,29], e=5, max=256;
const utf=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const pow=(a,b,n)=>{let r=1;a%=n;while(b){if(b%2)r=r*a%n;b=Math.floor(b/2);a=a*a%n;}return r;};
function pair(p,q){const n=p*q,phi=(p-1)*(q-1);let d=1;while(e*d%phi!==1)d++;return {n,phi,d};}
const known=new Map();primes.forEach((p,i)=>primes.slice(i+1).forEach(k=>{const a=pair(p,k);known.set(a.n,a);}));
let generated=null;
function readKey(field){const m=field.value.trim().match(/^(\d{1,3})\s*[,，]\s*(\d{1,3})$/);if(!m)throw Error('请按示例用逗号隔开两个数字。');return [+m[1],+m[2]];}
function hideEnc(){q('enc-out').hidden=true;q('cipher').value='';q('enc-status').textContent='';}
function hideDec(){q('dec-out').hidden=true;q('recovered').textContent='';q('dec-status').textContent='';}
['p','q'].forEach(k=>q(k).onchange=()=>{generated=null;q('share').disabled=true;q('key-work').textContent='质数已改，点「生成密钥」重新计算。';});
q('gen').onclick=()=>{const p=+q('p').value,r=+q('q').value;if(p===r){q('key-work').textContent='请选两个不同的质数。';return;}
generated=pair(p,r);const {n,phi,d}=generated;
q('key-work').textContent='先算 n = '+p+' × '+r+' = '+n+'；再算（'+p+' − 1）×（'+r+' − 1）= '+phi+'。取公开指数 5，找一个私有指数 '+d+'，使 5 × '+d+' 除以 '+phi+' 的余数为 1。公钥是 '+n+',5；老陈保留的私钥是 '+n+','+d+'。';q('share').disabled=false;};
q('share').onclick=()=>{if(!generated)return;q('pub').value=generated.n+',5';hideEnc();q('enc-status').textContent='已收到公钥；私钥没有填到发送方这边。';};
['pub','text'].forEach(x=>q(x).oninput=hideEnc);['priv','cipher-in'].forEach(x=>q(x).oninput=hideDec);
q('encrypt').onclick=()=>{hideEnc();try{const [n,k]=readKey(q('pub')),plain=utf.encode(q('text').value);
if(!known.has(n)||k!==e)throw Error('请填本实验上方生成的公钥。');
if(!plain.length||plain.length>max)throw Error('请填写 1 至 256 字节的文本。');
const codes=Array.from(plain,x=>pow(x,k,n));q('cipher').value='RSADEMO1.'+n+'.'+codes.join('-');
q('enc-work').textContent='第一字节是 '+plain[0]+'：计算 '+plain[0]+' 的 '+k+' 次方，再除以 '+n+' 取余，得到 '+codes[0]+'。其余 '+(plain.length-1)+' 个字节用同样的方法。';
q('enc-out').hidden=false;q('enc-status').textContent='已生成可复制的演示密文。';}catch(err){q('enc-status').textContent=err.message;}};
q('copy').onclick=async()=>{try{await navigator.clipboard.writeText(q('cipher').value);q('enc-status').textContent='密文已复制。';}catch{q('cipher').focus();q('cipher').select();q('enc-status').textContent='密文已选中，可按 Ctrl+C 复制。';}};
q('send').onclick=()=>{q('cipher-in').value=q('cipher').value;hideDec();q('dec-status').textContent='已收到密文；解密时仍要输入原来的私钥。';q('decrypt').focus();};
q('decrypt').onclick=()=>{hideDec();try{
const m=q('cipher-in').value.trim().match(/^RSADEMO1\.(\d{3})\.(\d{1,3}(?:-\d{1,3}){0,255})$/);
if(!m)throw Error('请粘贴以 RSADEMO1. 开头的完整密文。');const n=+m[1],codes=m[2].split('-').map(Number),[privN,d]=readKey(q('priv'));if(privN!==n||known.get(n)?.d!==d)throw Error('私钥不匹配，请用生成这组公钥时的私钥。');
if(codes.some(v=>v>=n))throw Error('密文中的数字超出范围。');const plain=codes.map(v=>pow(v,d,n));if(plain.some(v=>v>255))throw Error('密文无法还原成字节。');
q('recovered').textContent=decoder.decode(Uint8Array.from(plain));q('dec-work').textContent='第一项 '+codes[0]+'：计算 '+codes[0]+' 的 '+d+' 次方，再除以 '+n+' 取余，恢复成 '+plain[0]+'。把解出的字节按 UTF-8 拼回文字。';q('dec-out').hidden=false;q('dec-status').textContent='已还原原文。';}catch(err){q('dec-status').textContent=err.message;}};
q('controls').hidden=false;
})();
}
function initMlKem(host) {
(()=>{
const id=x=>host.querySelector('#'+x);
const prefix='PQCDEMO2.',legacy='PQCDEMO1.',max=256, UTF8=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const byteBits=n=>n.toString(2).padStart(8,'0'), choose=n=>Math.abs(n)<Math.abs(n-50)?0:1;
const msg=id('plaintext'),out=id('cipher-out'),input=id('cipher-in'),es=id('enc-status'),ds=id('dec-status');
const publicField=id('pubkey'),privateField=id('privkey');
function parsePrivate(field=privateField){
const n=field.value.trim();if(!/^[1-8]$/.test(n))throw Error('私钥填 1 至 8 的整数。');return Number(n);}
function validPublic(a,b){
return Number.isInteger(a)&&a>=2&&a<=12&&Number.isInteger(b)&&b>=a+1&&b<=8*a+1&&(b-1)%a===0;}
function parsePublic(){
const m=publicField.value.trim().match(/^(\d{1,2})\s*[,，]\s*(\d{1,2})$/);
if(!m||!validPublic(+m[1],+m[2]))throw Error('公钥格式或数值不对，例如 3,13。也可点「从私钥生成公钥」。');
return {a:+m[1],b:+m[2]};}
function toArmor(bytes,tag=prefix){let s='';for(const x of bytes)s+=String.fromCharCode(x);return tag+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function fromArmor(text){
const v=text.replace(/\s+/g,'');const tag=v.startsWith(prefix)?prefix:v.startsWith(legacy)?legacy:null;
if(!tag)throw Error('请粘贴以 PQCDEMO2. 或 PQCDEMO1. 开头的完整演示密文。');
const body=v.slice(tag.length);
if(!/^[A-Za-z0-9_-]{1,5464}$/.test(body)||body.length%4===1)throw Error('密文格式不对，或没有复制完整。');
const raw=atob(body.replace(/-/g,'+').replace(/_/g,'/')),all=Uint8Array.from(raw,c=>c.charCodeAt(0));
const isNew=tag===prefix,a=isNew?all[0]:3,b=isNew?all[1]:13,bytes=isNew?all.slice(2):all;
if(!validPublic(a,b)||!bytes.length||bytes.length>max*16||bytes.length%16||toArmor(all,tag)!==v)throw Error('密文长度或公钥信息不对，请重新复制。');
const u=2*a+1,lo=2*b+3,hi=lo+50;
for(let i=0;i<bytes.length;i+=2)if(bytes[i]!==u||(bytes[i+1]!==lo&&bytes[i+1]!==hi))throw Error('密文中的数字对不符合这个演示，请重新复制。');
return {a,b,bytes};}
const byteCount=()=>UTF8.encode(msg.value).length;
function refresh(){const n=byteCount();id('size').textContent=n+' / '+max+' 字节';id('encrypt').disabled=!n||n>max;es.textContent=n>max?'文字太长，请缩短一点。':'';}
function addRows(target,plain,wire,reverse){
const nodes=document.createDocumentFragment();
for(let i=0;i<plain.length;i++){const row=document.createElement('tr'),a=document.createElement('td'),b=document.createElement('td'),one=reverse?b:a,two=reverse?a:b;
const n=document.createElement('span'),bits=document.createElement('code');n.className='byte-index';n.textContent='第 '+(i+1)+' 字节';bits.textContent=byteBits(plain[i]);one.append(n,bits);
two.className='pairs';for(let j=0;j<8;j++){const k=i*16+j*2,code=document.createElement('code');code.textContent='('+wire[k]+', '+wire[k+1]+')';two.append(code);}
row.append(a,b);nodes.append(row);}
id(target).replaceChildren(nodes);}
function clearDec(){id('dec-report').hidden=true;id('recovered').textContent='';id('dec-bytes').replaceChildren();ds.textContent='';}
function clearEnc(){out.value='';id('enc-report').hidden=true;id('enc-bytes').replaceChildren();refresh();}
msg.addEventListener('input',clearEnc);publicField.addEventListener('input',clearEnc);
input.addEventListener('input',clearDec);privateField.addEventListener('input',clearDec);
const derivation=id('derive-result'),share=id('share-public');let generatedPublic='';
for(const name of ['derive-a','derive-private'])id(name).addEventListener('input',()=>{
generatedPublic='';share.disabled=true;derivation.textContent='改好数字后，点「生成公钥」查看算式。';});
id('derive').onclick=()=>{generatedPublic='';share.disabled=true;try{
const k=parsePrivate(id('derive-private')), raw=id('derive-a').value.trim();
if(!/^(?:[2-9]|1[0-2])$/.test(raw))throw Error('公开数字 a 填 2 至 12 的整数。');
const a=Number(raw),b=a*k+1;generatedPublic=a+','+b;share.disabled=false;
derivation.textContent='第二项：'+a+' × '+k+' + 1 = '+b+'。公钥是 '+generatedPublic+'，交给小李的是这一对数字，不是私钥。';
share.focus();
}catch(e){derivation.textContent=e.message;}};
share.onclick=()=>{if(!generatedPublic)return;publicField.value=generatedPublic;clearEnc();
es.textContent='已收到老陈的公钥 '+generatedPublic+'。';id('encrypt').focus();};
id('encrypt').onclick=()=>{const text=UTF8.encode(msg.value);if(!text.length||text.length>max)return;
try{const {a,b}=parsePublic(),u=2*a+1,lo=2*b+3;
const bits=Array.from(text).flatMap(n=>Array.from(byteBits(n),Number)), bytes=Uint8Array.from(bits.flatMap(bit=>[u,lo+50*bit]));
out.value=toArmor(Uint8Array.from([a,b,...bytes]));
id('enc-key-summary').textContent='本次公钥 '+a+','+b+'：0 → ('+u+', '+lo+')；1 → ('+u+', '+(lo+50)+')。';
addRows('enc-bytes',text,bytes,false);id('enc-report').hidden=false;es.textContent='密文已生成，可以复制到新页面解密。';
}catch(e){es.textContent=e.message;}};
async function copy(){try{await navigator.clipboard.writeText(out.value);es.textContent='已复制密文。';}catch{out.focus();out.select();es.textContent='已选中密文，按 Ctrl+C 或用系统菜单复制。';}}
id('copy').onclick=copy;
id('transfer').onclick=()=>{input.value=out.value;clearDec();ds.textContent='已收到小李的密文。用老陈原来保留的私钥解密。';id('decrypt').focus();};
id('decrypt').onclick=()=>{clearDec();try{
const {a,b,bytes:wire}=fromArmor(input.value),secret=parsePrivate();
if(a*secret+1!==b)throw Error('这个私钥与密文携带的公钥不匹配。请填写对应的私钥。');
const plain=new Uint8Array(wire.length/16);
const u=2*a+1,lo=2*b+3,n=lo-u*secret;
id('dec-key-summary').textContent='用私钥 '+secret+'：('+u+', '+lo+') 解得 '+n+'，读 0；('+u+', '+(lo+50)+') 解得 '+(n+50)+'，读 1。';
for(let i=0;i<plain.length;i++)for(let j=0;j<8;j++){const k=i*16+j*2;plain[i]=(plain[i]<<1)|choose(wire[k+1]-wire[k]*secret);}
let value;try{value=decoder.decode(plain);}catch{throw Error('这些数字能读出来，但拼不成有效的 UTF-8 文字。');}
addRows('dec-bytes',plain,wire,true);
id('recovered').textContent=value;id('dec-report').hidden=false;ds.textContent='解密完成。本次只读取上方粘贴的密文。';
}catch(e){ds.textContent=e instanceof Error?e.message:'无法解密。';}};

id('controls').hidden=false;refresh();
})();
}
</script>
<template>
  <div ref="root" class="pqc-experiment">
    <template v-if="kind === 'rsa'">
<section class="demo" id="rsa-demo" aria-labelledby="rsa-title">
<h3 id="rsa-title">实验 1：传统 RSA，公钥和私钥怎么算出来？</h3>
<p>两边沿用老陈和小李。先在这里跑一次 RSA，再到下方的带误差实验里用同一句话比较。</p>
<div id="rsa-controls" hidden>
<section class="demo-card key-step" aria-labelledby="rsa-key-title"><h4 id="rsa-key-title">1. 接收方老陈：生成密钥，再把公钥交给小李</h4>
<div class="key-parameters"><label for="rsa-p">质数 p <select id="rsa-p"><option>17</option><option>19</option><option>23</option><option>29</option></select></label><label for="rsa-q">质数 q <select id="rsa-q"><option>17</option><option selected>19</option><option>23</option><option>29</option></select></label></div>
<div class="actions"><button type="button" id="rsa-gen">生成密钥</button><button type="button" id="rsa-share" class="reset" disabled>把公钥交给小李</button></div>
<div id="rsa-key-work" class="reading" role="status">选两个不同的质数，点「生成密钥」。</div>
</section>
<div class="demo-grid">
<section class="demo-card" aria-labelledby="rsa-enc-title"><h4 id="rsa-enc-title">2. 发送方小李：用公钥加密</h4>
<label for="rsa-pub">公钥（n,e）</label><input class="key-input" type="text" id="rsa-pub" value="323,5" spellcheck="false" autocomplete="off">
<label for="rsa-text">原文</label><textarea id="rsa-text" rows="2" spellcheck="false">ermao.net</textarea>
<div class="actions"><button type="button" id="rsa-encrypt">生成密文</button></div>
<div id="rsa-enc-out" hidden>
<label for="rsa-cipher">可复制的密文</label><textarea id="rsa-cipher" rows="3" readonly spellcheck="false"></textarea>
<div class="actions"><button type="button" id="rsa-copy" class="reset">复制密文</button><button type="button" id="rsa-send" class="reset">把密文发回老陈</button></div>
<p class="formula" id="rsa-enc-work"></p></div><p class="reading" id="rsa-enc-status" role="status"></p>
</section>
<section class="demo-card" aria-labelledby="rsa-dec-title"><h4 id="rsa-dec-title">3. 接收方老陈：用私钥解密</h4>
<label for="rsa-priv">老陈保留的私钥（n,d）</label><input class="key-input" type="text" id="rsa-priv" value="323,173" spellcheck="false" autocomplete="off">
<label for="rsa-cipher-in">收到的密文</label><textarea id="rsa-cipher-in" rows="3" spellcheck="false" maxlength="4096"></textarea>
<div class="actions"><button type="button" id="rsa-decrypt">还原原文</button></div>
<div id="rsa-dec-out" hidden><p class="formula" id="rsa-dec-work"></p><strong>解出的原文</strong><pre class="recovered" id="rsa-recovered"></pre></div><p class="reading" id="rsa-dec-status" role="status"></p>
</section></div>
</div>
<p class="reading">这里只演示 RSA 的核心算式：用小质数、逐字节计算、没有安全填充，不能保护真实数据。生产环境使用经过验证的库和安全填充。<a href="https://www.rfc-editor.org/rfc/rfc8017#section-5.1">RFC 8017：RSA 基本运算</a></p>
</section>
    </template>
    <template v-else>
<section class="demo" aria-labelledby="demo-title">
<h3 id="demo-title">实验 2：用小数字体验 ML-KEM 背后的思路</h3>
<p>老陈是接收方，小李是发送方。老陈先把<strong>公钥</strong>交给小李；小李把<strong>密文</strong>发回老陈。<strong>私钥始终由老陈保留。</strong>公钥和私钥都能改。默认沿用正文的 <code>3,13</code> 和 <code>4</code>；只填演示数字，不要粘贴真实密钥。</p>
<div id="controls" hidden>
<table class="rules"><caption>默认密钥的两种算式</caption>
<thead><tr><th scope="col">原位</th><th scope="col">加密成</th><th scope="col">解密时</th></tr></thead>
<tbody><tr><th scope="row">0</th><td><code>(7, 29)</code></td><td><code>29 − 7 × 4 = 1</code>，靠近 0 → 读成 0</td></tr>
<tr><th scope="row">1</th><td><code>(7, 79)</code></td><td><code>79 − 7 × 4 = 51</code>，靠近 50 → 读成 1</td></tr></tbody></table>
<p class="reading">两行的第一个数都来自 <code>3 × 2 + 1 = 7</code>。第二个数用 <code>13 × 2 + 3</code> 算：发 0 加 0，得 29；发 1 加 50，得 79。</p>
<section class="demo-card key-step" aria-labelledby="key-title">
<h4 id="key-title">1. 接收方老陈：用私钥生成公钥</h4>
<div class="key-parameters">
<label for="derive-a">公开数字 a（2 至 12）<input class="key-input" type="text" id="derive-a" value="3" inputmode="numeric" autocomplete="off"></label>
<label for="derive-private">老陈保留的私钥（1 至 8）<input class="key-input" type="text" id="derive-private" value="4" inputmode="numeric" autocomplete="off"></label></div>
<p class="reading">公钥的第一项是 <code>a</code>，第二项是 <code>a × 私钥 + 1</code>。</p>
<div class="actions"><button type="button" id="derive">生成公钥</button><button type="button" id="share-public" class="reset" disabled>把公钥交给发送方</button></div>
<p class="reading key-derivation" id="derive-result" role="status">默认示例：3 × 4 + 1 = 13，公钥是 3,13。</p>
</section>
<div class="demo-grid">
<section class="demo-card" aria-labelledby="encrypt-title">
<h4 id="encrypt-title">2. 发送方小李：用公钥加密</h4>

<label for="pubkey">加密公钥（两个数字）</label><input class="key-input" type="text" id="pubkey" value="3,13" inputmode="text" spellcheck="false" autocomplete="off" aria-describedby="pub-help">
<p class="reading" id="pub-help">这里填老陈给你的公钥。小李不需要知道私钥。</p>
<label for="plaintext">输入原文</label><textarea id="plaintext" rows="2" aria-describedby="size" spellcheck="false">ermao.net</textarea><p id="size" class="reading"></p>
<div class="actions"><button type="button" id="encrypt">生成密文</button></div>
<div id="enc-report" hidden><p id="enc-key-summary" class="reading"></p>
<label for="cipher-out">可复制的密文</label><textarea id="cipher-out" rows="3" readonly spellcheck="false"></textarea>
<div class="actions"><button type="button" id="copy">复制密文</button><button type="button" id="transfer" class="reset">把密文发给接收方</button></div>
<p class="reading">Base64url 只负责把数字对装进易复制的字符串，实际演算在这之前。</p>
<table class="byte-table"><caption>逐字节看密文</caption><thead><tr><th scope="col">原文字节</th><th scope="col">对应密文数字对</th></tr></thead><tbody id="enc-bytes"></tbody></table>
</div><p id="enc-status" role="status" class="reading"></p>
</section>
<section class="demo-card" aria-labelledby="decrypt-title">
<h4 id="decrypt-title">3. 接收方老陈：用原私钥解密</h4>
<label for="privkey">解密私钥（1 至 8 的整数）</label><input class="key-input" type="text" id="privkey" value="4" inputmode="numeric" spellcheck="false" autocomplete="off">
<p class="reading">填第 1 步中自己保留的私钥，不用向小李索要。</p>
<label for="cipher-in">粘贴小李发来的密文</label><textarea id="cipher-in" rows="3" spellcheck="false" maxlength="8192"></textarea>
<div class="actions"><button type="button" id="decrypt">还原原文</button></div>
<div id="dec-report" hidden><p id="dec-key-summary" class="reading"></p>
<strong>解出的原文</strong><pre id="recovered" class="recovered"></pre>
<table class="byte-table"><caption>逐字节看还原结果</caption><thead><tr><th scope="col">收到的密文数字对</th><th scope="col">解出的字节</th></tr></thead><tbody id="dec-bytes"></tbody></table>
</div><p id="dec-status" role="status" class="reading"></p>
</section>
</div></div>
<noscript><p>开启 JavaScript 后可体验互动。上文的算式不依赖小部件。</p></noscript>
<p class="reading">示例最多 256 字节，输入和密文不上传。真正的 ML-KEM 用来建立共享秘密，不直接按这个方式处理正文。</p>
</section>
    </template>
  </div>
</template>

<style>
.pqc-experiment{--ink:var(--vp-c-text-1);--secondary:var(--vp-c-text-2);--line:var(--vp-c-divider);--panel:var(--vp-c-bg-soft);--accent:var(--vp-c-brand-1);--surface:var(--vp-c-bg);--button:var(--vp-c-brand-1);--button-ink:var(--vp-c-white,#fff);color:var(--ink);min-width:0}.pqc-experiment .demo h3,.pqc-experiment .demo h4{border:0;padding:0;margin:.15em 0 .55em;font-weight:700}.pqc-experiment .demo table{display:table;margin:10px 0;overflow:visible}.pqc-experiment .demo code{overflow-wrap:anywhere}.pqc-experiment .demo .recovered{background:var(--surface);font-family:inherit}.pqc-experiment input,.pqc-experiment textarea,.pqc-experiment select{font-size:max(16px,1em)}.pqc-experiment button{font-size:15px}.pqc-experiment .byte-table code{background:transparent;padding:0}.pqc-experiment .demo h3{font-size:20px}.pqc-experiment .demo h4{font-size:16px}

.pqc-experiment .demo{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:clamp(12px,4vw,24px);margin:1.4em 0}.pqc-experiment .demo h3{margin:0 0 .55em}.pqc-experiment .demo p{margin:.45em 0 .8em}.pqc-experiment .demo fieldset{min-width:0;border:0;padding:0;margin:.55em 0}.pqc-experiment .demo legend{padding:0;font-weight:700}.pqc-experiment .choices{display:flex;gap:10px;flex-wrap:wrap}.pqc-experiment .choices label{background:var(--surface);border:1px solid var(--line);padding:5px 14px;border-radius:8px}.pqc-experiment .choices input{accent-color:var(--accent);margin-right:5px}
.pqc-experiment .actions{display:flex;gap:8px;flex-wrap:wrap;padding:9px 0 12px}.pqc-experiment button{font:inherit;font-size:15px;border:1px solid var(--accent);border-radius:7px;background:var(--button);color:var(--button-ink);min-height:44px;padding:5px 12px;cursor:pointer}.pqc-experiment button:disabled{opacity:.57;cursor:not-allowed}.pqc-experiment button.reset{background:var(--surface);color:var(--accent)}.pqc-experiment :focus-visible{outline:3px solid #b66b31;outline-offset:2px}
.pqc-experiment .log{display:grid;gap:8px;margin-top:6px}.pqc-experiment .result{background:var(--surface);padding:8px 12px;border-radius:8px;overflow-wrap:anywhere}.pqc-experiment .result p{margin:.25em 0}.pqc-experiment .reading{font-size:14px;color:var(--secondary)}.pqc-experiment [hidden]{display:none!important}
.pqc-experiment textarea,.pqc-experiment select{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:7px;padding:6px 9px}.pqc-experiment textarea{display:block;width:100%;margin-top:.35em;resize:vertical}.pqc-experiment select{max-width:100%;margin:4px 0}.pqc-experiment .recovered{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;border-left:3px solid var(--accent);margin:.45em 0;padding:.4em .7em}.pqc-experiment .demo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}.pqc-experiment .demo-card{min-width:0;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}.pqc-experiment .demo-card h4{margin:0 0 .7em;line-height:1.4}.pqc-experiment .demo-card textarea{background:var(--paper)}.pqc-experiment .demo-card .formula{background:var(--panel);border-radius:7px;padding:7px 9px;overflow-wrap:anywhere}.pqc-experiment .demo-card pre{overflow-wrap:anywhere}@media(max-width:660px){.pqc-experiment .demo-grid{grid-template-columns:minmax(0,1fr)}}.pqc-experiment .rules,.pqc-experiment .byte-table{width:100%;border-collapse:collapse;text-align:left;font-size:14px;margin:10px 0;table-layout:auto}.pqc-experiment .rules caption,.pqc-experiment .byte-table caption{text-align:left;font-weight:700;color:var(--ink);margin-bottom:4px}.pqc-experiment .rules th,.pqc-experiment .rules td,.pqc-experiment .byte-table th,.pqc-experiment .byte-table td{padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top}.pqc-experiment .byte-index{display:block;font-size:12px;color:var(--secondary)}.pqc-experiment .pairs code{display:inline-block;white-space:nowrap;margin:0 7px 3px 0}.pqc-experiment .byte-table td:not(.pairs){min-width:78px}@media(max-width:390px){.pqc-experiment .rules th,.pqc-experiment .rules td,.pqc-experiment .byte-table th,.pqc-experiment .byte-table td{padding-inline:4px}}
.pqc-experiment .key-input{display:block;width:100%;margin:.3em 0;color:var(--ink);background:var(--paper);border:1px solid var(--line);border-radius:7px;font:inherit;padding:6px 9px}.pqc-experiment .demo .key-setup{border:1px solid var(--line);border-radius:8px;padding:6px 10px;margin-bottom:.75em}.pqc-experiment .key-parameters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.pqc-experiment .key-parameters label{font-size:14px}.pqc-experiment .key-derivation{overflow-wrap:anywhere}@media(max-width:390px){.pqc-experiment .key-parameters{grid-template-columns:minmax(0,1fr)}}.pqc-experiment .key-step{margin:12px 0}.pqc-experiment .key-step .key-parameters{max-width:480px}.pqc-experiment #rsa-demo select{display:block}.pqc-experiment .formula{background:var(--panel);border-radius:7px;padding:7px 9px;overflow-wrap:anywhere}
</style>
