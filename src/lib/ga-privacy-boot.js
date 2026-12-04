import { GA_IGNORED_REFERRERS } from "./ga-attribution";

export const GA_PRIVACY_BOOT = `(function(){
var U='نامعلوم';
var HOST=/(^|\\.)(google-analytics\\.com|analytics\\.google\\.com|googletagmanager\\.com)$/;
var IGNORE=${JSON.stringify(GA_IGNORED_REFERRERS)};
var CAMP='charjino.ga.campaign';
function sens(k){return /^(e-?mail|mail|phone|mobile|tel|sms|name|first[_-]?name|last[_-]?name|full[_-]?name|national[_-]?code|national[_-]?id|order(_?id|_?number|_?code)?|number|token|otp|pass(word)?|pin|authority|ref(_)?id|track(ing|_?id)?|user(_?id)?|player(_?id)?|phone[_-]?number|mobile[_-]?number|username|code)$/i.test(String(k));}
function path(p){var x=String(p||'').split('/');function hit(a,b,skip){var i=1;if(x[i]!==a)return;i+=1;if(b){if(x[i]!==b)return;i+=1;}if(x[i]&&x[i]!==skip)x[i]=U;}hit('dashboard','orders');hit('dashboard','tickets','new');hit('dashboard','offers');hit('orders');hit('users');hit('contact-us');return x.join('/')||'/';}
function loc(raw){try{var href=raw?String(raw):location.href;var u=new URL(href,location.origin);u.pathname=path(u.pathname);var n=new URLSearchParams();u.searchParams.forEach(function(v,k){n.set(k,sens(k)?U:v);});u.search=n.toString();u.hash='';return u.toString();}catch(e){return raw||location.href;}}
function scrub(u){try{var url=new URL(String(u),location.origin);if(!HOST.test(url.hostname))return u;if(url.searchParams.has('dl'))url.searchParams.set('dl',loc(url.searchParams.get('dl')));if(url.searchParams.has('dr'))url.searchParams.set('dr',loc(url.searchParams.get('dr')));if(url.searchParams.has('dp')){var p=new URL(url.searchParams.get('dp')||'/',location.origin);p.pathname=path(p.pathname);var n=new URLSearchParams();p.searchParams.forEach(function(v,k){n.set(k,sens(k)?U:v);});url.searchParams.set('dp',p.pathname+(n.toString()?'?'+n.toString():''));}return url.toString();}catch(e){return u;}}
function hostOf(u){try{return new URL(String(u||'')).hostname.toLowerCase();}catch(e){return '';}}
function ignoredHost(h){if(!h)return false;if(h==='shaparak.ir'||h.slice(-12)==='.shaparak.ir')return true;for(var i=0;i<IGNORE.length;i++){if(h===IGNORE[i])return true;}return false;}
function torobHost(h){return h==='torob.com'||h.slice(-10)==='.torob.com';}
function saveCamp(c){try{sessionStorage.setItem(CAMP,JSON.stringify(c));}catch(e){}}
function loadCamp(){try{var x=sessionStorage.getItem(CAMP);return x?JSON.parse(x):null;}catch(e){return null;}}
window.dataLayer=window.dataLayer||[];
function gtag(){window.dataLayer.push(arguments);}
window.gtag=gtag;
var cfg={anonymize_ip:true,page_location:loc(),language:'fa',ignored_referrers:IGNORE};
var refH=hostOf(document.referrer);
if(ignoredHost(refH))cfg.ignore_referrer=true;
if(/(?:^|[?&])utm_source=torob(?:&|$)/i.test(location.search)||torobHost(refH)){
cfg.campaign_source='torob';
cfg.campaign_medium='cpc';
cfg.campaign_name='torob';
saveCamp({campaign_source:'torob',campaign_medium:'cpc',campaign_name:'torob'});
}else if(cfg.ignore_referrer){
var saved=loadCamp();
if(saved&&saved.campaign_source){
cfg.campaign_source=saved.campaign_source;
cfg.campaign_medium=saved.campaign_medium;
cfg.campaign_name=saved.campaign_name;
}
}
gtag('set',cfg);
var ps=history.pushState;var rs=history.replaceState;
history.pushState=function(s,t,u){if(u)gtag('set',{anonymize_ip:true,page_location:loc(new URL(String(u),location.href).href)});return ps.apply(this,arguments);};
history.replaceState=function(s,t,u){if(u)gtag('set',{anonymize_ip:true,page_location:loc(new URL(String(u),location.href).href)});return rs.apply(this,arguments);};
window.addEventListener('popstate',function(){gtag('set',{anonymize_ip:true,page_location:loc()});},true);
if(navigator.sendBeacon){var beacon=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(url,data){return beacon(scrub(url),data);};}
if(window.fetch){var origFetch=window.fetch.bind(window);window.fetch=function(input,init){if(typeof input==='string')return origFetch(scrub(input),init);return origFetch(input,init);};}
})();`.replace(/\n/g, "");
