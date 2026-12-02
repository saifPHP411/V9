// Orthographic depth pass from the scene's directional light for the CPU shot renderer.
export function directionalShadows(scene, meshes, THREE) {
  const sun=scene.children.find(obj=>obj.isDirectionalLight && obj.castShadow);
  if (!sun) return null;
  const camera=sun.shadow.camera;
  camera.position.copy(sun.position);
  camera.lookAt(sun.target.position);
  camera.updateMatrixWorld();
  const view=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  const size=512, depth=new Float32Array(size*size).fill(Infinity);
  const m=new THREE.Matrix4(),v=new THREE.Vector3();
  for(const mesh of meshes) {
    const g=mesh.geometry, p=g.attributes.position;
    if(!mesh.castShadow || !p || mesh.material.transparent || mesh.material.isShaderMaterial)continue;
    m.multiplyMatrices(view,mesh.matrixWorld);
    const points=[];
    for(let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i).applyMatrix4(m);
      points.push([(v.x*.5+.5)*size,(v.y*.5+.5)*size,v.z]);
    }
    const indices=g.index?.array,count=indices?.length??p.count;
    for(let i=0;i<count;i+=3){
      const a=points[indices?indices[i]:i], b=points[indices?indices[i+1]:i+1], c=points[indices?indices[i+2]:i+2];
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex;
      if(Math.abs(area)<.001)continue;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const px=x+.5-a[0],py=y+.5-a[1],u=(px*ey-py*ex)/area,w=(dx*py-dy*px)/area;
        if(u<0||w<0||u+w>1)continue;
        const z=a[2]+u*(b[2]-a[2])+w*(c[2]-a[2]),k=y*size+x;
        if(z>=-1 && z<depth[k])depth[k]=z;
      }
    }
  }
  return {view, direction:sun.position.clone().sub(sun.target.position).normalize(), visibility(x,y,z){
    const i=Math.floor((x*.5+.5)*size),j=Math.floor((y*.5+.5)*size);
    if(i<1||j<1||i>=size-1||j>=size-1||Math.abs(z)>1)return 1;
    const k=j*size+i,threshold=z-.003;
    return ((depth[k]>=threshold)+(depth[k+1]>=threshold)+(depth[k+size]>=threshold)+(depth[k+size+1]>=threshold))*.25;
  }};
}
