// Four hinged panels. Lighting and projection use the same fold angle.
function foldingMap(img){
 const m=document.createElement('canvas');m.width=1140;m.height=1340;
 const gl=m.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL 2 required');
 const program=gl.createProgram();
 function use(kind,body){
  const shader=gl.createShader(kind);gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+body);
  gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 use(gl.VERTEX_SHADER,`
 uniform float a;
 out vec2 uv;out float light;
 void main(){
  int panel=gl_VertexID/6;
  int k=gl_VertexID%6;
  float x=(k==1 || k==4 || k==5)?1.:0.;
  float y=(k==2 || k==3 || k==5)?1.:0.;
  uv=vec2((float(panel)+x)*.25,y);
  float b=mod(float(panel),2.);
  float depth=(mix(x,1.-x,b)-.5)*sin(a);
  float w=1.-depth*.14;
  gl_Position=vec4((uv.x-.5)*1.75*cos(a),(.5-y)*1.81,0.,w);
  light=1.-sin(a)*(.11+.28*b)-.08*abs(depth);
 }`);
 use(gl.FRAGMENT_SHADER,`
 uniform sampler2D picture;in vec2 uv;in float light;out vec4 color;
 void main(){color=vec4(texture(picture,uv).rgb*light,1.);}
 `);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const angle=gl.getUniformLocation(program,'a');
 return (c,w,p)=>{
  if(p>=1){c.drawImage(img,-w/2,-w*700/1150,w,w*1400/1150);return}
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(angle,(1-p)*1.46);gl.drawArrays(gl.TRIANGLES,0,24);
  c.drawImage(m,-w/1.75,-w*700/1150/.905,w*2/1.75,w*1400/1150/.905);
 };
}
