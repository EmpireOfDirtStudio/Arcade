// One bounded progression curve for pursuit and countermeasures.
export function difficultyForWave(wave){
 const level=Math.min(10,Math.max(0,Math.floor(Number.isFinite(wave)?wave:1)-1));
 return Object.freeze({
  level,pull:1.9+.21*level,maxSpeed:5.8+.31*level,
  spawnMin:3.2+.27*level,spawnMax:4.6+.27*level,
  spread:.45-.018*level,
  dropMin:9-.3*level,dropMax:13-.5*level,
  powerDuration:8+.4*level,pulseRadius:7+.25*level,pulseCap:6+Math.floor(level*.4)
 });
}
