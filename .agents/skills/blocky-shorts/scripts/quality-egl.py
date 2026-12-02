"""Render a Three.js scene snapshot with surfaceless Mesa OpenGL and real 4x MSAA.

The caller keeps the texture and geometry buffers in a private temporary
directory. Coordinates and matrices are Three.js/OpenGL column-major.
"""
import ctypes as ct
import json
import os
import sys
from pathlib import Path

import numpy as np

I, U, P, F, BYTE = ct.c_int, ct.c_uint, ct.c_void_p, ct.c_float, ct.c_ubyte


def bind(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = result, args
    return fn


def setup_surface(width, height):
    egl = ct.CDLL('libEGL.so.1')
    display = bind(egl, 'eglGetPlatformDisplay', P, U, P, P)(0x31DD, None, None)
    if not bind(egl, 'eglInitialize', U, P, P, P)(display, None, None):
        raise RuntimeError('A surfaceless EGL display is required.')
    if not bind(egl, 'eglBindAPI', U, U)(0x30A2):
        raise RuntimeError('Desktop OpenGL on EGL is required.')
    attributes = [0x3033, 1, 0x3040, 8, 0x3024, 8, 0x3023, 8, 0x3022, 8,
                  0x3021, 8, 0x3025, 24, 0x3031, 4, 0x3038]
    config, count = P(), I()
    bind(egl, 'eglChooseConfig', U, P, P, P, I, P)(
        display, (I*len(attributes))(*attributes), ct.byref(config), 1, ct.byref(count))
    if not count.value:
        raise RuntimeError('An RGBA8 depth-buffered 4x MSAA surface is required.')
    context = bind(egl, 'eglCreateContext', P, P, P, P, P)(display, config, None, None)
    surface = bind(egl, 'eglCreatePbufferSurface', P, P, P, P)(
        display, config, (I*5)(0x3057, width, 0x3056, height, 0x3038))
    if not bind(egl, 'eglMakeCurrent', U, P, P, P, P)(display, surface, surface, context):
        raise RuntimeError(f'Could not allocate {width}×{height} with 4x MSAA.')
    query = bind(egl, 'eglQuerySurface', U, P, P, I, P)
    for key, expected in ((0x3057, width), (0x3056, height)):
        actual = I()
        if not query(display, surface, key, ct.byref(actual)) or actual.value != expected:
            raise RuntimeError('EGL returned a different raster size.')
    return egl


VERTEX = """
#version 120
uniform mat4 vp, model, shadowView;
uniform mat3 normalTransform;
varying vec3 normal, world, shadowCoord;
varying vec2 uv;
void main(){
    vec4 pos = model * gl_Vertex;
    world = pos.xyz;
    gl_Position = vp * pos;
    normal = normalTransform * gl_Normal;
    uv = gl_MultiTexCoord0.xy;
    shadowCoord = (shadowView*pos).xyz*.5+.5;
}
"""
FRAGMENT = """
#version 120
uniform sampler2D diffuseMap;
uniform sampler2DShadow depthMap;
uniform vec3 tint, emission, sun, sunlight, hemi, ground, eye, fogColor;
uniform vec3 skyLow, skyHorizon, skyHigh;
uniform vec3 lightPos[8], lightColor[8];
uniform vec3 dirVector[2], dirColor[2];
uniform float shadowSize, exposure;
uniform vec4 uvTransform;
uniform vec2 fogRange;
uniform float hasMap, flipY, opacity, cutoff, isSky, unlit, metalness, roughness, receive;
varying vec3 normal, world, shadowCoord;
varying vec2 uv;
vec3 displayColor(vec3 c){
    return mix(12.92*c,1.055*pow(max(c,vec3(.0)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
void main(){
    if(isSky>.5){
        float h=normalize(world).y;
        vec3 col=h>0. ? mix(skyHorizon,skyHigh,pow(clamp(h*1.6,0.,1.),.55)) :
            mix(skyHorizon,skyLow,clamp(-h*4.,0.,1.));
        gl_FragColor=vec4(displayColor(col),1.);return;
    }
    vec2 coords=uv*uvTransform.xy+uvTransform.zw;
    if(flipY>.5) coords.y=1.-coords.y;
    vec4 tex=hasMap>.5?texture2D(diffuseMap,coords):vec4(1.);
    float alpha=tex.a*opacity;
    if(alpha<max(.001,cutoff)) discard;
    vec3 n=normalize(normal); if(!gl_FrontFacing) n=-n;
    float visibility=1.;
    if(receive>.5 && all(greaterThan(shadowCoord,vec3(.001))) && all(lessThan(shadowCoord,vec3(.999)))){
        visibility=0.;
        float bias=.0005+.001*(1.-max(dot(n,sun),0.));
        for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
            vec2 shift=vec2(float(x),float(y))*1.1/shadowSize;
            visibility+=shadow2D(depthMap,vec3(shadowCoord.xy+shift,shadowCoord.z-bias)).r/25.;
        }
    }
    vec3 illumination=.16+mix(ground,hemi,n.y*.5+.5)*.42;
    illumination+=sunlight*max(dot(n,sun),0.)*(.40*visibility);
    for(int j=0;j<2;j++) illumination+=dirColor[j]*max(dot(n,dirVector[j]),0.)*.40;
    for(int i=0;i<8;i++){
        vec3 delta=lightPos[i]-world;
        illumination+=lightColor[i]*max(dot(n,normalize(delta+vec3(.000001))),0.)/(2.+dot(delta,delta));
    }
    vec3 view=normalize(eye-world);
    vec3 h=normalize(sun+view);
    float gloss=mix(100.,7.,roughness);
    vec3 base=tint*tex.rgb;
    vec3 f0=mix(vec3(.037),base*.55,metalness);
    float fresnel=pow(1.-max(dot(n,view),0.),5.);
    vec3 spec=f0*pow(max(dot(n,h),0.),gloss)*sunlight*visibility*.65;
    for(int j=0;j<2;j++){vec3 hh=normalize(dirVector[j]+view);spec+=f0*pow(max(dot(n,hh),0.),gloss)*dirColor[j]*.45;}
    vec3 reflected=reflect(-view,n);
    vec3 env=mix(vec3(.12,.13,.15),vec3(.40,.53,.68),smoothstep(-.18,.8,reflected.y));
    vec3 envSpec=env*(f0+(1.-f0)*fresnel)*(.14+.42*metalness)*(1.-.72*roughness);
    vec3 col=unlit>.5?base:base*illumination*(1.-metalness*.25)+emission*tex.rgb+spec+envSpec;
    col=mix(col,fogColor,smoothstep(fogRange.x,fogRange.y,length(eye-world)));
    // Soft highlight shoulder preserves detail instead of hard clipping bright surfaces.
    if(unlit<.5){col*=exposure;float peak=max(col.r,max(col.g,col.b));if(peak>.75) col*= (.75+.25*(1.-exp(-(peak-.75)/.25)))/peak;}
    gl_FragColor=vec4(clamp(displayColor(col),0.,1.),alpha);
}
"""


def background_dof(pixels,depth,lens):
    # Depth-tested, background-only soft focus. Mask-weighted blur prevents
    # foreground skin/hair colors leaking into distant walls. Captions are added later.
    from PIL import Image, ImageFilter
    near,far=lens['near'],lens['far']; focus=max(.1,lens['focus']); strength=lens['strength']
    z=2*near*far/(far+near-(2*depth-1)*(far-near))
    a=np.clip((z-focus*1.17)/max(1.2,focus*.60),0,1); a=a*a*(3-2*a)
    h,w=depth.shape; radius=max(.35,w/2160*16*strength)
    mask=(a*255).astype(np.uint8); blur=lambda x:np.asarray(Image.fromarray(x).filter(ImageFilter.GaussianBlur(radius)),dtype=np.float32)
    den=np.maximum(blur(mask),1); result=pixels.copy()
    for c in range(3):
        weighted=(pixels[:,:,c].astype(np.float32)*a).astype(np.uint8)
        blurred=np.clip(blur(weighted)*255/den,0,255)
        result[:,:,c]=np.clip(pixels[:,:,c]*(1-a)+blurred*a,0,255).astype(np.uint8)
    return result

def render(scene):
    w,h = scene['width'],scene['height']
    shadow_size=int(scene.get('shadowSize',2048))
    egl = setup_surface(1,1)
    lib = ct.CDLL('libGL.so.1')
    def gl(name, *args, result=None):
        return bind(lib,'gl'+name,result,*args)
    viewport=gl('Viewport',I,I,I,I)
    enable,disable = gl('Enable',U),gl('Disable',U)
    depth_mask,clear=gl('DepthMask',BYTE),gl('Clear',U)
    bind_tex=gl('BindTexture',U,U)
    texture_param=gl('TexParameteri',U,U,I)
    tex_image=gl('TexImage2D',U,I,I,I,I,I,U,U,P)
    gen_tex=gl('GenTextures',I,P)
    bind_fbo=gl('BindFramebuffer',U,U)
    active_tex=gl('ActiveTexture',U)
    def create_texture():
        t=U();gen_tex(1,ct.byref(t));bind_tex(0x0DE1,t);return t.value
    active_tex(0x84c1)
    shadow_tex=create_texture()
    def filtering(min_filter, mag_filter, repeat=(False,False)):
        for key,value in ((0x2801,min_filter),(0x2800,mag_filter),(0x2802,0x2901 if repeat[0] else 0x812f),
                          (0x2803,0x2901 if repeat[1] else 0x812f)):
            texture_param(0x0DE1,key,value)
    # Compare neighboring shadow depths before interpolation to avoid steps
    # along a moving brim, jawline or prop's cast shadow.
    filtering(0x2601,0x2601)
    texture_param(0xde1,0x884c,0x884e)
    texture_param(0xde1,0x884d,0x0203)
    tex_image(0xde1,0,0x81A6,shadow_size,shadow_size,0,0x1902,0x1405,None)
    fbo=U();gl('GenFramebuffers',I,P)(1,ct.byref(fbo))
    bind_fbo(0x8d40,fbo)
    gl('FramebufferTexture2D',U,U,U,U,I)(0x8d40,0x8d00,0xde1,shadow_tex,0)
    gl('DrawBuffer',U)(0);gl('ReadBuffer',U)(0)
    if gl('CheckFramebufferStatus',U,result=U)(0x8d40)!=0x8cd5:
        raise RuntimeError('Shadow framebuffer incomplete.')
    geometry={}
    set_vertex=gl('VertexPointer',I,U,I,P)
    set_normal=gl('NormalPointer',U,I,P)
    set_uv=gl('TexCoordPointer',I,U,I,P)
    for state in (0x8074,0x8075,0x8078):
        gl('EnableClientState',U)(state)
    draw_elements=gl('DrawElements',U,I,U,P)
    def draw(obj):
        index=obj['geometry']
        if index not in geometry:
            geometry[index]=(Path(f'{index}.vert').read_bytes(),Path(f'{index}.idx').read_bytes())
        vertices,indices=geometry[index]
        base=ct.cast(ct.c_char_p(vertices),P).value
        set_vertex(3,0x1406,32,base);set_normal(0x1406,32,base+12);set_uv(2,0x1406,32,base+24)
        ptr=ct.cast(ct.c_char_p(indices),P).value+obj['start']*4
        draw_elements(0 if obj.get('points') else 4,obj['count'],0x1405,ptr)
    matrix_mode=gl('MatrixMode',U);load_matrix=gl('LoadMatrixf',P)
    viewport(0,0,shadow_size,shadow_size);enable(0xb71);clear(0x0100)
    matrix_mode(0x1701);load_matrix((F*16)(*scene['shadow']))
    matrix_mode(0x1700)
    for o in scene['objects']:
        if o['cast']:
            load_matrix((F*16)(*o['model']));draw(o)
    # Render at the requested dimensions into explicitly sized attachments.
    # Some surfaceless Mesa drivers expose no readable default pbuffer color.
    def render_target(multisample):
        target=U();gl('GenFramebuffers',I,P)(1,ct.byref(target))
        bind_fbo(0x8d40,target)
        attachments=[(0x8ce0,0x8058)]
        if multisample or scene.get('lens',{}).get('strength',0)>0: attachments.append((0x8d00,0x81a6))
        for attachment,fmt in attachments:
            buf=U();gl('GenRenderbuffers',I,P)(1,ct.byref(buf))
            gl('BindRenderbuffer',U,U)(0x8d41,buf)
            if multisample:
                gl('RenderbufferStorageMultisample',U,I,U,I,I)(0x8d41,4,fmt,w,h)
            else:
                gl('RenderbufferStorage',U,U,I,I)(0x8d41,fmt,w,h)
            gl('FramebufferRenderbuffer',U,U,U,U)(0x8d40,attachment,0x8d41,buf)
        gl('ReadBuffer',U)(0x8ce0);gl('DrawBuffer',U)(0x8ce0)
        if gl('CheckFramebufferStatus',U,result=U)(0x8d40)!=0x8cd5:
            raise RuntimeError(f'Cannot allocate {w}×{h} color surface.')
        return target
    resolved_target=render_target(False)
    msaa_target=render_target(True)
    program=gl('CreateProgram',result=U)()
    for kind,source in ((0x8b31,VERTEX),(0x8b30,FRAGMENT)):
        shader=gl('CreateShader',U,result=U)(kind);source=ct.c_char_p(source.encode())
        gl('ShaderSource',U,I,P,P)(shader,1,ct.byref(source),None)
        gl('CompileShader',U)(shader)
        ok=I();gl('GetShaderiv',U,U,P)(shader,0x8b81,ct.byref(ok))
        if not ok.value:
            msg=ct.create_string_buffer(4096);gl('GetShaderInfoLog',U,I,P,P)(shader,4096,None,msg)
            raise RuntimeError(msg.value.decode())
        gl('AttachShader',U,U)(program,shader)
    gl('LinkProgram',U)(program);linked=I()
    gl('GetProgramiv',U,U,P)(program,0x8b82,ct.byref(linked))
    if not linked.value: raise RuntimeError('Material program failed to link.')
    gl('UseProgram',U)(program)
    location=gl('GetUniformLocation',U,ct.c_char_p,result=I)
    slots={}
    def slot(k):
        if k not in slots: slots[k]=location(program,k.encode())
        return slots[k]
    uni1=gl('Uniform1f',I,F);uni3=gl('Uniform3f',I,F,F,F)
    def scalar(k,v):uni1(slot(k),v)
    def vec(k,v):uni3(slot(k),*v)
    mat4=gl('UniformMatrix4fv',I,I,BYTE,P)
    def matrix(k,values):mat4(slot(k),1,0,(F*16)(*values))
    matrix('vp',scene['projection']);matrix('shadowView',scene['shadow'])
    for k in ('sun','sunlight','eye','hemi','ground','fogColor'):vec(k,scene[k])
    scalar('shadowSize',shadow_size);scalar('exposure',scene.get('exposure',1))
    for i,light in enumerate(scene.get('directional',[])):
        vec(f'dirVector[{i}]',light['direction']);vec(f'dirColor[{i}]',light['color'])
    for i,light in enumerate(scene['lights']):
        vec(f'lightPos[{i}]',light['pos'])
        vec(f'lightColor[{i}]',[c*light['intensity']*.5 for c in light['color']])
    gl('Uniform2f',I,F,F)(slot('fogRange'),*scene['fog'])
    sampler=gl('Uniform1i',I,I);sampler(slot('diffuseMap'),0);sampler(slot('depthMap'),1)
    viewport(0,0,w,h);enable(0x809d)
    sample_count=I();gl('GetIntegerv',U,P)(0x80a9,ct.byref(sample_count))
    if sample_count.value<4:raise RuntimeError(f'Raster has only {sample_count.value} samples.')
    gl('ClearColor',F,F,F,F)(.45,.56,.72,1.);clear(0x4000|0x0100)
    active_tex(0x84c0)
    textures={}
    extensions=gl('GetString',U,result=ct.c_char_p)(0x1f03) or b''
    max_aniso=F(1)
    if b'texture_filter_anisotropic' in extensions:
        gl('GetFloatv',U,P)(0x84ff,ct.byref(max_aniso))
    gl('BlendFunc',U,U)(0x0302,0x0303)
    cull=gl('CullFace',U);set_offset=gl('PolygonOffset',F,F)
    normal_matrix=gl('UniformMatrix3fv',I,I,BYTE,P);uv4=gl('Uniform4f',I,F,F,F,F)
    for o in scene['objects']:
        matrix('model',o['model'])
        normal_matrix(slot('normalTransform'),1,0,(F*9)(*o['normal']))
        scalar('isSky',bool(o['sky']))
        if o['sky']:
            for k,v in zip(('skyLow','skyHorizon','skyHigh'),o['sky']):vec(k,v)
        vec('tint',o['color']);vec('emission',o['emission'])
        for k,v in (('opacity',o['alpha']),('cutoff',o['test']),('unlit',o['basic']),
                    ('roughness',o['roughness']),('metalness',o['metalness']),('receive',o['receive'])):
            scalar(k,v)
        meta=o['map'];scalar('hasMap',bool(meta))
        if meta:
            idx=meta['id']
            if idx not in textures:
                textures[idx]=create_texture()
                rgba=Path(f'{idx}.rgba').read_bytes()
                tex_image(0xde1,0,0x8c43,meta['w'],meta['h'],0,0x1908,0x1401,ct.c_char_p(rgba))
                gl('GenerateMipmap',U)(0xde1)
                filtering(0x2703,0x2601,meta['repeat'])
                if max_aniso.value>1:
                    gl('TexParameterf',U,U,F)(0xde1,0x84fe,min(8,max_aniso.value))
            else:bind_tex(0xde1,textures[idx])
            uv4(slot('uvTransform'),*o['uv']);scalar('flipY',meta['flip'])
        (enable if o['blend'] else disable)(0xbe2);depth_mask(o['depth'])
        if o['side']==2:disable(0xb44)
        else:enable(0xb44);cull(0x0405 if o['side']==0 else 0x0404)
        if o['offset']:
            enable(0x8037);set_offset(o['offset'],o['offset'])
        else:disable(0x8037)
        if o.get('points'):gl('PointSize',F)(max(1,o['size']))
        draw(o)
    bind_fbo(0x8ca8,msaa_target);bind_fbo(0x8ca9,resolved_target)
    lens=scene.get('lens') or {}
    dof=float(lens.get('strength',0))>0
    gl('BlitFramebuffer',I,I,I,I,I,I,I,I,U,U)(0,0,w,h,0,0,w,h,0x4000 | (0x0100 if dof else 0),0x2600)
    bind_fbo(0x8ca8,resolved_target)
    pixels=np.empty((h,w,4),dtype=np.uint8)
    gl('ReadPixels',I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,pixels.ctypes.data)
    if dof:
        depth=np.empty((h,w),dtype=np.float32)
        gl('ReadPixels',I,I,I,I,U,U,P)(0,0,w,h,0x1902,0x1406,depth.ctypes.data)
        pixels=background_dof(pixels,depth,lens)
    err=gl('GetError',result=U)()
    if err:raise RuntimeError(f'OpenGL error 0x{err:x}')
    Path('frame.rgba').write_bytes(pixels[::-1].tobytes())


if __name__=='__main__':
    os.chdir(sys.argv[1])
    render(json.loads(Path('scene.json').read_text()))
