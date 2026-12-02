import * as THREE from 'three';

export const DISTRICT_SURFACES = {
  downtown: { asphalt: 0xa1a5ac, sidewalk: 0xd9d4cc, curb: ['#e8202a', '#f4f1e8'], roughness: .85 },
  port: { asphalt: 0x7f909d, sidewalk: 0x929794, curb: ['#c68c35', '#313a3f'], roughness: .52 },
  hills: { asphalt: 0x9b9d96, sidewalk: 0xd8c8a9, curb: ['#456f65', '#ebdfc6'], roughness: .88 },
  highway: { asphalt: 0xa99b8a, sidewalk: 0xb7a28b, curb: ['#85684b', '#d3b998'], roughness: .94 },
  vista: { asphalt: 0x83809a, sidewalk: 0xb1a1bc, curb: ['#a53469', '#ddd6e1'], roughness: .49 },
};

const FRONTS = {
  downtown: [
    { name: 'SAN ARDO METRO', type: 'glass', wall: '#668087', trim: '#204657', accent: '#8ecbd7', glass: '#406a85' },
    { name: 'CIVIC MARKET', type: 'glass', wall: '#ad8c76', trim: '#67372a', accent: '#ffd39e', glass: '#63594e' },
    { name: 'ARDO EXCHANGE', type: 'columns', wall: '#aab0ac', trim: '#344b59', accent: '#c9e0e6', glass: '#426078' },
  ],
  port: [
    { name: 'CARGO TERMINAL', type: 'shutter', wall: '#626f75', trim: '#252e35', accent: '#f0ad4b', glass: '#42566b' },
    { name: 'DOCKSIDE WELDING', type: 'shutter', wall: '#836752', trim: '#362d2b', accent: '#db9a56', glass: '#5c605e' },
    { name: 'MARINE SUPPLY', type: 'columns', wall: '#5d6e65', trim: '#243b35', accent: '#8ec2a8', glass: '#405a62' },
  ],
  hills: [
    { name: 'CASA MIRADOR', type: 'arches', wall: '#d7b68d', trim: '#865141', accent: '#f6ddaa', glass: '#567473' },
    { name: 'CASA COSTERA', type: 'arches', wall: '#c8ccb3', trim: '#4d6b5d', accent: '#f0dda0', glass: '#547275' },
    { name: 'OCEAN TERRACE', type: 'columns', wall: '#e0c6ab', trim: '#995649', accent: '#ffdfad', glass: '#536c7a' },
  ],
  highway: [
    { name: 'BADLANDS FUEL', type: 'glass', wall: '#baa58c', trim: '#74452e', accent: '#f3ac54', glass: '#5d625a' },
    { name: 'SUNSET MOTOR INN', type: 'columns', wall: '#c79a76', trim: '#783f45', accent: '#fbd19b', glass: '#5e575c' },
    { name: '101 AUTO SERVICE', type: 'shutter', wall: '#8f8072', trim: '#453e37', accent: '#e8a64d', glass: '#505a60' },
  ],
  vista: [
    { name: 'VISTA PICTURE HOUSE', type: 'marquee', wall: '#453951', trim: '#291d34', accent: '#ff75ac', glass: '#573470' },
    { name: 'AFTER HOURS', type: 'marquee', wall: '#373950', trim: '#181a32', accent: '#85e1ff', glass: '#204767' },
    { name: 'TURBO ARCADE', type: 'glass', wall: '#4b3d53', trim: '#281e33', accent: '#ffc568', glass: '#5d3b6a' },
  ],
};

function facadeTexture(canvasTex, style) {
  return canvasTex(256, 96, (ctx, w, h) => {
    const { type, wall, trim, accent, glass, name } = style;
    const shutter = type === 'shutter';
    const arches = type === 'arches';
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Brick courses and panel seams remain visible between the bays.
    ctx.fillStyle = 'rgba(14,17,19,.20)';
    for (let y = 21; y < h; y += 8) {
      ctx.fillRect(0, y, w, 1);
      for (let x = y % 16; x < w; x += 18) ctx.fillRect(x, y, 1, 8);
    }

    const bays = shutter ? 3 : 4;
    const bayWidth = (w - 16) / bays;
    for (let i = 0; i < bays; i++) {
      const x = 8 + i * bayWidth + 4;
      const width = bayWidth - 8;
      const y = 32;
      ctx.fillStyle = trim;
      if (arches) {
        ctx.beginPath();
        ctx.roundRect(x, y, width, 57, [20, 20, 2, 2]);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, width, 57);
      }

      if (shutter) {
        ctx.fillStyle = glass;
        ctx.fillRect(x + 4, y + 5, width - 8, 47);
        for (let k = y + 8; k < 83; k += 4) {
          ctx.fillStyle = '#24282c';
          ctx.fillRect(x + 4, k, width - 8, 1);
          ctx.fillStyle = 'rgba(225,236,230,.20)';
          ctx.fillRect(x + 4, k + 1, width - 8, 1);
        }
        ctx.fillStyle = accent;
        ctx.fillRect(x + 4, 79, width - 8, 3);
        continue;
      }

      const reflection = ctx.createLinearGradient(x, y, x + width, 87);
      reflection.addColorStop(0, accent);
      reflection.addColorStop(.29, glass);
      reflection.addColorStop(1, trim);
      ctx.fillStyle = reflection;
      if (arches) {
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, width - 8, 49, [16, 16, 1, 1]);
        ctx.fill();
      } else {
        ctx.fillRect(x + 4, y + 4, width - 8, 49);
      }
      ctx.fillStyle = trim;
      ctx.fillRect(x + width / 2 - 1, y + 8, 2, 42);
      ctx.fillRect(x + 4, y + 26, width - 8, 2);
      ctx.fillStyle = 'rgba(255,238,206,.18)';
      ctx.fillRect(x + 7, y + 31, (width - 14) * .55, 9);
      if (type === 'marquee') {
        ctx.fillStyle = accent;
        ctx.fillRect(x + 6, 41 + (i % 2) * 12, 10, 2);
      }
    }

    ctx.fillStyle = trim;
    ctx.fillRect(0, 4, w, 21);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 5, w, 2);
    ctx.fillRect(0, 23, w, 2);
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, w / 2, 19, w - 22);
  });
}

export function createDistrictFronts(district, { night, canvasTex, put }) {
  const styles = FRONTS[district].map((style) => ({
    ...style,
    facade: () => new THREE.MeshStandardMaterial({ map: facadeTexture(canvasTex, style), roughness: .82 }),
    surround: () => new THREE.MeshStandardMaterial({ color: style.wall, roughness: .9 }),
    trimMaterial: () => new THREE.MeshStandardMaterial({ color: style.trim, roughness: .78 }),
    accentMaterial: () => night
      ? new THREE.MeshBasicMaterial({ color: style.accent, toneMapped: false })
      : new THREE.MeshStandardMaterial({ color: style.accent, roughness: .7 }),
  }));

  return function addFront(frame, w, d, height, side, position, variant, canopy) {
    const choice = Math.abs(Math.floor(position.x / 47) * 13 + Math.floor(position.z / 61) * 7 + variant) % styles.length;
    const style = styles[choice];
    const key = 'district-front-' + choice;
    const edge = side * (w / 2 + .12);
    const box = (suffix, mat, width, h, depth, x, y, z) => {
      put(key + suffix, mat, new THREE.BoxGeometry(width, h, depth).translate(x, y, z), frame);
    };
    box('-wall', style.surround, w + .18, height, d + .18, 0, height / 2, 0);
    const face = new THREE.PlaneGeometry(d - .2, height - .20)
      .rotateY(side * Math.PI / 2).translate(edge, height / 2, 0);
    put(key, style.facade, face, frame);
    box('-trim', style.trimMaterial, .32, .23, d, edge, .23, 0);

    if (style.type === 'shutter' || style.type === 'columns') {
      const span = d * .43;
      for (const z of [-span, 0, span]) {
        box('-trim', style.trimMaterial, .3, height - .35, .29, edge, height / 2, z);
      }
    }

    if (canopy && style.type === 'marquee') {
      // Blade signs frame the marquee without adding separate light sources.
      for (const z of [-d * .37, d * .37]) {
        box('-trim', style.trimMaterial, .64, 4.2, .62, edge + side * .18, 5.26, z);
        box('-accent', style.accentMaterial, .066, 3.8, .43, edge + side * .52, 5.26, z);
      }
    } else if (canopy && district === 'port' && style.type === 'shutter') {
      for (const z of [-d * .43, d * .43]) {
        box('-accent', style.accentMaterial, .32, .22, .29, edge + side * .18, 3.58, z);
      }
    }

    if (style.type === 'arches') {
      // A row of colored tile strips reads as a small clay awning from road level.
      for (let row = 0; row < 3; row++) {
        box('-trim', style.trimMaterial, .31, .13, d + .19, edge + side * (.14 + .29 * row), 4.55 - .15 * row, 0);
        box('-accent', style.accentMaterial, .051, .04, d + .25, edge + side * (.27 + .29 * row), 4.62 - .15 * row, 0);
      }
    } else if (style.type === 'marquee' || canopy) {
      const depth = style.type === 'marquee' ? 1.47 : .95;
      box('-trim', style.trimMaterial, depth, .26, d * .84, edge + side * depth / 2, 3.29, 0);
      box('-accent', style.accentMaterial, .095, .09, d * .84, edge + side * depth, 3.29, 0);
    }
  };
}
