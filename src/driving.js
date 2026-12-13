// Arcade chassis. Mass in kg, indicated power in hp. No real-world marques.
const rows = {
 tuner:['RWD',1280,224], muscle:['RWD',1730,366], lilvee:['FWD',1040,184], doc:['AWD',1480,283],
 twins:['RWD',1320,265], ghost:['AWD',1370,269], viper:['RWD',1120,234], senator:['RWD',2060,472],
 jackal:['AWD',1850,414], hollywood:['RWD',1430,350], hatch90:['FWD',955,145], wedge80:['RWD',1180,201],
 rally:['AWD',1390,287], pickup:['AWD',1960,382], hotrod:['FWD',1090,213], widebody:['RWD',1355,289],
 gt2k:['AWD',1530,366], neon:['FWD',1260,218], touge:['RWD',1010,190], stripe:['RWD',1680,376],
 drifter:['RWD',1210,242], graphite:['AWD',1590,351], exotic:['RWD',1395,444], gangvan:['RWD',2240,330],
 nightsedan:['AWD',1520,304], dragtruck:['RWD',1810,455], jade:['AWD',1460,341], steelgt:['AWD',1405,498],
 bronzefast:['RWD',1640,337], timeattack:['FWD',1140,269], hyper:['AWD',1550,486]
};
export const chassis = Object.fromEntries(Object.entries(rows).map(([id,[drive,mass,hp]])=>{
 const balance = Math.sqrt(1300/mass);
 return [id,{drive,mass,hp,
   torque:Math.min(1.16,.77+1.3*hp/mass),
   agility:.65+.35*balance,
   brakes:27+7*balance,
   launch:drive==='AWD'?1.13:drive==='FWD'?1:.96,
   grip:drive==='AWD'?1.08:drive==='FWD'?1.02:.96
 }];
}));
export function draftPower(p,field,fx,fz){
 if(p.speed<24)return 0;
 let best=0;
 for(const car of field){
   if(car.out||car.speed<20||Math.cos(car.h-p.h)<.85)continue;
   const x=car.x-p.x,z=car.z-p.z,ahead=x*fx+z*fz;
   if(ahead>5&&ahead<42)best=Math.max(best,(42-ahead)/37*Math.max(0,1-Math.abs(x*fz-z*fx)/3.4));
 }
 return best;
}
export const drivers={
 ram:[1.25,.94,.53], fans:[.6,1,.7], twins:[.64,1,.55], touge:[.1,1.12,.44],
 senator:[.25,1,.78], jackal:[.96,1.03,.82], diablo:[.66,1.09,.71]
};
export function handling(car,wet,setup,tires,speed,gas){
 const drift=setup==='slide',grip=setup==='grip';
 const rain=wet?(car.drive==='AWD'?.94:.86):1;
 const high=Math.min(1,Math.abs(speed)/52);
 return {
   lateral:car.grip*rain*(drift?.76:grip?1.16:1)*(1+.035*tires),
   yaw:car.agility*(1+.08*tires)*(drift?1.07:grip?.98:1)*(gas&&car.drive==='FWD'?1-.12*high:1),
   brake:car.brakes*rain,
   pull:car.torque*(1+(car.launch-1)*(1-high))*(1-(1-rain)*(1-high))
 };
}
