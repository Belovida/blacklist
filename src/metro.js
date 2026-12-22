// The city loop is a single continuous spline. Existing sector keys keep save files compatible.
export const boroughs=['vista','downtown','railyard','hills','highway','spillway','pier','port'];
export const zoneAt=(i,n)=>boroughs[Math.floor(((i/n+.018)%1+1)%1*8)];
export function rebuild(d,en){
 const L=(a,b)=>en?b:a;
 const set=(id,name,english,ru,desc,ctrl,attrs)=>Object.assign(d[id],{name:L(name,english),short:english.toUpperCase(),desc:L(ru,desc),ctrl},attrs);
 set('railyard','Старый город','Old Town','Площадь Санта-Лусия, аркады и узкие повороты за рынком.','Santa Lucia square, arcades and tight turns behind the market.',
 [[0,0],[0,235],[60,305],[185,320],[205,450],[335,480],[405,390],[372,280],[490,238],[472,105],[365,70],[338,-65],[195,-95],[155,-188],[35,-165]],{kind:'city',gap:.12,hMul:.24,row2:.15,overpass:false,palms:.51,time:'dusk'});
 set('spillway','Берег Мирадор','Mirador Coast','Мотель над прибоем. На спуске к океану держи внутреннюю дугу.','A motel above the surf. Hug the inside line on the descent.',
 [[0,0],[0,145],[-52,275],[-30,388],[104,500],[220,480],[295,390],[410,455],[525,388],[490,225],[555,98],[480,15],[355,78],[270,-12],[338,-155],[185,-255],[44,-174]],{kind:'villa',gap:.53,hMul:.21,row2:.09,sand:false,ocean:true,overpass:false,palms:.84,time:'dusk'});
 Object.assign(d.pier,{name:L('Неоновый пирс','Neon Pier'),short:'NEON PIER',time:'neon'});
 d.vista.ctrl=[[0,0],[0,154],[68,285],[240,330],[320,440],[456,412],[475,256],[380,160],[420,38],[541,-38],[422,-165],[215,-110],[94,-211],[0,-149]];
 d.downtown.ctrl=[[0,0],[0,260],[90,368],[302,368],[338,260],[497,234],[540,125],[466,0],[535,-168],[340,-240],[230,-160],[105,-210],[0,-118]];
 d.port.ctrl=[[0,0],[0,284],[116,350],[168,478],[358,455],[385,348],[267,250],[327,145],[500,155],[531,-31],[410,-138],[268,-93],[216,-197],[46,-170]];
 d.hills.ctrl=[[0,0],[-72,142],[18,245],[-33,363],[97,450],[225,405],[139,245],[241,201],[329,315],[452,218],[342,83],[451,-38],[300,-125],[197,-42],[126,-192],[4,-157]];
 d.highway.ctrl=[[0,0],[0,300],[0,540],[62,650],[190,682],[330,650],[415,560],[395,452],[300,398],[258,306],[330,222],[470,212],[590,150],[628,10],[560,-120],[425,-172],[318,-118],[215,-150],[130,-238],[32,-188]];
 d.pier.ctrl=[[0,0],[0,240],[54,435],[279,503],[448,418],[428,268],[530,166],[496,35],[327,-10],[241,-154],[120,-229],[5,-140]];
 for(const [id,ru,english] of [['hills','Закатные холмы','Sunset Hills'],['port','Грузовой порт','Industrial Port'],['highway','Магистраль 101','Interstate 101']]){
  Object.assign(d[id],{name:L(ru,english),short:english.toUpperCase()});
 }
 d.sunrise={...d.vista,region:'vista',id:'sunrise',name:L('Весь Сан-Ардо','Across San Ardo'),short:'SAN ARDO',desc:L('От Висты через восемь районов до финиша у башен.','Race through all eight districts and back to the Vista towers.'),expansion:true,seed:83,gap:.12,hMul:.55,row2:.24,
  ctrl:[[-300,0],[-300,225],[-265,405],[-305,558],[-195,694],[-12,692],[44,578],[163,616],[245,753],[380,703],[348,577],[475,538],[545,648],[721,533],[785,398],[785,98],[733,-45],[811,-199],[755,-355],[604,-407],[514,-310],[440,-398],[283,-470],[90,-455],[-46,-368],[-211,-396],[-315,-259]]};
}
