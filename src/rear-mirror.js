import * as THREE from 'three';

export function createRearMirror({ renderer, scene, sky, button, mobile }) {
  const width = mobile ? 300 : 480;
  const target = new THREE.WebGLRenderTarget(width, width / 4);
  target.texture.repeat.set(-1, 1);
  target.texture.offset.x = 1;
  const rear = new THREE.PerspectiveCamera(56, 4, .25, 380);
  const screen = new THREE.Scene();
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  screenCamera.position.z = 1;
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
    map: target.texture, depthTest: false, depthWrite: false,
  })));

  const interval = mobile ? 1000 / 12 : 1000 / 20;
  const originalViewport = new THREE.Vector4();
  const skyPosition = new THREE.Vector3();
  const skyScale = new THREE.Vector3();
  let viewport;
  let nextCapture = 0;

  function capture(player, ground) {
    const fx = Math.sin(player.h), fz = Math.cos(player.h);
    rear.position.set(player.x - fx * 2.35, ground + 1.66, player.z - fz * 2.35);
    rear.lookAt(player.x - fx * 28, ground + 1.05, player.z - fz * 28);

    const car = player.car.g;
    const visible = car.visible;
    const oldTarget = renderer.getRenderTarget();
    const shadowUpdates = renderer.shadowMap.autoUpdate;
    skyPosition.copy(sky.position);
    skyScale.copy(sky.scale);
    try {
      // Keep the sky inside the shorter mirror frustum and reuse the main view's shadow map.
      sky.position.copy(rear.position);
      sky.scale.multiplyScalar(.15);
      car.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, rear);
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate = shadowUpdates;
      car.visible = visible;
      sky.position.copy(skyPosition);
      sky.scale.copy(skyScale);
    }
  }

  return {
    invalidate() { viewport = undefined; nextCapture = 0; },
    render(now, player, ground) {
      if (!viewport) {
        const rect = button.getBoundingClientRect();
        const border = button.clientLeft;
        viewport = [rect.left + border, innerHeight - rect.bottom + border, button.clientWidth, button.clientHeight];
      }
      if (!viewport[2] || !viewport[3]) return;
      if (now >= nextCapture) {
        capture(player, ground);
        nextCapture = now + interval;
      }

      const autoClear = renderer.autoClear;
      renderer.getViewport(originalViewport);
      try {
        renderer.autoClear = false;
        renderer.setViewport(...viewport);
        renderer.render(screen, screenCamera);
      } finally {
        renderer.setViewport(originalViewport);
        renderer.autoClear = autoClear;
      }
    },
  };
}
