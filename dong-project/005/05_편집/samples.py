import pathlib,re,json,subprocess,urllib.parse,concurrent.futures
out=pathlib.Path('.work/bank')
out.mkdir(exist_ok=True)
jobs=[]
for k,repo in [('vcsl','VCSL'),('vsco','VSCO-2-CE')]:
 for a in json.load(open('.work/'+k+'.json'))['tree']:
  p=a['path']
  if k=='vcsl': m=re.search('JHPiano_Sus_Close_([A-G]#?)([2-5])_vl2_rr1.wav',p)
  else:m=re.search('Cello Section/susvib/susvib_([A-G]#?)([1-4])_v1_1.wav',p)
  if m:
   n='C D EF G A B'.index(m[1][0])+int('#' in m[1])+12*(int(m[2])+1)
   if k=='vcsl' and not (36<=n<=80 and n%4==0):continue
   j='https://raw.githubusercontent.com/sgossner/'+repo+'/master/'+urllib.parse.quote(p)
   jobs.append((j,out/f'{k}{n}.wav'))
def get(t):
 url,f=t
 if not f.exists():subprocess.run(['curl','--retry','2','-fsSL',url,'-o',str(f)],check=True)
 print(f.name,f.stat().st_size,flush=True)
with concurrent.futures.ThreadPoolExecutor(6) as e:list(e.map(get,jobs))
