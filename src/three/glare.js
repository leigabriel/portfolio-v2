import * as THREE from 'three'

// Star-burst at the vanishing point. Output is premultiplied white so it
// brightens the page background in both themes.
export function createGlare() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uAspect: { value: 1 },
      uCenter: { value: new THREE.Vector2(0.54, 0.45) },
      uRot: { value: 0 },
      uPulse: { value: 0 },
      uIntensity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uAspect, uRot, uPulse, uIntensity;
      uniform vec2 uCenter;
      float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
      void main() {
        vec2 q = (vUv - uCenter) * vec2(uAspect, 1.0);
        float r = length(q);
        float a = atan(q.y, q.x);

        float core = 0.0022 / (r * r + 0.0014) * 0.5;
        core += exp(-r * 7.0) * 0.28;

        // thin rays with per-ray variation, plus a slower soft set
        float n = 11.0;
        float idx = floor((a + 3.14159) / 6.28318 * n);
        float v = 0.55 + 0.45 * hash(idx);
        float rays = pow(abs(sin(a * n * 0.5 + uRot)), 44.0) * v;
        float soft = pow(abs(sin(a * 4.0 - uRot * 0.6 + 1.2)), 6.0) * 0.3;
        float fall = exp(-r * 6.2) * 0.7 + exp(-r * 15.0) * 0.55;
        float g = core + (rays + soft) * fall;
        g *= uIntensity * (1.0 + uPulse * 0.25);
        g = clamp(g, 0.0, 1.0);
        gl_FragColor = vec4(vec3(g), g);
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return mesh
}
