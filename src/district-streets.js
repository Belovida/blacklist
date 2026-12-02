import * as THREE from 'three';

export const DISTRICT_SURFACES = {
  railyard: { asphalt: 0x78838a, sidewalk: 0x827c71, curb: ['#d49a48', '#3a4247'], roughness: .69 },
  spillway: { asphalt: 0xa7a09a, sidewalk: 0xc0b5a0, curb: ['#75887d', '#ddd4be'], roughness: .91 },
  pier: { asphalt: 0x858d8c, sidewalk: 0xc0b3a5, curb: ['#3f8389', '#ead8b8'], roughness: .79 },
  downtown: { asphalt: 0xa1a5ac, sidewalk: 0xd9d4cc, curb: ['#e8202a', '#f4f1e8'], roughness: .85 },
  port: { asphalt: 0x7f909d, sidewalk: 0x929794, curb: ['#c68c35', '#313a3f'], roughness: .52 },
  hills: { asphalt: 0x9b9d96, sidewalk: 0xd8c8a9, curb: ['#456f65', '#ebdfc6'], roughness: .88 },
  highway: { asphalt: 0xa99b8a, sidewalk: 0xb7a28b, curb: ['#85684b', '#d3b998'], roughness: .94 },
  vista: { asphalt: 0x83809a, sidewalk: 0xb1a1bc, curb: ['#a53469', '#ddd6e1'], roughness: .49 },
};

const FRONTS = {
  railyard: [
    { name: 'WEST YARD FREIGHT', type: 'shutter', wall: '#746c60', trim: '#463b39', accent: '#ffad68', glass: '#62666b' },
    { name: 'PACIFIC RAIL DEPOT', type: 'columns', wall: '#788891', trim: '#344c5c', accent: '#b4d9e2', glass: '#446175' },
    { name: 'LOCOMOTIVE SHOP', type: 'shutter', wall: '#a0856c', trim: '#493e31', accent: '#e2b56f', glass: '#65655a' },
  ],
  spillway: [
    { name: 'WATER DISTRICT', type: 'columns', wall: '#abaa8b', trim: '#626b57', accent: '#d5e5ae', glass: '#62746e' },
    { name: 'PUMP STATION 04', type: 'shutter', wall: '#aea292', trim: '#4d5246', accent: '#e1bb75', glass: '#6f7567' },
    { name: 'CHANNEL SUPPLY', type: 'glass', wall: '#aaa58d', trim: '#725e46', accent: '#e0b587', glass: '#677a70' },
  ],
  pier: [
    { name: 'PACIFIC PIER', type: 'arches', wall: '#d8c5a2', trim: '#456863', accent: '#f5d7a0', glass: '#527e86' },
    { name: 'TIDEPOOL CAFE', type: 'glass', wall: '#d1a994', trim: '#824d52', accent: '#ffd496', glass: '#596e83' },
    { name: 'BOARDWALK ARCADE', type: 'marquee', wall: '#8d8b97', trim: '#3d485f', accent: '#e9b6a8', glass: '#597382' },
  ],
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

const STREETS = {
  railyard: [
    ['Switchyard Row', 'service', 0x85786d, 0xd89d4c],
    ['Depot Avenue', 'boulevard', 0x959a98, 0x86abba],
    ['Freight Gate', 'service', 0x848a8b, 0xbb744b],
    ['Machine Shop Lane', 'commercial', 0x95816c, 0xa7b8ad],
  ],
  spillway: [
    ['Pump House Road', 'service', 0xa8aa97, 0xd3a66d],
    ['Channel Drive', 'boulevard', 0xbfb49d, 0x779a95],
    ['Stonebank Court', 'garden', 0xbab59f, 0x8e986d],
    ['Maintenance Way', 'service', 0x9e9b8a, 0xb99253],
  ],
  pier: [
    ['Tidepool Lane', 'commercial', 0xb6a59b, 0xea987f],
    ['Pacific Promenade', 'boulevard', 0xc6b89e, 0x6ba7a6],
    ['Seabreeze Court', 'garden', 0xb8bda8, 0x7fae94],
    ['Marina Access', 'service', 0x989d9f, 0xf2b56a],
  ],
  downtown: [
    ['Foundry Lane', 'service', 0x978f84, 0xd58c53],
    ['Civic Avenue', 'boulevard', 0xb3adb0, 0x56aebc],
    ['San Ardo Plaza', 'garden', 0xc3b8a3, 0x818e59],
    ['Market Street', 'commercial', 0xb5a18a, 0xdc7660],
  ],
  port: [
    ['Pier Access', 'service', 0x878d8e, 0xe5a24d],
    ['Cold Storage Road', 'service', 0x788388, 0x79a7b1],
    ['Customs Way', 'boulevard', 0x9d9d91, 0xddbb6d],
    ['Mariners Row', 'commercial', 0x9d8f7e, 0x7ec4a9],
  ],
  hills: [
    ['Ocean Terrace', 'garden', 0xcac0a7, 0x93ae7e],
    ['Cypress Drive', 'garden', 0xb1bca4, 0x648c76],
    ['Mirador Steps', 'boulevard', 0xd8c3ab, 0xb27e58],
    ['Juniper Court', 'commercial', 0xbca591, 0xc68c58],
  ],
  highway: [
    ['Old Stage Road', 'service', 0xb3a18a, 0xd19554],
    ['Service Spur', 'service', 0x9f988c, 0xe8aa53],
    ['Sunset Strip', 'commercial', 0xb6a38c, 0xe88d6b],
    ['Mesa Road', 'boulevard', 0xbfb29c, 0x8f9176],
  ],
  vista: [
    ['Neon Row', 'commercial', 0x9f8eab, 0xff59a8],
    ['Studio Backlot', 'service', 0x858697, 0x6bcde4],
    ['Cinema Avenue', 'boulevard', 0xa591b3, 0xfba767],
    ['Palm Court', 'garden', 0xa4ada4, 0x83d0b2],
  ],
};

export function streetStyle(district, index) {
  const [name, type, sidewalk, accent] = STREETS[district][index % STREETS[district].length];
  return { name, type, sidewalk, accent };
}

export function addCrossStreetFeatures({ road, index, profile, night, halfWidth, clear, transform, put, canvasTex }) {
  const { name, type, accent } = profile;
  const key = 'local-street-' + index;
  const trim = () => new THREE.MeshStandardMaterial({ color: 0x3a4349, roughness: .83 });
  const foliage = () => new THREE.MeshStandardMaterial({ color: 0x657c54, roughness: .9 });
  const paint = () => new THREE.MeshStandardMaterial({ color: accent, roughness: .69,
    emissive: accent, emissiveIntensity: night ? .24 : 0 });
  const sign = () => new THREE.MeshBasicMaterial({
    map: canvasTex(256, 64, (c, w, h) => {
      c.fillStyle = '#152126'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#abbfc3'; c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#f3eddf'; c.font = 'bold 23px sans-serif'; c.textAlign = 'center';
      c.fillText(name.toUpperCase(), w / 2, 40, w - 26);
    }),
  });
  function roadside(t, side) {
    const offset = (halfWidth + 3.45) * side;
    const x = road.ax + road.dx * t + road.dz * offset;
    const z = road.az + road.dz * t - road.dx * offset;
    return clear(x, z) ? transform(x, .5, z, road.ang) : null;
  }
  function box(frame, suffix, mat, w, h, d, x, y, z) {
    put(key + suffix, mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), frame);
  }
  for (const end of [1, -1]) {
    const frame = [14, 22, 34, 46]
      .map((t) => roadside(end > 0 ? t : road.len - t, end)).find(Boolean);
    if (!frame) continue;
    box(frame, '-trim', trim, .13, 3.6, .13, 0, 1.8, 0);
    box(frame, '-trim', trim, 3.6, .67, .18, 0, 3.32, 0);
    const face = new THREE.PlaneGeometry(3.48, .58)
      .rotateY(end > 0 ? Math.PI : 0).translate(0, 3.32, -end * .10);
    put(key + '-sign', sign, face, frame);
  }

  for (let t = 43, block = 0; t < road.len - 43; t += 61, block++) {
    const side = block % 2 ? 1 : -1;
    const frame = roadside(t, side);
    if (!frame) continue;
    switch (type) {
      case 'garden':
        box(frame, '-trim', trim, 1.1, .34, 4.1, 0, .17, 0);
        for (const z of [-1.25, 0, 1.25]) {
          const shrub = new THREE.IcosahedronGeometry(.58, 0).scale(.86, .78, 1).translate(0, .58, z);
          put(key + '-foliage', foliage, shrub, frame);
        }
        break;
      case 'service':
        for (const z of [-2.5, 0, 2.5]) {
          box(frame, '-trim', trim, .23, .94, .23, 0, .47, z);
          box(frame, '-paint', paint, .25, .18, .25, 0, .82, z);
        }
        break;
      case 'boulevard':
        for (const z of [-1.1, 1.1]) box(frame, '-trim', trim, .4, .47, .14, 0, .24, z);
        box(frame, '-paint', paint, .6, .11, 2.92, 0, .52, 0);
        box(frame, '-trim', trim, .13, .52, 2.84, side * .28, .8, 0);
        break;
      case 'commercial':
        box(frame, '-trim', trim, .39, 2.65, 1.26, 0, 1.325, 0);
        box(frame, '-paint', paint, .42, 1.6, .92, 0, 1.6, 0);
        break;
    }
  }
}
