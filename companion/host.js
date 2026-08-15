#!/usr/bin/env node

const fs = require('fs');
const notifier = require('node-notifier');

let chunks = [];
let msgLen = 0;

process.stdin.on('readable', () => {
  let chunk;
  while ((chunk = process.stdin.read()) !== null) {
    chunks.push(chunk);
  }
  
  let buffer = Buffer.concat(chunks);
  
  while (buffer.length >= 4) {
    if (msgLen === 0) {
      msgLen = buffer.readUInt32LE(0);
    }
    
    if (buffer.length >= msgLen + 4) {
      const msgBuf = buffer.slice(4, msgLen + 4);
      const msgStr = msgBuf.toString('utf8');
      
      try {
        const msg = JSON.parse(msgStr);
        handleMessage(msg);
      } catch (e) {
        // ignore JSON parse errors
      }
      
      buffer = buffer.slice(msgLen + 4);
      chunks = [buffer];
      msgLen = 0;
    } else {
      break;
    }
  }
});

function handleMessage(msg) {
  if (msg.type === 'OTP_DETECTED') {
    notifier.notify({
      title: 'OTP AutoCatch',
      message: `Code: ${msg.code}\nFrom: ${msg.sender}`,
      sound: true,
      wait: true
    });
    sendMessage({ status: 'notified' });
  } else {
    sendMessage({ status: 'unknown_command' });
  }
}

function sendMessage(msg) {
  const msgStr = JSON.stringify(msg);
  const buf = Buffer.from(msgStr, 'utf8');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(buf.length, 0);
  process.stdout.write(lenBuf);
  process.stdout.write(buf);
}
