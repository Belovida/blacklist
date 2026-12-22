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
      [[0,0],[0,240],[30,350],[130,400],[236,366],[296,444],[284,560],[352,640],[458,610],[490,502],[434,400],[446,290],[558,240],[592,112],[500,20],[382,58],[286,8],[298,-118],[210,-210],[80,-212],[5,-130]]],
  ],
  port: [
    ['drydock', 'Сухой док', 'Dry Dock', 'Широкий разгон вдоль складов, затем повороты между погрузочными дворами.', 'Accelerate past warehouses before weaving through freight yards.',
      [[0,0],[0,250],[0,386],[62,458],[162,450],[212,370],[214,232],[262,164],[346,164],[394,234],[396,380],[448,460],[556,464],[622,388],[618,220],[600,50],[610,-86],[540,-180],[402,-190],[272,-132],[142,-200],[32,-178]]],
    ['breakwater', 'Волнолом', 'Breakwater', 'Длинная дуга вдоль воды и короткие прямые в глубине порта.', 'A long arc along the water meets short straights inside the port.',
      [[0,0],[0,260],[40,362],[150,402],[330,396],[520,402],[690,406],[748,356],[728,294],[655,278],[520,286],[405,276],[336,210],[384,122],[500,88],[560,-14],[500,-132],[362,-172],[250,-112],[140,-150],[92,-238],[20,-206]]],
  ],
  hills: [
    ['ridge', 'Верхний Мирадор', 'Mirador Ridge', 'Плавный подъём к гребню сменяется серией тесных поворотов.', 'A sweeping approach to the ridge gives way to a tight sequence.',
      [[0,0],[0,225],[0,335],[95,435],[225,410],[320,495],[460,410],[404,300],[500,235],[430,130],[318,132],[290,40],[380,-40],[330,-150],[200,-150],[85,-246],[2,-168]]],
    ['cypress', 'Кипарисовые виражи', 'Cypress Bends', 'Связки попеременно выводят к виллам и к берегу.', 'Alternating bends take you past villas and back along the coast.',
      [[0,0],[0,200],[32,304],[130,338],[330,328],[420,346],[446,408],[386,460],[205,454],[112,480],[94,546],[150,602],[330,606],[480,592],[562,520],[566,380],[540,236],[450,182],[300,200],[212,160],[220,72],[330,40],[460,50],[540,-30],[490,-150],[340,-182],[190,-140],[90,-212],[8,-150]]],
  ],
  highway: [
    ['salt', 'Соляная миля', 'Salt Mile', 'Две длинные прямые и широкие развороты на окраине пустыни.', 'Two long straights and wide turns on the desert fringe.',
      [[0,0],[0,330],[0,600],[60,694],[170,704],[238,622],[238,480],[272,378],[360,346],[440,420],[452,560],[505,668],[606,682],[684,600],[692,400],[682,150],[640,-60],[540,-190],[370,-232],[180,-226],[48,-168]]],
    ['junction', 'Развязка 101', 'Junction 101', 'Быстрое шоссе с ломаной связкой съездов.', 'Fast highway interrupted by a sequence of interchange ramps.',
      [[0,0],[0,275],[0,530],[125,625],[415,625],[490,520],[425,405],[555,355],[645,245],[580,80],[640,-85],[460,-235],[190,-260],[0,-170]]],
  ],
  vista: [
    ['backlot', 'Киноквартал', 'Studio Backlot', 'Прямые у павильонов и тесные повороты между кварталами.', 'Straight runs past soundstages and tight corners between blocks.',
      [[0,0],[0,245],[0,360],[100,450],[295,435],[390,505],[530,420],[495,310],[395,285],[445,170],[560,115],[550,-75],[400,-135],[325,-260],[110,-235],[0,-160]]],
    ['neon', 'Неоновая дуга', 'Neon Mile', 'Широкая дуга бульвара заканчивается резкими поворотами за клубами.', 'A boulevard sweep ends in sharp turns behind the clubs.',
      [[0,0],[0,300],[0,610],[36,690],[104,694],[138,616],[134,420],[146,256],[216,194],[320,212],[420,300],[540,290],[600,180],[560,50],[432,8],[332,-80],[202,-92],[104,-190],[15,-150]]],
  ],
  railyard: [
    ['freight', 'Площадь Санта-Лусия', 'Santa Lucia Plaza', 'Длинная прямая вдоль аркад и две тесные связки за площадью.', 'The arcade straight leads to two tight turns beyond the square.',
      [[0,0],[0,260],[0,470],[115,525],[300,520],[345,415],[475,425],[560,290],[515,160],[590,45],[545,-95],[400,-120],[330,-240],[125,-240],[0,-160]]],
    ['depot', 'Улица Гончаров', 'Pottery Row', 'Прямые под разгон и повороты у старых мастерских.', 'Acceleration zones linked by turns at the pottery workshops.',
      [[0,0],[0,200],[0,312],[64,372],[178,374],[238,434],[242,520],[304,580],[418,580],[478,518],[480,404],[424,338],[366,276],[388,204],[480,182],[540,110],[528,-22],[458,-88],[342,-92],[268,-160],[160,-214],[40,-178]]],
  ],
  spillway: [
    ['canal', 'Мыс Санта-Роза', 'Santa Rosa Point', 'Быстрый береговой участок и шикана у мотеля.', 'A quick shore run and a chicane by the motel.',
      [[0,0],[0,260],[-28,420],[40,560],[180,602],[288,540],[304,420],[392,342],[520,370],[604,474],[728,480],[782,370],[722,250],[592,208],[524,110],[598,0],[578,-130],[450,-190],[322,-124],[190,-190],[42,-168]]],
    ['mesa', 'Красная гряда', 'Red Mesa', 'Длинные дуги над океаном и тесный заключительный сектор.', 'Long sweeps above the ocean with a tight closing sector.',
      [[0,0],[0,280],[32,440],[140,540],[288,540],[370,450],[332,332],[236,250],[242,142],[348,100],[450,182],[502,330],[602,430],[718,390],[742,250],[664,120],[640,-30],[540,-150],[384,-132],[276,-62],[172,-160],[62,-218],[5,-130]]],
  ],
  pier: [
    ['boardwalk', 'Променад Пасифик', 'Pacific Boardwalk', 'Повороты в пляжных кварталах и длинная дуга вдоль океана.', 'Beach-block corners with a long arc by the ocean.',
      [[0,0],[0,235],[0,350],[110,470],[265,450],[325,350],[450,400],[565,320],[590,185],[585,-20],[500,-165],[355,-230],[240,-165],[110,-250],[0,-160]]],
    ['marina', 'Яхтенная гавань', 'Marina Run', 'Длинный променад, два разворота и короткая финальная связка.', 'A long promenade, two wide turns and a short closing sequence.',
      [[0,0],[0,260],[0,500],[68,600],[200,612],[270,530],[254,410],[314,330],[430,342],[500,440],[610,450],[670,350],[620,240],[506,190],[484,80],[570,-12],[558,-130],[440,-190],[304,-152],[206,-66],[116,-150],[22,-190]]],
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
        gap: Math.max(.03, base.gap + density), sprintFraction: index === 0 ? .68 : .78,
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
