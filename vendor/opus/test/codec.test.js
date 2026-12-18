import test from 'node:test';
import assert from 'node:assert/strict';
import {createEncoder,createDecoder,getPacketInfo} from '../index.js';

test('raw 16 kHz mono Opus round-trip',async()=>{
  const encoder=await createEncoder({sampleRate:16000,channels:1,frameSize:960});
  const decoder=await createDecoder({sampleRate:16000,channels:1});
  try {
    const input=Float32Array.from({length:960},(_,i)=>Math.sin(i*.08)*.25);
    const packet=encoder.encodeFloat(input);
    const info=await getPacketInfo(packet,{sampleRate:16000});
    assert.equal(info.samples,960);
    const pcm=decoder.decodeFloat(packet);
    assert.equal(pcm.length,960);
    assert.ok(pcm.some(value=>Math.abs(value)>.05));
  } finally { encoder.free(); decoder.free(); }
});
