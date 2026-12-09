import * as THREE from 'three';

export const WORLD_SCALE = 1.35;

// Coordinates on the city atlas, with two streetscapes adjoining each original district.
export const CITY_ZONES = {
  downtown: [46, 47, '#fdb053'],
  vista: [66, 30, '#ec85a9'],
  hills: [30, 24, '#b8cf84'],
  highway: [83, 23, '#f0aa64'],
  spillway: [82, 58, '#d7b982'],
  railyard: [63, 70, '#a8b7cc'],
  port: [47, 83, '#80c9d4'],
  pier: [21, 64, '#8bd1d0'],
};

const SECTORS = {
  downtown: [
    ['civic', 'Кольцо Сивик', 'Civic Loop', 'Резкие повороты вокруг правительственного квартала.', 'Tight corners around the civic district.',
      [[0,0],[0,210],[0,350],[145,395],[255,340],[235,215],[380,195],[415,90],[510,40],[465,-105],[355,-150],[235,-115],[130,-235],[0,-165]]],
    ['market', 'Южный рынок', 'South Market', 'Быстрая улица переходит в тесную связку за рынком.', 'A fast boulevard feeds a tight sequence behind the market.',
      [[0,0],[0,240],[0,355],[110,510],[275,495],[310,385],[425,385],[490,280],[435,190],[535,95],[510,-95],[360,-170],[270,-265],[85,-270],[0,-160]]],
  ],
  port: [
    ['drydock', 'Сухой док', 'Dry Dock', 'Широкий разгон вдоль складов, затем повороты между погрузочными дворами.', 'Accelerate past warehouses before weaving through freight yards.',
      [[0,0],[0,260],[0,405],[120,485],[400,485],[560,435],[565,350],[445,295],[455,200],[580,160],[585,-35],[475,-215],[205,-222],[0,-165]]],
    ['breakwater', 'Волнолом', 'Breakwater', 'Длинная дуга вдоль воды и короткие прямые в глубине порта.', 'A long arc along the water meets short straights inside the port.',
      [[0,0],[0,230],[0,390],[100,465],[290,500],[475,415],[570,260],[535,105],[570,-55],[455,-165],[290,-210],[215,-115],[105,-260],[0,-165]]],
  ],
  hills: [
    ['ridge', 'Верхний Мирадор', 'Mirador Ridge', 'Плавный подъём к гребню сменяется серией тесных поворотов.', 'A sweeping approach to the ridge gives way to a tight sequence.',
      [[0,0],[0,225],[0,335],[95,435],[225,410],[320,495],[460,410],[400,300],[500,235],[430,120],[315,130],[365,-30],[226,-165],[85,-250],[0,-170]]],
    ['cypress', 'Кипарисовые виражи', 'Cypress Bends', 'Связки попеременно выводят к виллам и к берегу.', 'Alternating bends take you past villas and back along the coast.',
      [[0,0],[0,220],[0,360],[125,465],[240,400],[195,290],[300,235],[390,320],[500,230],[440,85],[515,-90],[365,-235],[230,-195],[105,-245],[0,-175]]],
  ],
  highway: [
    ['salt', 'Соляная миля', 'Salt Mile', 'Две длинные прямые и широкие развороты на окраине пустыни.', 'Two long straights and wide turns on the desert fringe.',
      [[0,0],[0,270],[0,520],[125,645],[430,640],[645,520],[665,320],[650,90],[595,-160],[470,-265],[245,-265],[85,-250],[0,-175]]],
    ['junction', 'Развязка 101', 'Junction 101', 'Быстрое шоссе с ломаной связкой съездов.', 'Fast highway interrupted by a sequence of interchange ramps.',
      [[0,0],[0,275],[0,530],[125,625],[415,625],[490,520],[425,405],[555,355],[645,245],[580,80],[640,-85],[460,-235],[190,-260],[0,-170]]],
  ],
  vista: [
    ['backlot', 'Киноквартал', 'Studio Backlot', 'Прямые у павильонов и тесные повороты между кварталами.', 'Straight runs past soundstages and tight corners between blocks.',
      [[0,0],[0,245],[0,360],[100,450],[295,435],[390,505],[530,420],[495,310],[395,285],[445,170],[560,115],[550,-75],[400,-135],[325,-260],[110,-235],[0,-160]]],
    ['neon', 'Неоновая дуга', 'Neon Mile', 'Широкая дуга бульвара заканчивается резкими поворотами за клубами.', 'A boulevard sweep ends in sharp turns behind the clubs.',
      [[0,0],[0,240],[0,365],[100,475],[265,525],[460,495],[560,365],[590,215],[515,70],[420,15],[470,-135],[375,-240],[240,-180],[120,-268],[0,-160]]],
  ],
  railyard: [
    ['freight', 'Северный грузовой парк', 'North Freight Yard', 'Длинная прямая у путей и две тесные связки у ангаров.', 'A long trackside straight meets two narrow sequences beside hangars.',
      [[0,0],[0,260],[0,470],[115,525],[300,520],[345,415],[475,425],[560,290],[515,160],[590,45],[545,-95],[400,-120],[330,-240],[125,-240],[0,-160]]],
    ['depot', 'Контейнерный терминал', 'Container Loop', 'Прямые под разгон и повороты на въездах в терминал.', 'Acceleration zones linked by turns at the terminal entrances.',
      [[0,0],[0,245],[0,370],[110,490],[400,490],[535,430],[585,285],[460,210],[550,125],[600,-40],[535,-205],[315,-230],[150,-215],[0,-165]]],
  ],
  spillway: [
    ['canal', 'Южный канал', 'South Canal', 'Быстрый береговой участок и шикана возле промзоны.', 'A quick canal-side run and a chicane by the industrial yards.',
      [[0,0],[0,250],[0,420],[125,545],[360,545],[545,510],[605,345],[510,260],[565,145],[640,35],[565,-125],[430,-205],[225,-245],[0,-170]]],
    ['mesa', 'Красная гряда', 'Red Mesa', 'Длинные дуги вдоль сухого водосброса и тесный заключительный сектор.', 'Long sweeps beside the dry spillway with a tight closing sector.',
      [[0,0],[0,250],[0,375],[100,500],[290,565],[480,530],[625,405],[665,245],[600,110],[520,65],[540,-100],[405,-205],[300,-155],[180,-268],[0,-165]]],
  ],
  pier: [
    ['boardwalk', 'Променад Пасифик', 'Pacific Boardwalk', 'Повороты в пляжных кварталах и длинная дуга вдоль океана.', 'Beach-block corners with a long arc by the ocean.',
      [[0,0],[0,235],[0,350],[110,470],[265,450],[325,350],[450,400],[565,320],[590,185],[585,-20],[500,-165],[355,-230],[240,-165],[110,-250],[0,-160]]],
    ['marina', 'Яхтенная гавань', 'Marina Run', 'Длинный променад, два разворота и короткая финальная связка.', 'A long promenade, two wide turns and a short closing sequence.',
      [[0,0],[0,240],[0,370],[120,520],[325,550],[505,515],[605,395],[620,215],[580,80],[620,-65],[495,-200],[360,-230],[275,-140],[145,-245],[0,-160]]],
  ],
};

export function expandDistricts(districts, language) {
  const choose = (ru, en) => language === 'en' ? en : ru;
  for (const [region, routes] of Object.entries(SECTORS)) {
    const base = districts[region];
    routes.forEach(([id, ru, en, descRu, descEn, ctrl], index) => {
      const density = index === 0 ? .07 : -.07;
      districts[id] = {
        ...base, id, region, expansion: true, seed: base.seed + 101 + index * 61,
        short: en.toUpperCase(), name: choose(ru, en), desc: choose(descRu, descEn), ctrl,
        stands: false, gap: Math.max(.03, base.gap + density), sprintFraction: index === 0 ? .68 : .78,
      };
    });
  }
}

export function createRoadCurve(district) {
  const points = district.ctrl.map(([x, z]) => new THREE.Vector3(x * WORLD_SCALE, 0, z * WORLD_SCALE));
  return new THREE.CatmullRomCurve3(points, true, 'centripetal');
}

const previews = new WeakMap();
export function roadPreview(district) {
  if (!previews.has(district)) {
    const curve = createRoadCurve(district);
    const points = curve.getSpacedPoints(96);
    const xs = points.map(p => p.x), zs = points.map(p => p.z);
    const bounds = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    previews.set(district, { points, bounds, length: curve.getLength() });
  }
  return previews.get(district);
}

export function drawRoadPreview(canvas, district, accent) {
  const { points, bounds: [minX, minZ, maxX, maxZ] } = roadPreview(district);
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const scale = Math.min((width - 40) / (maxX - minX), (height - 30) / (maxZ - minZ));
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  for (const [i, point] of points.entries()) {
    const x = width / 2 + (point.x - (minX + maxX) / 2) * scale;
    const y = height / 2 - (point.z - (minZ + maxZ) / 2) * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#0a1015';
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();
}
