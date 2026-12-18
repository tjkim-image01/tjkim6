import AppKit
import CoreText
import ImageIO
typealias F=CGFloat
typealias R=CGRect
let W=720,H=1280
let full=R(x:0,y:0,width:720,height:1280)
let ctx=CGContext(data:nil,width:W,height:H,bitsPerComponent:8,bytesPerRow:W*4,space:CGColorSpace(name:CGColorSpace.sRGB)!,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.translateBy(x:0,y:F(H));ctx.scaleBy(x:1,y:-1)
ctx.interpolationQuality = .high
NSGraphicsContext.current=NSGraphicsContext(cgContext:ctx,flipped:true)
CTFontManagerRegisterFontsForURL(URL(fileURLWithPath:"../003/05_모션/brush.ttf") as CFURL,.process,nil)
func col(_ v:Int,_ alpha:F=1)->NSColor { NSColor(srgbRed:F(v>>16)/255,green:F((v>>8)&255)/255,blue:F(v&255)/255,alpha:alpha) }
let cream=col(0xfff7e7),gold=col(0xffdf9e),ink=col(0x08111b),slate=col(0x1d252c)
let brush="NanumBrush",serif="AppleMyungjo",sans="AppleSDGothicNeo-SemiBold",roman="Baskerville-Italic"
func minmax(_ x:F)->F{ min(1,max(0,x)) }
func ease(_ x:F)->F{let a=minmax(x);return a*a*(3-2*a)}
func rect(_ r:R,_ color:NSColor){ctx.setFillColor(color.cgColor);ctx.fill(r)}
func gradient(_ r:R,_ start:NSColor,_ end:NSColor){ NSGradient(starting:start,ending:end)!.draw(in:r,angle:90) }
func text(_ str:String,_ x:F,_ y:F,_ size:F,_ font:String,_ color:NSColor,_ maxw:F=610,_ kern:F=0,_ shadow:Bool=true){
 var a:[NSAttributedString.Key:Any]=[.foregroundColor:color,.kern:kern]
 var z=size
 repeat { a[.font]=NSFont(name:font,size:z)!;z-=1 } while (str as NSString).size(withAttributes:a).width>maxw
 let w=(str as NSString).size(withAttributes:a).width
 ctx.saveGState()
 if shadow{ctx.setShadow(offset:CGSize(width:0,height:-2),blur:9,color:col(0,0.88).cgColor)}
 (str as NSString).draw(at:NSPoint(x:x-w/2,y:y),withAttributes:a)
 ctx.restoreGState()
}
func pic(_ p:String)->CGImage {
 let src=CGImageSourceCreateWithURL(URL(fileURLWithPath:p) as CFURL,nil)!
 return CGImageSourceCreateImageAtIndex(src,0,[kCGImageSourceShouldCacheImmediately:true] as CFDictionary)!
}
let root="02_자료/",art=root+"연출/tj005-",real=root+"비공개원본/"
let hand=pic(art+"hand.png"),land=pic(art+"lands.png"),port=pic(real+"airport.jpg"),old=pic(root+"coree-1735-reproduction.jpg")
let ticket=pic(real+"ticket.jpg").cropping(to:R(x:22,y:295,width:1180,height:547))!
let letter=pic(real+"letter.jpg").cropping(to:R(x:151,y:324,width:1220,height:207))!
let date=pic(real+"letter.jpg").cropping(to:R(x:254,y:1213,width:1120,height:169))!
func place(_ a:CGImage,_ r:R){
 ctx.saveGState();ctx.translateBy(x:r.minX,y:r.maxY);ctx.scaleBy(x:1,y:-1)
 ctx.draw(a,in:R(origin:.zero,size:r.size));ctx.restoreGState()
}
func fill(_ a:CGImage,_ zoom:F=1,_ x:F=0.5,_ y:F=0.5){
 let scale=max(720/F(a.width),1280/F(a.height))*zoom
 let w=F(a.width)*scale,h=F(a.height)*scale
 place(a,R(x:(720-w)*x,y:(1280-h)*y,width:w,height:h))
}
func film(_ key:String,_ i:Int){place(pic(String(format:".work/%@/%03d.jpg",key,i)),full)}
func card(_ img:CGImage,_ cy:F,_ w:F,_ tilt:F=0){
 let h=w*F(img.height)/F(img.width)
 ctx.saveGState();ctx.translateBy(x:360,y:cy);ctx.rotate(by:tilt)
 ctx.setShadow(offset:CGSize(width:0,height:-8),blur:25,color:col(0,0.62).cgColor)
 rect(R(x:-w/2-6,y:-h/2-6,width:w+12,height:h+12),cream)
 ctx.setShadow(offset:.zero,blur:0,color:nil)
 place(img,R(x:-w/2,y:-h/2,width:w,height:h))
 ctx.restoreGState()
}
let caps=try! JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:"04_사운드/cues.json"))) as! [[Any]]
let ts=caps.map{CGFloat(truncating:$0[0] as! NSNumber)}
let cuts:[F]=[0,7.75,10.33,13.12,17.38,20.75,25.3,28.16,32.08,35.6,38.32,41.57,46.48,48.89,52.38,54.94,57.30,60]
func background(_ k:Int,_ t:F){
 let q=minmax((t-cuts[k])/(cuts[k+1]-cuts[k])),p=ease(q)
 rect(full,ink)
 switch k{
 case 0:film("jet",min(191,Int(round(t*24))))
 case 1:film("mapbook",Int(q*74)+18)
 case 2:film("store",Int(q*69)+10)
 case 3:film("paris",Int(q*107)+14)
 case 4:fill(hand,1.16-0.155*q,0.53,0.47)
 case 5:film("wing",Int(q*112))
 case 6:
  fill(land,1.24-0.19*p);rect(full,col(0x071c2a,0.66))
  text("16    DEC    2026",360,279,36,roman,gold,580,3)
  card(ticket,568+18*p,623+22*p,-0.055+p*0.048)
  text("HND",174,788,32,"HelveticaNeue-Bold",cream)
  text("GMP",542,788,32,"HelveticaNeue-Bold",cream)
  let a=238+244*ease(q*1.44)
  rect(R(x:238,y:808,width:a-238,height:1.6),gold)
  ctx.setFillColor(gold.cgColor);ctx.fillEllipse(in:R(x:a-4,y:804,width:9,height:9))
 case 7:film("late",Int(q*100)+4)
 case 8:
  fill(old,1.14+0.33*q,0.49+0.5*p,0.33)
  rect(full,col(0xa86e29,0.2));gradient(R(x:0,y:0,width:720,height:410),col(0x140f0a,0.79),col(0,0))
  text("PARIS    /    1735",360,175,36,roman,cream,540,3)
  text("조선왕국도  ·  영인본",360,238,26,sans,cream)
 case 9:
  film("book",Int(q*74)+9);rect(full,col(0x170e05,0.32))
  text("Nippon",354,420+24*p,132,roman,cream)
  text("『니폰』  ·  연출 화면",355,623,24,sans,cream)
 case 10:
  fill(port,1.45-0.43*q,0.178+0.008*p,0.16)
 case 11:
  fill(land,1.23+q*0.1,0.6,0.2);rect(full,col(0x0e1820,0.75))
  text("2026년 12월 16일",360,307,26,serif,gold,540,1.1)
  card(letter,550,620+20*p,-0.038+0.038*p)
  let line=ease((q-0.12)*1.75)
  rect(R(x:69,y:637,width:578*line,height:2.5),gold)
  ctx.saveGState();ctx.setAlpha(1-ease((t-43.9)/0.38))
  text("기내에서 자주",355,712,64,brush,cream)
  text("뵙기를 바랍니다.",355,799,70,brush,gold)
  ctx.restoreGState()
 case 12:film("wing",Int(q*69)+52)
 case 13:fill(land,1.18-q*0.17,0.73,0.20)
 case 14:
  fill(port,1.12,0.47,0.43);rect(full,col(0x0b111c,0.8))
  card(port,529,655+19*p,0.024-0.029*p)
 case 15:film("jet",Int(q*54)+137)
 default:
  fill(land,1.15-q*0.12);rect(full,col(0x080e16,0.68))
  card(date,435,590+20*p,-0.027)
  text("고맙습니다, 아시아나.",357,614,73,brush,cream,615)
  text("김태진 드림",356,723,53,brush,gold)
  text("TJ  KIM    /    ㈜티메카코리아",355,837,22,sans,cream,550,1)
 }
}
func frame(_ i:Int){
 let t=F(i)/24,k=cuts.lastIndex(where:{$0<=t})!,q=t-cuts[k]
 let dur:F=[0,0.48,0.3,0.36,0.32,0.45,0.29,0.42,0.31,0.29,0.28,0.4,0.52,0.45,0.38,0.38,0.46][k]
 if q<dur{
  background(k-1,cuts[k])
  ctx.saveGState();ctx.setAlpha(ease(q/dur));ctx.beginTransparencyLayer(auxiliaryInfo:nil)
  background(k,t)
  ctx.endTransparencyLayer();ctx.restoreGState()
 }else{background(k,t)}
 if k != 11 {
  gradient(R(x:0,y:672,width:720,height:443),col(0x000610,0),col(0x030811,0.81))
  rect(R(x:0,y:1115,width:720,height:165),col(0x030811,0.81))
 }
 if t<4.23{
  ctx.saveGState();ctx.setAlpha(1-ease((t-3.65)/0.56))
  text("아시아나에게",353,786+12*ease(t/3.8),94,brush,cream,600)
  ctx.restoreGState()
 }
 if t>9.1 && t<13.13{
  ctx.saveGState();ctx.setAlpha(ease((t-9.1)*3)*ease((13.13-t)*3))
  text("고지도·고서적 딜러  김태진",352,804,29,sans,gold,570)
  ctx.restoreGState()
 }
 if t>20.95 && t<25.25{
  let yr=min(2026,1994+Int(32*ease((t-21)/0.89)))
  ctx.saveGState();ctx.setAlpha(ease((t-20.95)*3)*ease((25.25-t)*3))
  text("1994  —  "+String(yr),353,705,68,roman,cream)
  ctx.restoreGState()
 }
 if let n=ts.lastIndex(where:{$0<=t}),n != 25{
  let s=caps[n][1] as! String
  let bright=[0,12,14,16,19,23,30,32].contains(n)
  let enter=ease((t-ts[n])*8)
  ctx.saveGState();ctx.setAlpha(0.69+0.31*enter)
  let custom:[Int:[String]]=[4:["앞으로 얼마나 많은 곳을","다니게 될지요."],9:["잊고 있던 우리 역사의 흔적을","발견할 때면,"],18:["마지막으로 집에 돌아오는","길이었습니다."],20:["1735년 파리에서 펴낸","조선왕국도와"],24:["또 하나의 소중한 기록을","받았습니다."],26:["손으로 꾹꾹 눌러 쓴","그 인사를 보며"],27:["함께했던 수많은 비행이","떠올랐습니다."],28:["세계 속에서 우리 역사를","찾는 길에"]]
  let lines=custom[n] ?? [s]
  for (idx,l) in lines.enumerated(){
   let y:F=(lines.count>1 ? 913:952)+F(idx)*64+6*(1-enter)
   text(l,346,y,bright ? 61:55,brush,bright ? gold:cream,586)
  }
  ctx.restoreGState()
 }
 if t>59.48{rect(full,col(0x030810,ease((t-59.48)/0.5)))}
}
func cover(){
 let jet=pic(art+"sky.png")
 place(jet,R(x:0,y:-162,width:720,height:1280))
 gradient(R(x:0,y:338,width:720,height:332),col(0x100b0b,0),col(0x100f12))
 rect(R(x:0,y:670,width:720,height:610),col(0x100f12))
 ctx.saveGState()
 ctx.clip(to:R(x:0,y:632,width:720,height:648))
 place(port,R(x:-190,y:311,width:1774,height:1774))
 ctx.restoreGState()
 gradient(R(x:0,y:631,width:720,height:133),col(0x100f12),col(0x100f12,0))
 gradient(R(x:0,y:994,width:720,height:286),col(0x040812,0),col(0x040812,0.89))
 text("32년을 함께한",360,436,56,"AppleSDGothicNeo-Bold",cream,635,-1)
 text("아시아나에게",359,487,158,brush,gold,667,-1)
 text("김태진",454,1040,49,"AppleSDGothicNeo-Bold",cream)
 text("TJ KIM  ·  COLLECTION",454,1100,19,"HelveticaNeue-Medium",gold,340,2.4)
}
if CommandLine.arguments.contains("--cover"){
 cover()
 FileHandle.standardOutput.write(Data(bytesNoCopy:ctx.data!,count:W*H*4,deallocator:.none))
 exit(0)
}
let preview=CommandLine.arguments.contains("--board")
let samples:[F]=[1.1,3.7,6.5,8.8,11,13.8,16,18.9,21.8,24,26.9,30.8,34.3,37.4,39.9,42.83,45.6,47.8,50.6,53.63,56.57,57.9,58.7,59.39]
for i in (preview ? samples.map{Int($0*24)}:Array(0..<1440)) {
 autoreleasepool{
  frame(i)
  FileHandle.standardOutput.write(Data(bytesNoCopy:ctx.data!,count:W*H*4,deallocator:.none))
 }
}
