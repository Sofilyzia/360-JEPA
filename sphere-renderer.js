// The fragment shader intersects a perspective camera ray with a unit sphere.
function createSphereRenderer(target) {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", {alpha:true, depth:false, stencil:false, antialias:false});
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0, 1);
  }`);
  attach(gl.FRAGMENT_SHADER, `#version 300 es
  precision highp float;
  uniform sampler2D panorama;
  uniform vec2 size, angles;
  uniform float radius;
  uniform bool lit;
  out vec4 pixel;

  vec3 srgb(vec3 linearColor) {
    return mix(12.92 * linearColor, 1.055 * pow(linearColor, vec3(1.0 / 2.4)) - 0.055,
               greaterThan(linearColor, vec3(0.0031308)));
  }
  void main() {
    vec2 offset = gl_FragCoord.xy - 0.5 * size;
    float coverage = clamp(radius - length(offset) + 0.5, 0.0, 1.0);
    // Evaluate neighboring fragments at the limb, including the antialias fringe.
    float focal = 0.5 * size.y / tan(radians(17.5));
    float distanceToCenter = length(vec2(1.0, focal / radius));
    vec3 ray = normalize(vec3(offset / focal, -1.0));
    float closest = -distanceToCenter * ray.z;
    float discriminant = 1.0 - dot(ray.xy, ray.xy) * distanceToCenter * distanceToCenter;
    vec3 n = normalize(vec3(0, 0, distanceToCenter) + ray * (closest - sqrt(max(0.0, discriminant))));
    float c = cos(angles.y), s = sin(angles.y);
    vec3 world = vec3(n.x, c*n.y + s*n.z, c*n.z - s*n.y);
    vec2 uv = vec2(0.5 + (atan(world.x,world.z) + angles.x) / 6.283185307,
                   0.5 - asin(clamp(world.y,-1.0,1.0)) / 3.141592654);
    // Wrap longitudinal derivatives so that the ERP seam stays sharp.
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= round(dx.x); dy.x -= round(dy.x);
    vec3 color = textureGrad(panorama, uv, dx, dy).rgb;
    if (lit) {
      float diffuse = max(dot(n, normalize(vec3(-0.65,0.64,0.41))), 0.0);
      float rim = pow(1.0 - clamp(dot(n,-ray),0.0,1.0), 1.65);
      color *= (0.43 + 0.57 * diffuse) * (1.0 - 0.29 * rim);
    }
    pixel = vec4(srgb(color) * coverage, coverage);
  }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = Object.fromEntries(["size","angles","radius","lit"].map(name=>[name,gl.getUniformLocation(program,name)]));
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  surface.className="studio-surface";
  surface.setAttribute("aria-hidden","true");
  target.before(surface);
  surface.addEventListener("webglcontextlost",()=>{surface.remove();sphereRenderer=null;redraw();});
  let uploaded;
  return {draw(image,view,lit) {
    const scale=Math.min(devicePixelRatio || 1,2);
    const w=Math.max(1,Math.round(target.clientWidth*scale)),h=Math.max(1,Math.round(target.clientHeight*scale));
    if(surface.width!==w || surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h);}
    if(uploaded!==image){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
      uploaded=image;
    }
    gl.uniform2f(uniform.size,w,h);
    gl.uniform2f(uniform.angles,view.yaw,view.pitch);
    gl.uniform1f(uniform.radius,Math.min(w,h)*sphereFraction*view.zoom);
    gl.uniform1i(uniform.lit,lit);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }};
}
