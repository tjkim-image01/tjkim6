#!/usr/bin/env python3
"""Draft translations via Google Translate; human review required before publication."""
import json, hashlib, urllib.request, urllib.parse, time, concurrent.futures, random
from pathlib import Path
root=Path(__file__).resolve().parents[1]; d=json.loads((root/'data/items.json').read_text())
langs={'en':'en','de':'de','ja':'ja','zh-CN':'zh-CN','vi':'vi','id':'id','th':'th','zh-TW':'zh-TW','zh-HK':'yue','hi':'hi','es':'es','ru':'ru','fr':'fr'}
def translate(strings,lang):
 non=[(i,x) for i,x in enumerate(strings) if x and str(x).strip()]; out=['']*len(strings)
 if not non:return out
 params=[('client','gtx'),('sl','ko'),('tl',lang),('dt','t')]+[('q',x) for _,x in non]
 url='https://translate.googleapis.com/translate_a/t?'+urllib.parse.urlencode(params)
 for attempt in range(6):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
   with urllib.request.urlopen(req,timeout=45) as response: result=json.load(response)
   if len(result)!=len(non) or not all(isinstance(x,str) and x.strip() for x in result):raise ValueError('invalid translation response')
   for (i,_),value in zip(non,result):out[i]=value
   return out
  except Exception:
   if attempt==5:raise
   time.sleep((attempt+1)*2+random.random())
def work(lang,it):
 dest=root/'data/i18n/src'/lang/(it['key']+'.json');src=hashlib.sha1('\n'.join([it['title'],it['label'],it['where'],*it['script'],it['after']]).encode()).hexdigest()[:10]
 if dest.exists():
  old=json.loads(dest.read_text())
  if old.get('src')==src:return
 fields=[it['title'],it['label'],it['where'],*it['script'],it['after'],*[p.get('note','') for p in it['photos']]];trans=translate(fields,langs[lang]);n=len(it['script']);o={'title':trans[0],'label':trans[1],'where':trans[2],'script':trans[3:3+n],'after':trans[3+n],'photos':trans[4+n:],'src':src,'translation':'machine-draft'}
 dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
def zones(lang):
 dest=root/'data/i18n/src'/lang/'_zones.json';dest.parent.mkdir(parents=True,exist_ok=True)
 values=translate(d['zones'],langs[lang]);dest.write_text(json.dumps(dict(zip(d['zones'],values)),ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
 for lang in langs:
  zones(lang)
  with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
   futures=[pool.submit(work,lang,it) for it in d['items']]
   for f in concurrent.futures.as_completed(futures): f.result()
  print(lang,'41편 번역 초안',flush=True)
