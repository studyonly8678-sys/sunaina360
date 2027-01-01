// Names of the wall/roof texture layers, shared by the geometry worker and the texture painter.
export const LAYERS=['roof','roofm','concrete','plain','rock','sand','wood','rail','crown','tank',
 'vU0','vU1','vU2','vG0','vG1','vS','oU0','oU1','oG0','aU0','aU1','aU2','aS','aG',
 's0','s1','s2','s3','s4','s5','s6','s7','rU0','rU1','gA','gB','gC','lob','ind','indG','sch','hos','mall','hot','msq','msqG','seat','mesh','awn','kerb','acf','wood2'];
export const L={};LAYERS.forEach((n,i)=>L[n]=i);
// size in metres that one copy of the texture covers: [width, height]
export const SIZE={vU0:[8,6.8],vU1:[8,6.8],vU2:[8,6.8],vG0:[8,4],vG1:[8,4],vS:[8,4],oU0:[6,3.4],oU1:[6,3.4],oG0:[6,3.6],aU0:[8,6.6],aU1:[8,6.6],aU2:[8,6.6],aS:[8,4],aG:[8,4],
 s0:[12,4.2],s1:[12,4.2],s2:[12,4.2],s3:[12,4.2],s4:[12,4.2],s5:[12,4.2],s6:[12,4.2],s7:[12,4.2],rU0:[8,6.6],rU1:[8,6.6],gA:[6,7.6],gB:[6,7.6],gC:[6,7.6],lob:[8,5],ind:[6,6],indG:[8,5],sch:[8,7],hos:[8,7],mall:[16,8],hot:[8,6.6],msq:[6,6],msqG:[6,5],awn:[2,2],kerb:[4,1],acf:[1,1],wood2:[2,2]};
// floors in one copy of the texture (0 = a ground floor that must not repeat upwards) and what is behind its glass: 0 homes, 1 mirror glass, 2 offices, 3 coloured glass
export const FLO={vU0:[2,0],vU1:[2,0],vU2:[2,0],vG0:[0,0],vG1:[0,0],vS:[0,0],oU0:[1,3],oU1:[1,3],oG0:[0,3],aU0:[2,0],aU1:[2,0],aU2:[2,0],aS:[0,0],aG:[0,0],rU0:[2,0],rU1:[2,0],gA:[2,1],gB:[2,1],gC:[2,1],lob:[0,2],sch:[2,2],hos:[2,2],mall:[1,1],hot:[2,0],msq:[1,3],msqG:[0,3],indG:[0,0]};
// paint colours for walls (index 0 = untouched)
export const TINTS=['#ffffff','#f4ead6','#efe0c4','#e8d3b0','#f7f1e6','#ead9c2','#e2c9a4','#f2e4d8','#dcc7ab','#f0e8da','#e9dfd0','#d9c3a0','#f5efe2','#e6cfc0','#d8d2c4','#cfc6b8','#e3e0d6','#c9d3d6','#d6dfd3','#bfb3a2','#a8b4ba','#8fa3ad','#c2b59b','#b98f6a','#7f8a8c','#d7b98e','#5e8f72','#c8a24a','#3f6f8f','#8d5a44','#e8e8e8','#4a4f55',
 '#c8202a','#1d6b45','#15447a','#f2b51d','#6d1220','#1a1318','#e2711d','#0f7f7a',
 // more colours for the boards over the shops
 '#f1f0ea','#2a93c9','#4b2483','#d24f86','#3f2a1c','#4d545a','#b5541c'];
export const TV={villa:[1,2,3,4,5,6,7,9,10,12,12,4,1,9,14,8],old:[2,3,6,8,11,5,10],apt:[4,9,10,12,14,16,1,13,15,17],tower:[0,16,14,15,4,17],shop:[4,9,10,5,1,16,13],ind:[14,15,20,21,17,24,16],pub:[4,9,12,16,1,11],dome:[27,26,28,30,4,30]};
