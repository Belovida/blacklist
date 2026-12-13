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

// Closed-form damping keeps keyboard pulses and wheel centring consistent across FPS.
export function steerResponse(value,target,speed,dt,car,analog=false){
 const fast=Math.min(1,Math.abs(speed)/70);
 const rate=target===0?17:value*target<0?21:analog?19:14-6*fast;
 return value+(target-value)*(1-Math.exp(-dt*rate*car.agility))
}
export function slideState(s,dt,car,dyn,{forward:v,lateral,steer,gas,brake,hand,setup,help}){
 const angle=Math.atan2(lateral,Math.max(v,1)),degrees=Math.abs(angle)*57.296;
 // Heading grows to the left. Lateral velocity points right.
 const correcting=steer*lateral<0;
 if(s.gas&&!gas&&Math.abs(steer)>.44&&v>21&&!brake)s.lift=setup==='grip'?.04:.29;
 s.gas=gas;s.lift=Math.max(0,s.lift-dt);
 const throttle=gas&&car.drive==='RWD'&&setup==='slide'&&Math.abs(steer)>.65&&v>23;
 const forced=v>12&&(hand||throttle||s.lift>0);
 s.slip=forced?.38:Math.max(0,s.slip-dt);
 const slide=(forced||s.slip>0||s.active&&degrees>12&&gas&&Math.abs(steer)>.22)&&v>10;
 s.active=slide;
 const yaw=slide?(correcting?1.03:hand?1.42:1.21):1;
 const recovery=Math.max(0,degrees-28)/28;
 const yawAssist=slide?-angle*(.45+help*.55+recovery*1.62):0;
 const grip=slide?(car.drive==='FWD'?1.86:1.29)+(correcting?.55:0)+recovery*1.97+(gas?0:.55):7.42;
 const scale=Math.min(1,Math.abs(v)/9);
 const turn=(steer*(2.15-.98*Math.min(1,Math.abs(v)/66))*dyn.yaw*yaw+yawAssist)*scale*dt*Math.sign(v||1);
 return {turn,lateral:lateral*Math.exp(-grip*dyn.lateral*dt),angle:degrees,slide}
}
