import edge_tts,asyncio, pathlib
txt=pathlib.Path('01_기획/낭독본.txt').read_text()
for a,b in [('1994년','천구백구십사 년'),('32년','삼십이 년'),('350번','삼백오십 번'),('12월 16일','십이월 십육일'),('1735년','천칠백삼십오 년'),('『니폰』','니폰')]:txt=txt.replace(a,b)
async def main():
 v=edge_tts.Communicate(txt,'ko-KR-InJoonNeural',rate='+11%',pitch='-3Hz',boundary='WordBoundary')
 await v.save('04_사운드/낭독원본.mp3','04_사운드/words.jsonl')
asyncio.run(main())
