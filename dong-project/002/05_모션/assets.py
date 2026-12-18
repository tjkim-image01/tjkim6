from pathlib import Path
import shutil,json
root=Path(__file__).resolve().parents[1]
web=root.parents[1]/'web-project'
dest=root/'03_원화/기록'
items=dict(hamel='ABKC210620087/title',errata='ABKC210620087/errata',voyage='AMAC231105138/title',isles='AM20130628194/map',korea='AMAC230720127/map',asia='AM1503020035U/map',seoul='APKC250501062B/front',pottery='APAC190216024/front',mountain='APAC220824120A/no13',cards='APKC260209026/fronts',city='APKC230615122EE/picture',post='APKC230615122EE/address',flood='APKC230615122I/fronts')
more='journal-carte duhalde-1735 map-in-book store-shelf store-maps store-cabinet laperouse-1797 vaugondy-1778'.split()
files={n:'025/data/items/'+p+'.jpg' for n,p in items.items()}|{n:'040/resources/art/'+n+'.webp' for n in more}|{'london':'040/resources/academic/imcos-london-2010.png','conference':'040/resources/academic/imcos-kim.png'}
sources={}
for n,p in files.items():
 target=n+Path(p).suffix
 shutil.copyfile(web/p,dest/target)
 sources[n]={'file':target,'source':'web-project/'+p}
(dest/'sources.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2))
