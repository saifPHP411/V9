// Lightweight textured depth-buffer renderer used for motion proofs without WebGL.
// Shares the actual camera, meshes, facial decals and joint transforms with the final renderer.
import { directionalShadows } from './cpu-shadows.mjs';
export function drawScene(canvas, scene, camera, THREE, lit=false) {
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
  const image = ctx.createImageData(W,H), pixels = image.data;
  const depth = new Float32Array(W*H).fill(Infinity);
  const sky = scene.fog?.color.getHex() ?? 0x9acfff;
  for (let y=0; y<H; y++) {
    const shade=.83+.17*y/H;
    for(let x=0;x<W;x++) {
      const i=(y*W+x)*4;
      pixels[i]=(sky>>16)*shade; pixels[i+1]=(sky>>8&255)*shade; pixels[i+2]=sky&255; pixels[i+3]=255;
    }
  }
  const view = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  const matrix = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3(), v = new THREE.Vector4(), normal=new THREE.Vector3();
  let shadows, receive;
  function screen(p) {
    const iw=1/p.w;
    return {x:(1+p.x*iw)*W/2, y:(1-p.y*iw)*H/2, z:p.z*iw, iw, u:p.u*iw, v:p.v*iw, light:p.light,sx:p.sx*iw,sy:p.sy*iw,sz:p.sz*iw};
  }
  function triangle(a,b,c,mat,tex,tint) {
    const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    if(Math.abs(area)<.0001 || (mat.side===THREE.FrontSide && area>0) || (mat.side===THREE.BackSide && area<0)) return;
    const minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,c.x)));
    const minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,c.y)));
    for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++) {
      const px=x+.5-a.x,py=y+.5-a.y;
      const wb=(px*(c.y-a.y)-py*(c.x-a.x))/area,wc=((b.x-a.x)*py-(b.y-a.y)*px)/area,wa=1-wb-wc;
      if(wa<0||wb<0||wc<0)continue;
      const k=y*W+x,z=wa*a.z+wb*b.z+wc*c.z;
      if(z>1||z>=depth[k])continue;
      let r=tint>>16,g=tint>>8&255,bv=tint&255,alpha=mat.opacity;
      if(tex) {
        const iw=wa*a.iw+wb*b.iw+wc*c.iw;
        let u=(wa*a.u+wb*b.u+wc*c.u)/iw*mat.map.repeat.x+mat.map.offset.x;
        let vv=(wa*a.v+wb*b.v+wc*c.v)/iw*mat.map.repeat.y+mat.map.offset.y;
        u=mat.map.wrapS===THREE.RepeatWrapping?u-Math.floor(u):Math.max(0,Math.min(1,u));
        vv=mat.map.wrapT===THREE.RepeatWrapping?vv-Math.floor(vv):Math.max(0,Math.min(1,vv));
        const j=4*(Math.min(tex.height-1,Math.floor((mat.map.flipY?1-vv:vv)*tex.height))*tex.width+Math.min(tex.width-1,Math.floor(u*tex.width)));
        alpha*=tex.data[j+3]/255;
        r*=tex.data[j]/255;g*=tex.data[j+1]/255;bv*=tex.data[j+2]/255;
      }
      if(alpha<Math.max(.05,mat.alphaTest||0))continue;
      let light=wa*a.light+wb*b.light+wc*c.light;
      if(shadows && receive){
        const iw=wa*a.iw+wb*b.iw+wc*c.iw;
        const visibility=shadows.visibility((wa*a.sx+wb*b.sx+wc*c.sx)/iw,(wa*a.sy+wb*b.sy+wc*c.sy)/iw,(wa*a.sz+wb*b.sz+wc*c.sz)/iw);
        light=.67+(light-.67)*visibility;
      }
      const dest=k*4;
      pixels[dest]=r*light*alpha+pixels[dest]*(1-alpha);
      pixels[dest+1]=g*light*alpha+pixels[dest+1]*(1-alpha);
      pixels[dest+2]=bv*light*alpha+pixels[dest+2]*(1-alpha);
      if(mat.depthWrite)depth[k]=z;
    }
  }
  function clipNear(vertices) {
    const out=[];
    for(let i=0;i<vertices.length;i++) {
      const a=vertices[i],b=vertices[(i+1)%vertices.length],da=a.z+a.w,db=b.z+b.w;
      if(da>=0)out.push(a);
      if((da>=0)!==(db>=0)){
        const f=da/(da-db),p={};
        for(const key of Object.keys(a))p[key]=a[key]+(b[key]-a[key])*f;
        out.push(p);
      }
    }
    return out;
  }
  const meshes=[];
  scene.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj);});
  shadows=lit ? directionalShadows(scene,meshes,THREE) : null;
  const shadowMatrix=new THREE.Matrix4(), shadowPoint=new THREE.Vector3();
  meshes.sort((a,b)=>a.renderOrder-b.renderOrder || Number(!!a.material.transparent)-Number(!!b.material.transparent));
  for(const mesh of meshes) {
    const geo=mesh.geometry,attrs=geo.attributes,pos=attrs.position;
    if(!pos || mesh.material.isShaderMaterial)continue;
    matrix.multiplyMatrices(view,mesh.matrixWorld);normalMatrix.getNormalMatrix(mesh.matrixWorld);
    if(shadows)shadowMatrix.multiplyMatrices(shadows.view,mesh.matrixWorld);
    receive=mesh.receiveShadow;
    const verts=[], projected=[];
    for(let i=0;i<pos.count;i++) {
      v.set(pos.getX(i),pos.getY(i),pos.getZ(i),1).applyMatrix4(matrix);
      if(attrs.normal)normal.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normalMatrix);
      if(shadows)shadowPoint.fromBufferAttribute(pos,i).applyMatrix4(shadowMatrix);
      const p={sx:shadowPoint.x,sy:shadowPoint.y,sz:shadowPoint.z,x:v.x,y:v.y,z:v.z,w:v.w,u:attrs.uv?.getX(i)??0,v:attrs.uv?.getY(i)??0,
        light:shadows ? .72+.36*Math.max(0,normal.dot(shadows.direction))+.06*normal.y : .82+.21*normal.y+.13*normal.z-.12*normal.x};
      verts.push(p);projected.push(p.z+p.w>=0?screen(p):null);
    }
    const idx=geo.index?.array;
    const groups=Array.isArray(mesh.material)?geo.groups:[{start:0,count:idx?.length??pos.count}];
    for(const group of groups) {
      const mat=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
      if(!mat?.visible||!mat.color)continue;
      const map=mat.map?.image;
      let tex;
      if(map?.getContext){
        if(!textures.has(map))textures.set(map,map.getContext('2d').getImageData(0,0,map.width,map.height));
        tex=textures.get(map);
      }
      const tint=mat.color.getHex();
      for(let j=group.start;j<group.start+group.count;j+=3){
        const a=idx?idx[j]:j,b=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2;
        if(projected[a]&&projected[b]&&projected[c]) triangle(projected[a],projected[b],projected[c],mat,tex,tint);
        else if(projected[a]||projected[b]||projected[c]){
          const clipped=clipNear([verts[a],verts[b],verts[c]]).map(screen);
          for(let t=2;t<clipped.length;t++)triangle(clipped[0],clipped[t-1],clipped[t],mat,tex,tint);
        }
      }
    }
  }
  ctx.putImageData(image,0,0);
}
const textures=new WeakMap();
