/* ---------- Data ---------- */
const builtInSprites = [
    {name:'Cat', src:'./assets/sprites/cat.png'},
    {name:'Lion', src:'./assets/sprites/lion.png'},
    {name:'Boy', src:'./assets/sprites/boy.png'},
    {name:'Girl', src:'./assets/sprites/girl.png'}
];

/* ---------- UI Helpers ---------- */
function createSpriteElement(sprite) {
    const el = document.createElement('img');
    el.src = sprite.src;
    el.alt = sprite.name;
    el.className = 'sprite';
    el.dataset.id = sprite.id;
    el.style.left = '10px';
    el.style.top = '10px';
    makeDraggable(el);
    return el;
}

/* ---------- Sprite Library ---------- */
const spriteList = document.getElementById('sprite-list');
let spriteCounter = 0;
function addSpriteToStage(src, name) {
    const id = `spr${spriteCounter++}`;
    const sprite = {id, name, src, x:10, y:10, angle:0, size:1};
    const el = createSpriteElement(sprite);
    document.getElementById('stage-sprites').appendChild(el);
    el.dataset.id = id;
    sprites[id] = sprite;
}
builtInSprites.forEach((s,i)=> {
    const btn = document.createElement('button');
    btn.textContent = s.name;
    btn.className = 'btn';
    btn.onclick =()=> addSpriteToStage(s.src, s.name);
    spriteList.appendChild(btn);
});
document.getElementById('upload-sprite').addEventListener('change', e=>{
    const file = e.target.files[0];
    if(!file) return;
    const url = URL.createObjectURL(file);
    addSpriteToStage(url, file.name);
});

/* ---------- Drag‑Drop Blocks ---------- */
const blockPalette = document.getElementById('block-palette');
const scriptArea = document.getElementById('script-area');

blockPalette.addEventListener('dragstart', e=>{
    if(e.target.classList.contains('block')){
        e.dataTransfer.setData('text/plain', e.target.outerHTML);
    }
});
scriptArea.addEventListener('dragover', e=>e.preventDefault());
scriptArea.addEventListener('drop', e=>{
    e.preventDefault();
    const html = e.dataTransfer.getData('text/plain');
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const block = temp.firstElementChild;
    block.draggable = false;
    scriptArea.appendChild(block);
});

/* make palette blocks draggable */
document.querySelectorAll('.block-palette .block').forEach(b=>b.setAttribute('draggable',true));

/* ---------- Sprite State ---------- */
const sprites = {}; // id -> sprite data

/* ---------- Execution Engine ---------- */
let stopRequested = false;
async function runScripts(){
    stopRequested = false;
    const blocks = Array.from(scriptArea.children);
    const selectedSpriteId = scriptArea.dataset.spriteId;
    if(!selectedSpriteId){ alert('Select a sprite first (click it on stage).'); return; }
    const sprite = sprites[selectedSpriteId];
    const el = document.querySelector(`.sprite[data-id="${selectedSpriteId}"]`);
    for(const blk of blocks){
        if(stopRequested) break;
        const type = blk.classList.contains('motion') ? 'motion' : 'control';
        if(type==='motion'){
            if(blk.textContent.includes('move')){
                const steps = parseInt(blk.querySelector('.param').value)||0;
                sprite.x += steps;
                el.style.left = sprite.x+'px';
            }else if(blk.textContent.includes('turn')){
                const deg = parseInt(blk.querySelector('.param').value)||0;
                sprite.angle = (sprite.angle+deg)%360;
                el.style.transform = `rotate(${sprite.angle}deg) scale(${sprite.size})`;
            }else if(blk.textContent.includes('go to x')){
                const xs = blk.querySelectorAll('.param')[0].value;
                const ys = blk.querySelectorAll('.param')[1].value;
                sprite.x = parseInt(xs)||0;
                sprite.y = parseInt(ys)||0;
                el.style.left = sprite.x+'px';
                el.style.top = sprite.y+'px';
            }
        }else if(type==='control'){
            if(blk.textContent.includes('wait')){
                const secs = parseFloat(blk.querySelector('.param').value)||0;
                await new Promise(r=>setTimeout(r, secs*1000));
            }else if(blk.textContent.includes('repeat')){
                const times = parseInt(blk.querySelector('.param').value)||1;
                const innerBlocks = Array.from(blk.querySelectorAll('.inner-block'));
                for(let i=0;i<times;i++){
                    for(const inner of innerBlocks){
                        // simple recursion: clone inner block execution
                        blk.appendChild(inner.cloneNode(true));
                        await runSingleBlock(inner, sprite, el);
                        if(stopRequested) break;
                    }
                }
            }
        }
    }
}
async function runSingleBlock(blk, sprite, el){
    const type = blk.classList.contains('motion') ? 'motion' : 'control';
    if(type==='motion'){
        if(blk.textContent.includes('move')){
            const steps = parseInt(blk.querySelector('.param').value)||0;
            sprite.x += steps;
            el.style.left = sprite.x+'px';
        }else if(blk.textContent.includes('turn')){
            const deg = parseInt(blk.querySelector('.param').value)||0;
            sprite.angle = (sprite.angle+deg)%360;
            el.style.transform = `rotate(${sprite.angle}deg) scale(${sprite.size})`;
        }
    }else if(type==='control'){
        if(blk.textContent.includes('wait')){
            const secs = parseFloat(blk.querySelector('.param').value)||0;
            await new Promise(r=>setTimeout(r, secs*1000));
        }
    }
}

/* ---------- Controls ---------- */
document.getElementById('green-flag').addEventListener('click', runScripts);
document.getElementById('stop-flag').addEventListener('click',()=>{ stopRequested=true; });

/* ---------- Sprite Selection ---------- */
document.getElementById('stage-sprites').addEventListener('click', e=>{
    if(e.target.classList.contains('sprite')){
        const id = e.target.dataset.id;
        scriptArea.dataset.spriteId = id;
        // highlight selected sprite
        document.querySelectorAll('.sprite').forEach(s=>s.style.outline='');
        e.target.style.outline='2px solid #4caf50';
    }
});

/* ---------- Dragging Sprites ---------- */
function makeDraggable(el){
    let offsetX, offsetY;
    el.addEventListener('mousedown', start);
    el.addEventListener('touchstart', start);
    function start(e){
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const clientX = e.clientX ?? e.touches[0].clientX;
        const clientY = e.clientY ?? e.touches[0].clientY;
        offsetX = clientX - rect.left;
        offsetY = clientY - rect.top;
        document.addEventListener('mousemove', move);
        document.addEventListener('touchmove', move);
        document.addEventListener('mouseup', end);
        document.addEventListener('touchend', end);
    }
    function move(e){
        const clientX = e.clientX ?? e.touches[0].clientX;
        const clientY = e.clientY ?? e.touches[0].clientY;
        const stageRect = document.getElementById('stage').getBoundingClientRect();
        let left = clientX - stageRect.left - offsetX;
        let top = clientY - stageRect.top - offsetY;
        left = Math.max(0, Math.min(left, stageRect.width - el.offsetWidth));
        top = Math.max(0, Math.min(top, stageRect.height - el.offsetHeight));
        el.style.left = left+'px';
        el.style.top = top+'px';
        const spr = sprites[el.dataset.id];
        if(spr){ spr.x = left; spr.y = top; }
    }
    function end(){
        document.removeEventListener('mousemove', move);
        document.removeEventListener('touchmove', move);
        document.removeEventListener('mouseup', end);
        document.removeEventListener('touchend', end);
    }
}

/* ---------- Save / Load Projects ---------- */
function serializeProject(){
    const project = {
        sprites: Object.values(sprites),
        blocks: scriptArea.innerHTML,
        selectedSpriteId: scriptArea.dataset.spriteId
    };
    return JSON.stringify(project);
}
function deserializeProject(data){
    const obj = JSON.parse(data);
    // clear stage
    document.getElementById('stage-sprites').innerHTML='';
    Object.keys(sprites).forEach(k=>delete sprites[k]);
    // load sprites
    obj.sprites.forEach(s=>{
        sprites[s.id]=s;
        const el = document.createElement('img');
        el.src = s.src;
        el.alt = s.name;
        el.className='sprite';
        el.dataset.id=s.id;
        el.style.left=s.x+'px';
        el.style.top=s.y+'px';
        el.style.transform=`rotate(${s.angle}deg) scale(${s.size})`;
        makeDraggable(el);
        document.getElementById('stage-sprites').appendChild(el);
    });
    // load blocks
    scriptArea.innerHTML = obj.blocks;
    scriptArea.dataset.spriteId = obj.selectedSpriteId||'';
}
document.getElementById('save-project').addEventListener('click',()=>{
    const data = serializeProject();
    localStorage.setItem('mobi-animation-project', data);
    alert('Project saved locally.');
});
document.getElementById('load-project').addEventListener('click',()=>{
    const data = localStorage.getItem('mobi-animation-project');
    if(data){
        deserializeProject(data);
        alert('Project loaded.');
    }else{
        alert('No saved project found.');
    }
});