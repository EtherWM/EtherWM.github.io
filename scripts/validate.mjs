import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const ctx={window:{}};vm.createContext(ctx);
for(const name of ['content.js','assets/frame-data.js','assets/curve-data.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const {ETHER_CONTENT:C,ETHER_FRAMES:F,ETHER_CURVES:curves}=ctx.window;
let checked=0;const errors=[];
function checkPath(relative){
  if(!relative||relative.startsWith('#'))return;
  if(relative==='https://arxiv.org/abs/2612.26939')return;
  if(/^(https?:|data:|mailto:)/.test(relative)){errors.push('Unexpected remote dependency or link: '+relative);return;}
  if(!fs.existsSync(path.join(root,relative.split(/[?#]/)[0])))errors.push('Missing: '+relative);else checked++;
}
// Keep cached CSS and JS in sync with the markup, including on Windows checkouts.
const index=path.join(root,'index.html');
const original=fs.readFileSync(index,'utf8');
const html=original.replace(/\b(src|href)="([\w./-]+\.(?:css|js))(?:\?v=[\da-f]+)?"/g,(_,attr,file)=>{
  const source=fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
  const version=createHash('sha256').update(source).digest('hex').slice(0,12);
  return attr+'="'+file+'?v='+version+'"';
});
if(html!==original){
  if(process.argv.includes('--update-assets'))fs.writeFileSync(index,html);
  else errors.push('Stale CSS or JS links. Run node scripts/validate.mjs --update-assets');
}
for(const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g))checkPath(match[1]);
for(const [key,config] of Object.entries(C.experiments)){
  for(const [id] of config.models){
    const frames=F[key]?.[id];
    if(!frames?.length&&!C.videos[key]?.[id]){errors.push(`No media: ${key}/${id}`);continue;}
    let previous=-1;
    for(const frame of frames||[]){checkPath(frame.src);if(frame.t<previous||frame.t>config.duration)errors.push('Frame timing: '+key+'/'+id);previous=frame.t;}
    const video=C.videos[key]?.[id];checkPath(video);if(video)checkPath(video.replace(/\.mp4$/,'.webp'));
    if(video&&config.charts&&config.alignment!=='progress')errors.push('Unverified video-to-curve timing needs a visible preview alignment label: '+key);
  }
  if(config.charts){
    for(const metric of ['psnr','ssim']){
      const [left,right]=curves[key][metric];
      if(!(0<=left&&left<right&&right<=100))errors.push('Invalid plot bounds: '+key);
      checkPath('assets/figures/'+key+'-'+metric+'.webp');
    }
    checkPath('assets/figures/'+curves[key].key+'.webp');
  }
  if(config.alignment==='progress'&&!config.description?.includes('relative progress'))errors.push('Timing disclosure missing: '+key);
}
checkPath(C.teaserVideo);
if(C.heroClips.length!==2||C.heroClips.some(clip=>!clip.src))errors.push('Expected two playable hero videos with no placeholder slot.');
for(const clip of C.heroClips){checkPath(clip.src);checkPath(clip.poster);if(!(clip.duration>0))errors.push('Missing hero preview duration: '+clip.id);}
if(C.experiments.ablation.variants?.join(',')!=='both,memory,motion')errors.push('Expected three selectable ablation variants.');
if(/id="(?:show-table|show-ablation|ablation-storyboard)"/.test(html))errors.push('Removed ablation controls remain.');
for(const [key,gallery] of Object.entries(C.galleries||{})){
  if(!html.includes(`id="player-${key}"`))errors.push('Missing gallery container: '+key);
  for(const clip of gallery.clips){for(const id of ['gt','ours']){const video=clip.videos?.[id];if(!video)errors.push('Missing paired video: '+clip.id+'/'+id);else{checkPath(video);checkPath(video.replace(/\.mp4$/,'.webp'));}}if(!(clip.duration>0))errors.push('Invalid clip duration: '+clip.id);}
}
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/videos/manifest.json'),'utf8'));
for(const clip of manifest){if(clip.codec!=='h264'||!clip.frames||clip.hasAudio||!clip.crop)errors.push('Unexpected video encoding/crop: '+clip.file);}
if(new Set(manifest.map(clip=>clip.source)).size!==13)errors.push('Expected all thirteen supplied sources.');
const memory=manifest.find(m=>C.videos.ablation.memory.endsWith('/'+m.file));
if(memory?.sourceLabel!=='Original inference'||memory?.postprocessed!==false||!memory?.identityConfirmedBy)errors.push('Without memory must use the confirmed original inference pane.');
for(const key of ['transfer','wipe']){
  if(C.experiments[key].layout!=='transfer'||C.experiments[key].charts)errors.push('Expected source-to-prediction layout without curves: '+key);
}
if(C.videos.transfer.scene1!=='assets/videos/fold-scene1-gt.mp4'||C.videos.transfer.scene2!=='assets/videos/fold-scene2-gt.mp4')errors.push('Folding source videos must be GT, not predictions.');
const sections=[...html.matchAll(/<section id="([^"]+)"/g)].map(m=>m[1]);
if(sections.slice(-3).join(',')!=='ablation,benchmark,citation')errors.push('Expected Ablations, RoboTwin, Citation as the final chapters.');
if(/Labels pending|player-extras-long|RoboTwin video comparisons/.test(html+fs.readFileSync(path.join(root,'app.js'),'utf8')))errors.push('Outdated composite-video UI remains.');
const ours=C.benchmark.rows.find(x=>x[0]==='EtherWM');
const wins=C.benchmark.headers.filter((_,i)=>ours[i+1]===Math.max(...C.benchmark.rows.map(x=>x[i+1]))).length;
if(wins!==5)errors.push('WorldArena best-score count differs from five.');
if(C.ablation.rows.length!==4)errors.push('Expected all four paper ablation rows.');
if(curves.droid.figure!==7||curves.long.figure!==6)errors.push('Unexpected source figure for PSNR and SSIM.');
const paper='https://arxiv.org/abs/2612.26939';
if(C.resources.Paper!==paper||!html.includes('data-resource="Paper" href="'+paper+'"'))errors.push('Incorrect paper link.');
const bib=fs.readFileSync(path.join(root,'assets/paper/etherwm.bib'),'utf8').trim();
const authors=bib.match(/author\s*=\s*\{([^}]+)\}/)?.[1].split(/\s+and\s+/)||[];
const listed=[...html.matchAll(/name="citation_author" content="([^"]+)"/g)].map(m=>m[1]);
const byline=html.match(/<ol class="authors"[^>]*>([\s\S]+?)<\/ol>/)?.[1]||'';
const credits=[...byline.matchAll(/<span>([^<]+)<\/span><sup>([^<]+)<\/sup>/g)];
if(credits.map(m=>m[1]).join('|')!==listed.join('|'))errors.push('Author byline does not match the citation.');
if(credits.map(m=>m[2]).join(' ')!=='1,2,* 1,3,* 4 1 5 2 6 7 11 8 9 9 9 10 8 1 1 2,† 1,11,† 1,†')errors.push('Affiliations differ from arXiv v2.');
for(let i=1;i<=11;i++)if(!html.includes('id="institution-'+i+'"'))errors.push('Missing affiliation '+i);
checkPath('assets/figures/affiliations.png');
if(authors.length!==20||authors.join('|')!==listed.join('|')||!bib.includes(paper)||!bib.match(/year\s*=\s*\{2026\}/))errors.push('Invalid citation metadata.');
if(!/title\s*=\s*\{\{EtherWM\}: Large Video Models for Minute-Long Robot World Modeling\}/.test(bib)||!bib.includes('2612.26939'))errors.push('Expected the public title with protected EtherWM capitalization.');
if(!html.includes('<code id="citation-code">'+bib+'</code>'))errors.push('Copy and download citations do not match.');
for(const match of html.matchAll(/data-figure="([^"]+)"/g))checkPath('assets/figures/'+match[1]+'.webp');
if(/Anonymous Authors|Anonymous manuscript|Action response<br>sensitivity|50 tasks, 500 episodes/.test(html+JSON.stringify(C)))errors.push('Outdated manuscript text.');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log(`PASS: ${checked} local references; ${Object.keys(C.experiments).length} experiment groups; four paired everyday cases; thirteen supplied sources; cropped H.264 assets; confirmed memory inference; GT transfer sources; chapter order; complete ablation table. No remote page dependencies.`);
