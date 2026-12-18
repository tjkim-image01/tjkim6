import AppKit
let w=720, h=1280, fps=24
func load(_ f:String)->NSImage {
    let a=NSImage(contentsOfFile:"../02_자료/"+f+".jpg")!
    a.cacheMode = .never
    return a
}
let group=load("비공개원본/airport"),letter=load("비공개원본/letter"),ticket=load("비공개원본/ticket"),map=load("coree-1735-reproduction")
typealias F=CGFloat
typealias R=NSRect
func color(_ value:Int,_ alpha:F=1)->NSColor{NSColor(srgbRed:F(value>>16)/255,green:F((value>>8)&255)/255,blue:F(value&255)/255,alpha:alpha)}
let paper=color(0xf6f0e4),blue=color(0x102334),red=color(0xac3d32),gold=color(0xeec58b)
func box(_ r:R,_ c:NSColor){c.setFill(); r.fill()}
func txt(_ s:String,_ x:F,_ y:F,_ z:F,_ c:NSColor,_ name:String="AppleSDGothicNeo-SemiBold",_ width:F=600,_ kern:F=0,_ centered:Bool=false){
    var size=z
    var a:[NSAttributedString.Key:Any]=[.foregroundColor:c,.kern:kern]
    repeat {a[.font]=NSFont(name:name,size:size)!;size-=1}while (s as NSString).size(withAttributes:a).width>width
    let actual=(s as NSString).size(withAttributes:a).width
    (s as NSString).draw(at:NSPoint(x:centered ? x-actual/2:x,y:y),withAttributes:a)
}
func photo(_ img:NSImage,_ crop:R,_ dest:R){
    let imgw:F=img===map ? 1024:1440, imgh:F=img===map ? 1451:1440
    let f=max(dest.width/crop.width,dest.height/crop.height)
    NSGraphicsContext.saveGraphicsState(); NSBezierPath(rect:dest).addClip()
    img.draw(in:R(x:dest.midX-crop.midX*f,y:dest.midY-crop.midY*f,width:imgw*f,height:imgh*f),from:.zero,operation:.sourceOver,fraction:1,respectFlipped:true,hints:nil)
    NSGraphicsContext.restoreGraphicsState()
}
func shade(_ y:F,_ height:F){
    NSGradient(colors:[blue.withAlphaComponent(0),blue.withAlphaComponent(0.94),blue])!.draw(in:R(x:0,y:y,width:720,height:height),angle:90)
}
func mark(_ label:String,_ dark:Bool=false){
    let c=dark ? gold:red
    box(R(x:55,y:113,width:35,height:3),c)
    txt(label,106,103,18,c,"HelveticaNeue-Bold",555,2)
}
func body(_ a:String,_ b:String,_ dark:Bool=true,_ offset:F=0){
    let c=dark ? paper:blue
    txt(a,54,837+offset,44,c,"AppleSDGothicNeo-Medium",592)
    txt(b,54,903+offset,51,dark ? gold:red,"AppleSDGothicNeo-Bold",592)
}
func date(_ t:F){
    box(R(x:0,y:0,width:720,height:1280),paper)
    mark("16  DEC  2026     /     HND   —   GMP")
    txt("그리고 그날,",54,260,61,blue,"AppleMyungjo")
    if t<1.18 {
        photo(ticket,R(x:24,y:470,width:333,height:122),R(x:65,y:478,width:590,height:216))
    }else{
        photo(letter,R(x:249,y:1210,width:1125,height:174),R(x:0,y:529,width:720,height:112))
    }
    box(R(x:55,y:788,width:54,height:3),red)
    txt("제게 기록이 하나 더",54,842,49,blue)
    txt("생겼습니다.",54,906,55,red,"AppleSDGothicNeo-Bold")
}
let span:[F]=[0,3.5,7,11,14.5,18.5,21.5,25.5,30]
func draw(_ i:Int){
    let t=F(i)/F(fps),k=span.lastIndex(where:{$0<=t})!,dt=t-span[k]
    let q=dt/(span[k+1]-span[k]),p=q*q*(3-2*q)
    let lift=14*pow(max(0,1-dt/0.48),2)
    box(R(x:0,y:0,width:720,height:1280),blue)
    switch k {
    case 0:
        mark("HND   —   GMP      /      16  DEC  2026",true)
        txt("아시아나에게",51,200,83,paper,"AppleMyungjo")
        txt("1994    —    2026",57,320,30,gold,"Baskerville-Italic",570,2)
        photo(ticket,R(x:12+10*p,y:265+5*p,width:1180-18*p,height:596-10*p),R(x:0,y:426,width:720,height:363))
        box(R(x:335,y:623,width:338*p,height:3),red)
        body("우리가 처음 만난 게","1994년이었네요.",true,47)
    case 1:
        photo(group,R(x:19+20*p,y:66+16*p,width:690-38*p,height:1110-55*p),R(x:0,y:0,width:720,height:1160))
        shade(556,605)
        txt("김태진   |   고지도·고서적 딜러",55,765,25,gold)
        body("세계 곳곳에 남은 한국을 찾아","참 많이도 함께 날았죠.",true,lift)
    case 2:
        let a:F=0.79+p*0.21
        photo(map,R(x:535-504*a,y:665-663*a,width:1008*a,height:1326*a),R(x:0,y:0,width:720,height:950))
        shade(532,420)
        txt("ROYAUME  DE  CORÉE     /     영인본",55,757,22,gold,"AppleSDGothicNeo-Bold",610,1.4)
        body("이번엔 1735년 파리에서 펴낸","조선왕국도와",true,lift)
    case 3:
        box(R(x:0,y:0,width:720,height:1280),paper)
        mark("NIPPON     /     한글")
        for (j,line) in ["가 나 다 라 마 바 사","아 자 차 카 타 파 하","가 나 다 라 마 바 사"].enumerated(){
            txt(line,-55+F(j%2)*33+20*p,231+F(j)*132,103,color(0x102334,0.075),"AppleMyungjo",980)
        }
        txt("Nippon",360,356+lift,171,blue,"Baskerville-Italic",600,0,true)
        box(R(x:56,y:743,width:65,height:3),red)
        body("한글을 서양에 소개한 책,","『니폰』을 들고 돌아왔습니다.",false,lift)
    case 4:
        mark("1994   —   2026      /      ASIANA",true)
        txt("32년을 함께한",51,209,64,paper,"AppleMyungjo")
        photo(group,R(x:24-24*p,y:135,width:1392+48*p,height:950),R(x:0,y:365,width:720,height:473))
        txt("아시아나와의",54,891,46,paper)
        txt("마지막 귀국길.",54,954,58,gold,"AppleSDGothicNeo-Bold")
    case 5: date(dt)
    case 6:
        box(R(x:0,y:0,width:720,height:1280),paper)
        mark("16  DEC  2026     /     HND   —   GMP")
        txt("“",53,199,137,red,"Baskerville")
        photo(letter,R(x:129+14*p,y:338,width:1280-27*p,height:193),R(x:0,y:462,width:720,height:109))
        box(R(x:104,y:566,width:480*min(1,q*1.6),height:2),red)
        txt("기내에서 자주",54,774,56,blue,"AppleMyungjo")
        txt("뵙기를 바랍니다.”",54,857,56,blue,"AppleMyungjo")
        txt("손편지 중에서",57,987,24,red)
    default:
        photo(group,R(x:0,y:75+26*p,width:1440,height:1050),R(x:0,y:0,width:720,height:525))
        shade(347,179)
        txt("고맙습니다,",54,532+lift,53,paper,"AppleMyungjo")
        txt("아시아나.",52,611+lift,74,gold,"AppleMyungjo")
        txt("이 편지도 소중히 간직하겠습니다.",55,759,40,paper,"AppleSDGothicNeo-Medium",589)
        box(R(x:56,y:884,width:58,height:2),gold)
        txt("김태진 드림",54,929,36,paper,"AppleMyungjo")
        txt("TJ KIM    /    ㈜티메카코리아",55,1002,21,gold,"AppleSDGothicNeo-Medium",566,1)
    }
}
let space=CGColorSpace(name:CGColorSpace.sRGB)!
let ctx=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:w*4,space:space,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.translateBy(x:0,y:1280);ctx.scaleBy(x:1,y:-1)
ctx.interpolationQuality = .high
NSGraphicsContext.current=NSGraphicsContext(cgContext:ctx,flipped:true)
let draft=CommandLine.arguments.contains("--board")
for i in (draft ? [58,128,235,297,412,493,580,698] : Array(0..<(fps*30))){
    autoreleasepool {
        draw(i)
        FileHandle.standardOutput.write(Data(bytesNoCopy:ctx.data!,count:w*h*4,deallocator:.none))
    }
}
