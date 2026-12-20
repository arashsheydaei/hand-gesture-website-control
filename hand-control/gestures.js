// Screen-independent pinch measurement; use image aspect ratio, not CSS pixels.
export function pinchRatio(points, aspect = 4 / 3) {
  const distance = (a,b) => Math.hypot((a.x-b.x)*aspect,a.y-b.y);
  const palm = (distance(points[0],points[9]) + distance(points[5],points[17])) / 2;
  return palm > .015 ? distance(points[4],points[8]) / palm : Infinity;
}
export function mirrorPoint(point, bounds) {
  return {x: bounds.left + (1-Math.max(0,Math.min(1,point.x)))*bounds.width,
          y: bounds.top + Math.max(0,Math.min(1,point.y))*bounds.height};
}
export class PinchGate {
  constructor() { this.reset(); }
  reset() { this.armed=false; this.closed=false; this.since=null; this.releaseSince=null; this.candidate=null; }
  update(ratio,time,target) {
    if (ratio > .56) {
      this.since=null; this.candidate=null;
      this.releaseSince ??= time;
      if(time-this.releaseSince>=90) {this.closed=false;this.armed=true;}
      return null;
    }
    this.releaseSince=null;
    if(!this.armed||this.closed) return null;
    if(ratio < .32) {
      if(this.since===null) {this.since=time;this.candidate=target;}
      if(this.candidate!==target) {this.closed=true;this.armed=false;return null;}
      if(time-this.since>=120) {this.closed=true;this.armed=false;return this.candidate;}
    } else {this.since=null;this.candidate=null;}
    return null;
  }
}

// Joint angles avoid depending on hand rotation in the camera image.
export function scrollPose(points) {
  const straight=(a,b,c)=>{
    const u={x:points[a].x-points[b].x,y:points[a].y-points[b].y,z:(points[a].z||0)-(points[b].z||0)};
    const v={x:points[c].x-points[b].x,y:points[c].y-points[b].y,z:(points[c].z||0)-(points[b].z||0)};
    return (u.x*v.x+u.y*v.y+u.z*v.z)/(Math.hypot(u.x,u.y,u.z)*Math.hypot(v.x,v.y,v.z)||1)<-.8;
  };
  return straight(5,6,8)&&straight(9,10,12)&&!straight(13,14,16)&&!straight(17,18,20);
}
export function controlPoint(point) {
  // Reach screen edges without moving fingertips outside the camera frame.
  return {x:Math.max(0,Math.min(1,(point.x-.12)/.76)),y:Math.max(0,Math.min(1,(point.y-.12)/.76))};
}
export function scrollSpeed(offset) {
  return Math.sign(offset)*Math.min(850,Math.max(0,Math.abs(offset)-.035)*2400);
}
