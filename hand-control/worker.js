/* Classic worker: Emscripten's pinned WASM loader uses importScripts. */
let detector = null;
self.onmessage = async ({data}) => {
  if(data.type==='init') {
    try {
      self.exports = {};
      importScripts('./vendor/mediapipe-0.10.14/vision_bundle.js');
      const vision = self.exports;
      const files=await vision.FilesetResolver.forVisionTasks(new URL('./vendor/mediapipe-0.10.14/wasm',self.location.href).href);
      detector=await vision.HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:new URL('./models/hand_landmarker.task',self.location.href).href,delegate:'CPU'},
        runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5
      });
      self.postMessage({type:'ready'});
    }catch(error){self.postMessage({type:'error',phase:'model',message:String(error.message||error)});}
  }
  if(data.type==='frame') {
    const began=performance.now();
    try {
      if(!detector) throw new Error('Model is not ready');
      const result=detector.detectForVideo(data.bitmap,data.timestamp);
      self.postMessage({type:'result',points:result.landmarks[0]||null,ms:performance.now()-began,timestamp:data.timestamp});
    }catch(error){self.postMessage({type:'error',phase:'inference',message:String(error.message||error)});}
    finally{data.bitmap.close();}
  }
};
