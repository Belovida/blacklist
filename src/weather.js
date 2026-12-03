import { _L } from './i18n.js';
import * as THREE from 'three';

const DISTRICT_WEATHER = {
  railyard: ['overcast', 'rain', 'fog'],
  spillway: ['clear', 'dust', 'overcast'],
  pier: ['clear', 'fog', 'rain'],
  downtown: ['clear', 'rain', 'overcast'],
  port: ['clear', 'rain', 'fog', 'overcast'],
  hills: ['fog', 'clear', 'overcast'],
  highway: ['clear', 'dust', 'overcast'],
  vista: ['rain', 'clear', 'fog'],
};

const CONDITIONS = {
  clear: { label: _L('Ясно') },
  overcast: { label: _L('Пасмурно'), panoramic: .73, color: 0x76818f, top: 0x626d7e, near: 120, far: 820, light: .63 },
  rain: { label: _L('Дождь'), panoramic: .69, color: 0x738899, top: 0x48596c, near: 46, far: 470, light: .46, wet: true, particles: 'rain' },
  fog: { label: _L('Туман'), panoramic: .34, color: 0xa6abb0, top: 0x8c98a4, near: 24, far: 285, light: .53 },
  dust: { label: _L('Пыльный ветер'), panoramic: .26, color: 0xbf9465, top: 0xb78e67, near: 35, far: 465, light: .71, particles: 'dust' },
};

export function createWeather({ district, night, scene, sky, sun, hemisphere, canvas, mobile, reducedMotion }) {
  const defaults = {
    fog: scene.fog.clone(),
    top: sky.material.uniforms.top.value.clone(),
    horizon: sky.material.uniforms.bot.value.clone(),
    skyVisible: sky.visible,
    sunColor: sun.color.clone(),
    sunIntensity: sun.intensity,
    shadows: sun.castShadow,
    ambient: hemisphere.intensity,
  };
  const schedule = DISTRICT_WEATHER[district];
  const modes = ['auto', 'clear', 'overcast', 'rain', 'fog'];
  if (schedule.includes('dust')) modes.push('dust');
  let mode = 'auto';
  try { const saved = localStorage.getItem('owd_weather'); if (modes.includes(saved)) mode = saved; } catch (error) {}
  const roads = new Map();
  const wetMaterials = new Map();
  const context = canvas.getContext('2d');
  const particles = Array.from({ length: mobile ? 54 : 108 }, () => [Math.random(), Math.random(), Math.random()]);
  let next = 0;
  let automatic = schedule[0];
  let clearBackground = null;
  let visible = false;
  let clock = 0;

  const current = () => CONDITIONS[mode === 'auto' ? automatic : mode];
  function updateRoad(material, base) {
    const wet = current().wet;
    material.roughness = wet ? .33 : base.roughness;
    material.metalness = wet ? .12 : base.metalness;
    material.color.copy(base.color).multiplyScalar(wet ? .78 : 1);
  }

  function apply() {
    const weather = current();
    const altered = weather.far !== undefined;
    const fog = scene.fog;
    fog.color.copy(defaults.fog.color);
    fog.near = defaults.fog.near;
    fog.far = defaults.fog.far;
    sky.material.uniforms.top.value.copy(defaults.top);
    sky.material.uniforms.bot.value.copy(defaults.horizon);
    sun.color.copy(defaults.sunColor);
    sun.intensity = defaults.sunIntensity;
    sun.castShadow = defaults.shadows;
    hemisphere.intensity = defaults.ambient;
    sky.visible = altered || defaults.skyVisible;
    const { panoramaWeight } = sky.material.uniforms;
    panoramaWeight.value = weather.panoramic ?? 1;
    scene.background = altered ? null : clearBackground;
    for (const object of sky.children) object.visible = !altered;
    if (altered) {
      const blend = night ? .29 : .78;
      fog.color.lerp(new THREE.Color(weather.color), blend);
      fog.near = Math.min(fog.near, weather.near);
      fog.far = Math.min(fog.far, weather.far);
      sky.material.uniforms.top.value.lerp(new THREE.Color(weather.top), blend);
      sky.material.uniforms.bot.value.copy(fog.color);
      sun.color.lerp(new THREE.Color(weather.color), .32);
      sun.intensity *= weather.light;
      sun.castShadow = false;
      hemisphere.intensity *= 1.15;
    }
    for (const [material, base] of roads) updateRoad(material, base);
    for (const [material, opacity] of wetMaterials) material.opacity = weather.wet ? opacity : 0;
  }
  apply();

  const wrap = (value) => value - Math.floor(value);
  return {
    get mode() { return mode; },
    get label() { return current().label; },
    nextDrive() {
      automatic = schedule[next];
      next = (next + 1) % schedule.length;
      if (mode === 'auto') apply();
    },
    cycle() {
      mode = modes[(modes.indexOf(mode) + 1) % modes.length];
      // The desert-only setting is temporary so leaving the highway retains the global preference.
      if (mode !== 'dust') try { localStorage.setItem('owd_weather', mode); } catch (error) {}
      apply();
    },
    setClearBackground(texture) {
      clearBackground = texture;
      if (current().far === undefined) scene.background = texture;
    },
    addWetMaterial(material) {
      wetMaterials.set(material, material.opacity);
      if (!current().wet) material.opacity = 0;
      return material;
    },
    addRoad(material) {
      const base = { color: material.color.clone(), roughness: material.roughness, metalness: material.metalness };
      roads.set(material, base);
      updateRoad(material, base);
      return material;
    },
    resize(width, height) {
      canvas.width = Math.max(1, Math.round(width * .6));
      canvas.height = Math.max(1, Math.round(height * .6));
    },
    update(dt, driving, speed) {
      const kind = current().particles;
      const show = Boolean(context && driving && kind && !reducedMotion);
      if (show !== visible) {
        visible = show;
        canvas.hidden = !visible;
      }
      if (!visible) return;
      clock += dt;
      const w = canvas.width, h = canvas.height;
      context.clearRect(0, 0, w, h);
      const rain = kind === 'rain';
      context.beginPath();
      context.strokeStyle = rain ? 'rgba(193,217,235,.32)' : 'rgba(225,181,116,.30)';
      context.lineWidth = rain ? .77 : 1.15;
      const motion = Math.min(Math.abs(speed) / 85, 1);
      for (const [startX, startY, size] of particles) {
        const t = clock * (.7 + size * .45);
        const x = w * wrap(startX + t * (rain ? -.17 : .58));
        const y = h * wrap(startY + t * (rain ? .9 + motion * .21 : -.13));
        const length = (5 + 13 * size) * (1 + .6 * motion);
        context.moveTo(x, y);
        context.lineTo(x + length * (rain ? -.37 : 1.4), y + length * (rain ? 1.25 : -.32));
      }
      context.stroke();
    },
  };
}
