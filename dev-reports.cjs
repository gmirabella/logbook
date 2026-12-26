// Run after Metro starts, on a trusted LAN only. This key is scoped to the local form.
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const {isIPv4} = require('node:net');
const {createHandler} = require('./feedback.cjs');
const host = process.argv[2];
if (!isIPv4(host || '') || !/^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)) {
  throw Error('Pass the private IPv4 address shown by Expo.');
}
const key = crypto.randomBytes(32).toString('hex');
const server = http.createServer({requestTimeout:10000,headersTimeout:5000},createHandler({key}));
server.maxConnections=16;
server.setTimeout(55000, socket => socket.destroy());
function bundle(feedback) {
  fs.writeFileSync(__dirname+'/generated.json',JSON.stringify(feedback || {}),{mode:0o600});
}
server.listen(8097,host,()=>{
  bundle({url:'http://'+host+':8097/report',key});
  console.log('Logbook feedback ready for the Expo preview.');
});
for(const event of ['SIGINT','SIGTERM']) process.on(event,()=>{
  bundle(null);
  server.close();
});
