import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../hand-control/gestures.js',import.meta.url),'utf8');
const {PinchGate,mirrorPoint,pinchRatio,scrollPose,controlPoint,scrollSpeed}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const gate=new PinchGate(),a='card-a',b='close';
assert.equal(gate.update(.2,0,a),null);assert.equal(gate.update(.2,200,a),null,'closed fingers on startup must not select');
gate.update(.8,300,a);gate.update(.8,400,a);gate.update(.2,410,a);assert.equal(gate.update(.2,500,a),null);assert.equal(gate.update(.2,535,a),a);
assert.equal(gate.update(.2,900,a),null,'holding pinch cannot repeat');gate.update(.8,1000,b);gate.update(.8,1100,b);gate.update(.2,1110,b);assert.equal(gate.update(.2,1240,b),b);
gate.reset();assert.equal(gate.update(.2,1500,a),null,'hand loss cancels and requires opening');gate.update(.8,1600,a);gate.update(.8,1700,a);gate.update(.2,1720,a);assert.equal(gate.update(.2,1900,b),null,'moving off candidate cancels selection');
assert.deepEqual(mirrorPoint({x:0,y:1},{left:10,top:20,width:300,height:500}),{x:310,y:520});assert.deepEqual(mirrorPoint({x:1,y:0},{left:10,top:20,width:300,height:500}),{x:10,y:20});
const points=Array.from({length:21},()=>({x:.5,y:.5}));points[0]={x:.5,y:.8};points[9]={x:.5,y:.5};points[5]={x:.3,y:.5};points[17]={x:.7,y:.5};points[4]={x:.5,y:.3};points[8]={x:.55,y:.3};const doubled=points.map(p=>({x:p.x*2,y:p.y*2}));assert(Math.abs(pinchRatio(points)-pinchRatio(doubled))<1e-10,'pinch ratio is scale invariant');
console.log('PASS: pinch confirmation, release hysteresis, no repeat, loss/reset, changed target, mirror mapping, scale invariance');

assert.deepEqual(controlPoint({x:.12,y:.88}),{x:0,y:1});
assert.equal(scrollSpeed(.02),0);assert.equal(scrollSpeed(-.02),-0);
assert(scrollSpeed(.2)>0&&scrollSpeed(-.2)<0);assert.equal(scrollSpeed(1),850);
const pose=Array.from({length:21},()=>({x:0,y:0,z:0}));
for(const [a,b,c]of[[5,6,8],[9,10,12]]){pose[a]={x:0,y:1};pose[b]={x:0,y:.5};pose[c]={x:0,y:0};}
for(const [a,b,c]of[[13,14,16],[17,18,20]]){pose[a]={x:0,y:1};pose[b]={x:0,y:.5};pose[c]={x:.1,y:.9};}
assert(scrollPose(pose),'two extended fingers and two folded fingers scroll');
pose[16]={x:0,y:0};assert(!scrollPose(pose),'three extended fingers must not scroll');
console.log('PASS: edge reach, scroll dead zone/direction/speed cap and two-finger pose isolation');
