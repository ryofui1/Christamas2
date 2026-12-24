const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const tCanvas = document.getElementById('targetCanvas');
const tCtx = tCanvas.getContext('2d');

// const reset_btn = document.getElementById("reset_btn");
const back_btn = document.getElementById("back_btn");

let sw = window.innerWidth;   // 横幅
let sh = window.innerHeight;  // 高さ
let canvasRect = canvas.getBoundingClientRect();
let resizeTimer;
let snowballs;
const targetsAreaHeight = 0.2;
const mainAreaHeight = 0.5;

const PROBLEM_INDEX_STORAGE_KEY = "letsMakeSnowMan_currentProblemIndex";

const checkmarkImg = new Image();

// 以下再設定必要？
let isDragging = false;
let dragStartIndex = -1;
let mouseX = -1;
let mouseY = -1;

let grabSBsIndex = [];
let grabSBsSizes = {};

let nowMouseOnSBIndex = -1;

let nowSelectedTeams = -1;

let teamColors = ["#FF0000","#00FF00","#0091ff","#e800fd","#ffaa00","#285011","#760f0f"]

let teamedSBsIndexes = [];

let selectedTeams = [];

let nowSnowmansTypes = [];

let targets = [];

let SBimages = Array.from({length: 6}, () => new Image());

// const hintBox = document.getElementById("hintBox");
// const hintText = document.getElementById("hintText");

/**
 * ヒントの文言と表示状態を設定する
 * @param {string} text - 💡の後ろに表示するテキスト
 * @param {boolean} [visible=true] - 表示するかどうか
 */

// resizeに関する話
window.addEventListener("resize",() => {
    // 実行待ちのタイマーがあればキャンセル
    if (resizeTimer != null) {
        clearTimeout(resizeTimer);
    }

    // 1000ms（1秒）後に処理を予約
    resizeTimer = setTimeout(() => {
        onResize();
    }, 100);
    
})

function onResize(){
    sw = window.innerWidth;   // 横幅
    sh = window.innerHeight;  // 高さ
    canvas.width=sw*0.95;
    canvas.height=sh*mainAreaHeight;
    tCanvas.width = sw;
    tCanvas.height = sh*targetsAreaHeight;
    ctx.imageSmoothingEnabled = false;
    tCtx.imageSmoothingEnabled = false;
    canvasRect = canvas.getBoundingClientRect();
    scaling();
    draw();
}
// resizeに関する話 ---

function drawRotatedImage(ctx, image, x, y, width, height, angle) {
    ctx.save();

    // 回転の中心を画像の中心に移動
    ctx.translate(x + width / 2, y + height / 2);

    // 回転
    ctx.rotate(angle);

    // 中心を基準に画像を描画
    ctx.drawImage(
        image,
        -width / 2,
        -height / 2,
        width,
        height
    );
    ctx.restore();
}

function drawSnowballBlacklight(ctx_,x,y,r){
    ctx_.beginPath();
    ctx_.arc(x, y, r, 0, Math.PI * 2, false);
    ctx_.globalAlpha = 0.4;
    ctx_.fillStyle = '#2e2e2e';
    ctx_.fill();
    ctx_.globalAlpha = 1;
}

function drawSnowballByPhoto(ctx_,x,y,r,n,angle){
    drawRotatedImage(ctx_,SBimages[n],x-r,y-r,2*r,2*r,angle)
    // ctx_.drawImage(SBimages[n],x-r,y-r,2*r,2*r);
}

function drawSnowballMark(ctx_,x,y,r,width,color,alpha){
    ctx_.beginPath();
    ctx_.arc(x, y, r, 0, Math.PI * 2, false);
    ctx_.lineWidth = width;
    ctx_.strokeStyle = color
    ctx_.globalAlpha = alpha;
    ctx_.stroke();
    ctx_.globalAlpha = 1;
}

function drawSnowballNum(ctx_,x,y,fontSize,n){
    ctx_.font = `${fontSize}px "Press Start 2P"`;
    ctx_.fillStyle = '#797979';
    ctx_.fillText((n).toString(), x-fontSize/2.2, y+fontSize/2);
}

class circle{
    constructor(index,x,y,r,size) {
        this.i = index;
        this.x = x;
        this.y = y;
        this.r = r;
        this.size = size;
        this.angle = Math.random() * Math.PI * 2;
        this.isSelected = false;
        this.team = -1;
        this.number = -1;
        this.distance = 0;
        this.isHighlight = false;
    }

    drawCircle(){
        // drawSnowball(ctx,this.x,this.y,this.r);
        drawSnowballByPhoto(ctx,this.x,this.y,this.r,this.size,this.angle);
        if (this.isSelected){
            drawSnowballMark(ctx,this.x,this.y,this.r,this.r/4,"#e0d6a8",0.3);
        }
        if (this.team!=-1){
            drawSnowballMark(ctx,this.x,this.y,this.r,this.r/6,teamColors[this.team],0.4);
        }
    }

    drawBlacklight(){
        drawSnowballBlacklight(ctx,this.x,this.y,this.r);
    }

    drawNumber(){
        let fontSize = Math.ceil(this.r);
        drawSnowballNum(ctx,this.x,this.y,fontSize,this.size+1);
    }

    isOnCircle(tx,ty){
        return (this.x-tx) ** 2 + (this.y-ty)**2 <= this.r**2
    }
}

function mainDraw(){
    for (let s of snowballs){
        s.drawCircle();
    }

    if (isDragging) {
        ctx.strokeStyle = '#d8b75d'; // 色
        ctx.lineWidth = 10;          // 線幅
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(snowballs[dragStartIndex].x, snowballs[dragStartIndex].y);   // 起点
        for (let s of grabSBsIndex){
            ctx.lineTo(snowballs[s].x,snowballs[s].y);
        }
        ctx.lineTo(mouseX,mouseY);  // 終点
        ctx.stroke();

        // highlightの描画
        for (let s of snowballs){
            if (!s.isHighlight){
                s.drawBlacklight();
            }
        }
    }

    // for (let t = 0;t<teamedSBsIndexes.length;t++) {
    //     ctx.strokeStyle = teamColors[t]; // 色
    //     ctx.globalAlpha = 0.5;
    //     ctx.lineWidth = 10;          // 線幅
    //     ctx.lineCap = 'round';
    //     ctx.lineJoin = 'round';
    //     ctx.beginPath();
    //     ctx.moveTo(snowballs[teamedSBsIndexes[t][0]].x, snowballs[teamedSBsIndexes[t][0]].y);   // 起点
    //     for (let i of teamedSBsIndexes[t]){
    //         ctx.lineTo(snowballs[i].x,snowballs[i].y);
    //     }
    //     ctx.stroke();
    //     ctx.globalAlpha = 1;
    // }

    // 数字
    for (let s of snowballs){
        s.drawNumber();
    }

    if (grabSBsSizes instanceof Set && grabSBsSizes.size !== 0){
        let uniqueSizes = [... grabSBsSizes];
        uniqueSizes.sort();
        for (let s of snowballs){
            if (s.isSelected){
                if (s.team == -1){ // チーム設定のない選択されているものの数字の設定。
                    s.number = uniqueSizes.lastIndexOf(s.size)+1;
                }
                // わざわざ描画しないよ
            } else if (s.team!=-1) {
                // わざわざ描画しないよ
            }
        }
    }
    
    
}

// 目標インデックスごとのチェックマークアニメ開始時刻（ms）
const checkmarkAnimStartTimes = new Map();
// 直前の描画で達成していたか（true / false）
const prevTargetAchieved = new Map();
let checkmarkAnimFrameId = null;
const CHECKMARK_ANIM_DURATION = 320; // アニメーション時間（ミリ秒）

function resetCheckmarkAnimState() {
    checkmarkAnimStartTimes.clear();
    prevTargetAchieved.clear();
}

function getCheckmarkAnimProgress(targetIndex, now) {
    const startTime = checkmarkAnimStartTimes.get(targetIndex);
    if (startTime == null) return 1;

    const rawT = Math.min(1, Math.max(0, (now - startTime) / CHECKMARK_ANIM_DURATION));
    if (rawT >= 1) {
        checkmarkAnimStartTimes.delete(targetIndex);
        return 1;
    }
    return rawT;
}

function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// targetDraw start ------------------------
function targetDraw() {
    const now = performance.now();
    let needsMoreFrames = false;

    let sTypes = nowSnowmansTypes.slice();

    const kabusari = 0.05;
    const paddingTop = 0.05;
    const paddingBottom = 0.1;
    const paddingLeft = 0.05;
    const gap = (targetsAreaHeight * sh) / 10;

    let th = targetsAreaHeight * sh;
    let sAreaH = th * (1 - (paddingBottom + paddingTop));
    let sAreaW = sw * (1 - paddingLeft * 2);

    const targetInfo = [];
    let maxSumHeight = 0;
    let activeCount = 0;

    for (let target of targets) {
        let count = target.length;
        let sumHeight = 0;
        let maxR = 0;

        let teamIndex = sTypes.findIndex(item => item.length === target.length &&
            item.every((v, i) => v === target[i]));

        if (teamIndex != -1) {
            sTypes[teamIndex] = [];
        }
        for (let s of target) {
            let base = Math.pow(1.25, s - 1);
            sumHeight += base * 2 * (1 - kabusari * count);
            maxR = Math.max(maxR, base);
        }
        if (sumHeight > 0) {
            activeCount++;
        }
        targetInfo.push({
            count,
            sumHeight,
            maxR,
            teamIndex
        });
        maxSumHeight = Math.max(maxSumHeight, sumHeight);
    }

    const radiusBase = maxSumHeight > 0
        ? sAreaH / maxSumHeight
        : 0;

    let totalWidth = 0;
    for (let info of targetInfo) {
        if (info.sumHeight <= 0) continue;
        totalWidth += info.maxR * 2 * radiusBase;
    }
    if (activeCount > 1) {
        totalWidth += gap * (activeCount - 1);
    }

    let left = (sAreaW - totalWidth) / 2;

    for (let i = 0; i < targets.length; i++) {
        const { count, sumHeight, maxR, teamIndex } = targetInfo[i];
        if (sumHeight <= 0) continue;

        const isAchieved = teamIndex != -1;
        const wasAchieved = prevTargetAchieved.get(i) === true;

        // 「未達成 → 達成」になった瞬間だけアニメーション開始
        if (isAchieved && !wasAchieved) {
            checkmarkAnimStartTimes.set(i, now);
        } else if (!isAchieved) {
            checkmarkAnimStartTimes.delete(i);
        }
        prevTargetAchieved.set(i, isAchieved);

        let maxRadius = maxR * radiusBase;
        left += maxRadius * 2;
        let centerX = left - maxRadius;

        let centerY = sAreaH - sumHeight * radiusBase;

        const snowmanDrawX = centerX + sw * paddingLeft;
        let sumDrawY = 0;
        let drawnBallCount = 0;

        for (let s of targets[i]) {
            let r = Math.pow(1.25, s - 1) * radiusBase;
            centerY += r * (1 - kabusari * count);

            const drawX = centerX + sw * paddingLeft;
            const drawY = centerY + th * paddingTop;

            sumDrawY += drawY;
            drawnBallCount++;

            // 各雪玉の少し右下に半透明の影を描画（サイズ差が分かりやすいよう半径に比例）
            const shadowOffsetX = r * 0.33;
            const shadowOffsetY = r * 0.11;
            tCtx.save();
            tCtx.beginPath();
            tCtx.ellipse(
                drawX + shadowOffsetX,
                drawY + shadowOffsetY,
                r * 1.02,
                r * 0.96,
                0,
                0,
                Math.PI * 2
            );
            tCtx.fillStyle = "rgba(18, 42, 68, 0.22)";
            tCtx.fill();
            tCtx.restore();

            drawSnowballByPhoto(
                tCtx,
                drawX,
                drawY,
                r,
                s,
                0
            );
            if (isAchieved) {
                drawSnowballMark(
                    tCtx,
                    drawX,
                    drawY,
                    r,
                    7.5,
                    teamColors[teamIndex],
                    0.3
                );
            }

            centerY += r * (1 - kabusari * count);
        }

        if (
            isAchieved &&
            drawnBallCount > 0 &&
            checkmarkImg.complete &&
            checkmarkImg.naturalWidth > 0
        ) {
            const isAnimating = checkmarkAnimStartTimes.has(i);
            const progress = getCheckmarkAnimProgress(i, now);
            if (isAnimating && progress < 1) {
                needsMoreFrames = true;
            }

            const scale = 0.4 + 0.6 * easeOutBack(progress);
            const baseSize = Math.min(maxRadius * 1.4, sAreaH * 0.45);
            const markSize = baseSize * scale;
            const snowmanCenterY = sumDrawY / drawnBallCount;

            tCtx.save();
            tCtx.globalAlpha = 1.0;
            tCtx.drawImage(
                checkmarkImg,
                snowmanDrawX - markSize / 2,
                snowmanCenterY - markSize / 2,
                markSize,
                markSize
            );
            tCtx.restore();
        }

        left += gap;
    }

    if (needsMoreFrames && checkmarkAnimFrameId == null) {
        checkmarkAnimFrameId = requestAnimationFrame(() => {
            checkmarkAnimFrameId = null;
            tCtx.clearRect(0, 0, tCanvas.width, tCanvas.height);
            targetDraw();
        });
    }
}

// targetDraw fin ------------------------


function draw(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // ctx.fillStyle = "rgba(166, 166, 166, 0.49)";
    // ctx.fillRect(0, 0, canvas.width, canvas.height);

    mainDraw();
    tCtx.clearRect(0, 0, tCanvas.width, tCanvas.height);

    targetDraw();

    // ctx.drawImage(SBimages[2],0,0,100,100);
}

async function initializeGame() {

    // 画像オブジェクトの生成
    SBimages = Array.from({ length: 6 }, () => new Image());

    // 画像の読み込み
    const loadPromises = [];

    for (let i = 0; i < 6; i++) {
        loadPromises.push(
            new Promise((resolve, reject) => {
                SBimages[i].onload = () => {
                    console.log(`${i}枚目の画像の読み込みが完了`);
                    resolve();
                };

                SBimages[i].onerror = () => {
                    reject(new Error(`${i}枚目の画像の読み込みに失敗`));
                };

                SBimages[i].src = `images/SB${i}.png`;
            })
        );
    }

    // チェックマーク画像の読み込み
    loadPromises.push(
        new Promise((resolve, reject) => {
            checkmarkImg.onload = () => {
                console.log("チェックマーク画像の読み込みが完了");
                resolve();
            };

            checkmarkImg.onerror = () => {
                reject(new Error("チェックマーク画像の読み込みに失敗"));
            };

            checkmarkImg.src = "images/checkmark.png";
        })
    );

    // 画像・フォントの読み込み完了を待つ
    await Promise.all(loadPromises);
    await document.fonts.load('16px "Press Start 2P"');

    // 保存された問題番号があれば復元（なければ 0）
    const savedIndex = Number(localStorage.getItem(PROBLEM_INDEX_STORAGE_KEY));
    const startIndex =
        Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < problemData.length
            ? savedIndex
            : 0;
    loadProblem(startIndex);
}

function initializeProblem() {

    isDragging = false;
    dragStartIndex = -1;
    mouseX = -1;
    mouseY = -1;

    grabSBsIndex = [];
    grabSBsSizes = {};

    nowMouseOnSBIndex = -1;

    nowSelectedTeams = -1;

    teamColors = ["#FF0000","#00FF00","#0091ff","#ffaa00","#ba00fd","#285011","#760f0f"]

    teamedSBsIndexes = [];

    selectedTeams = [];

    nowSnowmansTypes = [];

    // 画面サイズ・描画の更新
    onResize();
}


function twoPointToLineEquation(x1,y1,x2,y2){
    let a = y2-y1;
    let b = -(x2-x1);
    let c = x2*y1-x1*y2;
    return [a,b,c]
}

function isCircleOverlapEternalLine(a,b,c,x,y,r){
    let bunshi = Math.abs(a*x+b*y+c);
    let bunbo = Math.sqrt(a**2+b**2);
    return (bunshi/bunbo) <= r
}

function isCircleOverlapLine(a,b,c,x1,x2,cx,cy,r){
    // x1のほうが中心、x2はマウスのX
    let ea = 1+(a**2)/(b**2);
    let eb = (2*a*c/(b**2))+(-2*cx)+(2*cy*a/b);
    let ec = cx**2+((c+b*cy)**2/(b**2))-r**2;
    let D = eb**2-4*ea*ec
    if (D < 0){return false}
    // どちらかの交点が条件を満たしていればokです。
    let px = (-eb+Math.sqrt(D))/(2*ea);
    let mx = (-eb-Math.sqrt(D))/(2*ea);
    let answer = ((px-x1)*(px-x2) <= 0) || ((mx-x1)*(mx-x2) <= 0);
    let which = Math.abs(px-x1) > Math.abs(mx-x1);
    if (which){return [answer,mx]}
    else {return [answer,px]}
}

// つかみ→離し
window.addEventListener("pointerdown",(event)=>{
    const pos = getCanvasPosition(event);
    mouseX = pos.x;
    mouseY = pos.y;
    if (!isDragging){
        let justCircle = -1;
        for (let s of snowballs){
            if (s.team == -1 && s.isOnCircle(mouseX,mouseY)){
                justCircle = s.i;
            }
        }
        if (justCircle!=-1){
            // console.log("drag accept") つかみの成功
            isDragging = true;
            dragStartIndex = justCircle;
            snowballs[dragStartIndex].isSelected = true;
            grabSBsIndex = [dragStartIndex];
            grabSBsSizes = new Set([snowballs[dragStartIndex].size]);
            updateHighlight();
            draw();
        }
    }
});

function updateHighlight(){

    let lastoneIndex = grabSBsIndex[grabSBsIndex.length-1];
    let lastone = snowballs[lastoneIndex];

    // highlightの描画
    for (let s of snowballs){
        if (s.isSelected){s.isHighlight = true; continue}
        if (!(s.team==-1 ||
            (s.team!=-1 &&
                 lastone.team==-1
                )
            )
        ){s.isHighlight=false; continue}
        let s1 = lastone;
        let s2 = s;

        let distance = Math.sqrt(Math.pow((s1.x-s2.x),2)+Math.pow((s1.y-s2.y),2));
        let minDis = (s1.r+s2.r)*1.03;

        if (distance < minDis){ // 最低距離より短ければok.
            s.isHighlight = true;
        } else {
            s.isHighlight = false;
        }
        
    }
}

window.addEventListener("pointermove",(event)=>{
    if (isDragging){
        const pos = getCanvasPosition(event);
        mouseX = pos.x;
        mouseY = pos.y;
        nowMouseOnSBIndex = -1;
        for (let s of snowballs){
            if (s.isOnCircle(mouseX,mouseY)){
                nowMouseOnSBIndex = s.i;
            }
        }
        
        if (nowMouseOnSBIndex!=-1){ // まず何かしら選択されている

            if (grabSBsIndex.includes(nowMouseOnSBIndex)){
                let indexInGrabed = grabSBsIndex.lastIndexOf(nowMouseOnSBIndex); // grabのうちの何番目か
                if (indexInGrabed != grabSBsIndex.length -1){ // 最後のじゃない
                    for (let i = grabSBsIndex.length-1;i>indexInGrabed;i--){
                        let deleteIndex = grabSBsIndex.pop();
                        snowballs[deleteIndex].isSelected = false;
                    }
                    grabSBsSizes.clear()
                    for (let s_ of snowballs){
                        if (s_.isSelected && s_.team==-1){
                            grabSBsSizes.add(s_.size);
                        }
                    }
                    updateHighlight();
                }
            } else {
                if (snowballs[nowMouseOnSBIndex].team==-1 ||
                     (snowballs[nowMouseOnSBIndex].team!=-1 && snowballs[grabSBsIndex[grabSBsIndex.length-1]].team==-1)){
                    let s1 = snowballs[grabSBsIndex[grabSBsIndex.length-1]];
                    let s2 = snowballs[nowMouseOnSBIndex];

                    let distance = Math.sqrt(Math.pow((s1.x-s2.x),2)+Math.pow((s1.y-s2.y),2));
                    let minDis = (s1.r+s2.r)*1.03;

                    if (distance < minDis){ // 最低距離より短ければok.
                        grabSBsIndex.push(nowMouseOnSBIndex);
                        
                        snowballs[nowMouseOnSBIndex].isSelected = true;
                        if (s2.team==-1){
                            grabSBsSizes.add(s2.size);
                        }
                        updateHighlight();
                    }
                }
                
            }
        }
        




        draw();
    }
})

function pickLexicographicallySmall(arr){
    const reversed = [...arr].reverse();

    for (let i = 0; i<arr.length; i++){
        if (arr[i] < reversed[i]) {
            return [...arr];
        } else if (arr[i] > reversed[i]) {
            return reversed;
        }
    }
    return [...arr]
}

function getCanvasPosition(event){
    // const rect = canvas.getBoundingClientRect();

    return {
        x: (event.clientX - canvasRect.left) * (canvas.width / canvasRect.width),
        y: (event.clientY - canvasRect.top) * (canvas.height / canvasRect.height)
    };
}

const CLEAR_TARGET_IMAGES = new Set([
    "1-1-1-1",
    "1-1-2",
    "1-1",
    "1-2-3",
    "1-2",
    "2-1-3",
]);

function renderClearTargets(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = "";

    let count = 0;
    for (const target of targets) {
        const key = target.join("-");
        if (!CLEAR_TARGET_IMAGES.has(key)) continue;

        const img = document.createElement("img");
        img.src = `images/${key}.png`;
        img.alt = key;
        container.appendChild(img);
        count++;
    }

    if (count === 1 || count === 2) {
        container.classList.add(`count-${count}`);
    } else if (count >= 3) {
        container.classList.add(count === 3 ? "count-3" : "count-4");
    }
}


window.addEventListener("pointerup",(event)=>{
    if (isDragging){
        // console.log("pointup accept")
        isDragging = false;
        for (let s of snowballs){
            s.isSelected = false;
        }

        
        let noTeamGrabSBsIndex = [];
        for (let g of grabSBsIndex){
            if (snowballs[g].team==-1){
                noTeamGrabSBsIndex.push(g)
            }
        }

        let snowballCount = noTeamGrabSBsIndex.length;
        if (snowballCount > 1){
            let sizeQue = [];
            nowSelectedTeams ++;

            teamedSBsIndexes.push(grabSBsIndex);
            console.log(teamedSBsIndexes);

            for (let gs of noTeamGrabSBsIndex){
                sizeQue.push(snowballs[gs].number);
                snowballs[gs].team = nowSelectedTeams;
            }
            sizeQue = pickLexicographicallySmall(sizeQue);
            nowSnowmansTypes.push(sizeQue);
        }
        draw();
        console.log(checkFinishProblem());
        if (checkFinishProblem()) {
            const isAllClear = currentProblemIndex + 1 >= problemData.length;
            const dialogId = isAllClear ? "allClearDialog" : "finishDialog";
            const previewId = isAllClear ? "allClearTargetsPreview" : "finishTargetsPreview";

            renderClearTargets(previewId);

            setTimeout(() => {
                const dialog = document.getElementById(dialogId);
                if (dialog && !dialog.open) {
                    dialog.showModal();
                }
            }, 0);
        }


    }
});

// function setHint(text, visible = true) {
//   if (typeof text === "string") {
//     hintText.textContent = text;
//   }
//   setHintVisible(visible);
// }

// /**
//  * ヒントの表示・非表示だけを切り替える
//  * @param {boolean} visible - trueで表示、falseで非表示
//  */
// function setHintVisible(visible) {
//   if (!hintBox) return;
//   hintBox.classList.toggle("is-hidden", !visible);
// }

// 問題のリセット --------------------------------------------
const problemData = [
    {
        title: "問題1：雪だるま作ろう",
        snowballs: [
            [153, 135, 26, 2],
            [92, 103, 16, 0],
            [92, 139, 20, 1],
            [153, 93, 16, 0],
        ],
        targets: [
            [1, 2],
            [1, 2],
        ],
    },
    {
        title: "問題2：一個なら大丈夫",
        snowballs: [
            [92, 161, 16, 0],
            [130, 125, 16, 0],
            [128, 161, 20, 1],
            [168, 160, 20, 1],
        ],
        targets: [
            [1, 2],
            [1, 2],
        ],
    },
    {
        title: "問題3：雪玉、雪玉。",
        snowballs: [
            [104, 122, 26, 2],
            [79, 160, 20, 1],
            [77, 90, 16, 0],
            [141, 149, 20, 1],
            [164, 110, 26, 2],
            [173, 164, 16, 0],
        ],
        targets: [
            [1, 2],
            [1, 2],
            [1, 2],
        ],
    },
    {
        title: "問題4：結晶",
        snowballs: [
            [163, 126, 20, 1],
            [163, 90, 16, 0],
            [119, 113, 26, 2],
            [207, 111, 26, 2],
            [139, 159, 20, 1],
            [186, 159, 20, 1],
        ],
        targets: [
            [1, 2],
            [1, 2],
            [1, 2],
        ],
    },
    {
        title: "問題5：Snowm4n",
        snowballs: [
            [105, 100, 26, 2],
            [105, 152, 26, 2],
            [142, 127, 20, 1],
            [181, 127, 20, 1],
            [182, 87, 20, 1],
            [146, 92, 16, 0],
            [145, 163, 16, 0],
            [180, 167, 20, 1],
        ],
        targets: [
            [1, 2],
            [1, 2],
            [1, 2],
            [1, 2],
        ],
    },
    {
        title: "問題6：上下同じ",
        snowballs: [
            [107, 176, 26, 2],
            [137, 147, 16, 0],
            [136, 112, 20, 1],
            [173, 145, 20, 1],
        ],
        targets: [
            [1, 1],
            [1, 2],
        ],
    },
    {
        title: "問題7：杖",
        snowballs: [
            [111, 68, 20, 1],
            [140, 104, 26, 2],
            [172, 137, 20, 1],
            [203, 172, 26, 2],
            [191, 96, 26, 2],
            [134, 150, 20, 1],
        ],
        targets: [
            [1, 1],
            [1, 1],
            [1, 2],
        ],
    },
    {
        title: "問題8：二つの足跡",
        snowballs: [
            [120, 120, 16, 0],
            [150, 112, 16, 0],
            [163, 83, 16, 0],
            [127, 85, 20, 1],
            [199, 84, 20, 1],
            [184, 122, 20, 1],
            [212, 151, 20, 1],
            [219, 115, 16, 0],
        ],
        targets: [
            [1, 1],
            [1, 1],
            [1, 1],
            [1, 1],
        ],
    },
    {
        title: "問題9：トーテムポール",
        snowballs: [
            [163, 30, 20, 1],
            [162, 70, 20, 1],
            [161, 110, 20, 1],
            [161, 150, 20, 1],
            [160, 190, 20, 1],
            [160, 230, 20, 1],
            [197, 79, 16, 0],
            [214, 111, 20, 1],
            [196, 142, 16, 0],
            [127, 121, 16, 0],
            [109, 151, 20, 1],
            [125, 183, 16, 0],
        ],
        targets: [
            [1, 2],
            [1, 2],
            [1, 2],
            [1, 2],
            [1, 1, 1, 1],
        ],
    },
    {
        title: "問題10：海の向こうの",
        snowballs: [
            [117, 74, 20, 1],
            [81, 76, 16, 0],
            [157, 74, 20, 1],
            [137, 108, 20, 1],
            [203, 75, 26, 2],
        ],
        targets: [
            [1, 1],
            [1, 2, 3],
        ],
    },
    {
        title: "問題11：結晶2",
        snowballs: [
            [165, 91, 26, 2],
            [166, 49, 16, 0],
            [199, 119, 20, 1],
            [196, 159, 20, 1],
            [164, 175, 16, 0],
            [131, 121, 20, 1],
            [131, 161, 20, 1],
            [163, 216, 26, 2],
            [99, 103, 16, 0],
            [95, 188, 26, 2],
            [244, 109, 26, 2],
            [227, 178, 16, 0],
        ],
        targets: [
            [1, 2, 3],
            [1, 2, 3],
            [1, 2, 3],
            [1, 2, 3],
        ],
    },
    {
        title: "問題12：変な雪だるまたち",
        snowballs: [
            [114, 227, 16, 0],
            [149, 227, 20, 1],
            [187, 236, 20, 1],
            [155, 191, 16, 0],
            [118, 192, 20, 1],
            [158, 149, 26, 2],
            [197, 191, 26, 2],
            [209, 141, 26, 2],
            [117, 156, 16, 0],
            [111, 126, 16, 0],
            [141, 107, 20, 1],
            [177, 112, 16, 0],
        ],
        targets: [
            [2, 1, 3],
            [1, 1, 2],
            [1, 1, 2],
            [1, 1, 2],
        ],
    },
    {
        title: "最終問題：雪玉ツリー",
        snowballs: [
            [420, 58, 16, 0],
            [420, 90, 16, 0],
            [420, 122, 16, 0],
            [420, 154, 16, 0],
            [420, 186, 16, 0],
            [420, 218, 16, 0],
            [393, 72, 16, 0],
            [447, 73, 16, 0],
            [389, 108, 20, 1],
            [461, 113, 26, 2],
            [452, 154, 16, 0],
            [459, 203, 26, 2],
            [481, 167, 16, 0],
            [503, 195, 20, 1],
            [388, 203, 20, 1],
            [368, 156, 32, 3],
            [352, 201, 16, 0],
        ],
        targets: [
            [1, 1, 1, 1],
            [1, 1],
            [2, 1, 3],
            [1, 2],
            [1, 1, 2],
            [1, 2, 3],
        ],
    },
];


function scaling() {
    if (!snowballs || snowballs.length === 0) return;

    const rect = typeof canvasRect !== "undefined"
        ? canvasRect
        : canvas.getBoundingClientRect();
    const cw = rect.width;
    const ch = rect.height;

    let mx = Infinity;
    let Mx = -Infinity;
    let my = Infinity;
    let My = -Infinity;

    for (const s of snowballs) {
        mx = Math.min(mx, s.x - s.r);
        Mx = Math.max(Mx, s.x + s.r);
        my = Math.min(my, s.y - s.r);
        My = Math.max(My, s.y + s.r);
    }

    const w = Mx - mx;
    const h = My - my;
    if (w <= 0 || h <= 0 || cw <= 0 || ch <= 0) return;

    // 雪だるま群全体の外接矩形の中心
    const centerX = (mx + Mx) / 2;
    const centerY = (my + My) / 2;

    const scale = Math.min((cw * 0.9) / w, (ch * 0.9) / h);

    for (let i = 0; i < snowballs.length; i++) {
        snowballs[i].x = cw / 2 + scale * (snowballs[i].x - centerX);
        snowballs[i].y = ch / 2 + scale * (snowballs[i].y - centerY);
        snowballs[i].r = snowballs[i].r * scale;
    }
}


let currentProblemIndex = -1;

function loadProblem(index) {

    if (index < 0 || index >= problemData.length) {
        console.error("問題番号が範囲外です:", index);
        return;
    }

    currentProblemIndex = index;
    localStorage.setItem(PROBLEM_INDEX_STORAGE_KEY, String(index));

    const problem = problemData[index];

    // タイトル
    document.getElementById("questionTitle").textContent =
        problem.title;

    // 雪玉
    snowballs = problem.snowballs.map(
        (data, i) => new circle(i, ...data)
    );

    // 目標
    targets = problem.targets.map(
        target => [...target]
    );

    // if ([0,1,2].includes(currentProblemIndex)){
    //     setHint([
    //         "接している雪玉を線で結んで雪だるまを作ろう",
    //         "使った雪玉を1個まで越えて結ぶこともできるよ",
    //         "数字は結ばれた中での大きさの順位",
    //     ][currentProblemIndex]);
    // } else {
    //     setHintVisible(false);
    // }

    // 問題ごとの初期化
    initializeProblem();
}

function nextProblem() {
    const nextIndex = currentProblemIndex + 1;

    loadProblem(nextIndex);
}

// 次の問題へ進む
document.getElementById("nextProblemBtn").addEventListener("click", () => {
    document.getElementById("finishDialog").close();
    nextProblem();
});

document.getElementById("restartBtn")
    .addEventListener("click", () => {
        document.getElementById("allClearDialog").close();
        loadProblem(0);
    });

initializeGame();
// --------------------------------------------




// reset_btn.addEventListener("click",()=>{
//     // if (nowSelectedTeams == -1 || isDragging){return}
//     // console.log("reset!");
//     // for (let i=0;i<snowballs.length;i++){
//     //     if (snowballs[i].team != -1){
//     //         snowballs[i].team = -1;
//     //         snowballs[i].number = -1;
//     //     }
//     // }
//     // nowSelectedTeams=-1;
//     // nowSnowmansTypes=[];
//     // teamedSBsIndexes=[];
//     // console.log(teamedSBsIndexes);
//     // draw();
    
//     if (currentProblemIndex==12){
//         loadProblem(0);
//     } else {
//         nextProblem();
//     }
// })

back_btn.addEventListener("click",()=>{
    if (nowSelectedTeams == -1 || isDragging){return}
    console.log("back!");
    for (let i=0;i<snowballs.length;i++){
        if (snowballs[i].team == nowSelectedTeams){
            snowballs[i].team = -1;
            snowballs[i].number = -1;
        }
    }
    nowSelectedTeams--;
    nowSnowmansTypes.pop();

    teamedSBsIndexes.pop();
    console.log(teamedSBsIndexes);

    draw();
})

function checkFinishProblem(){
    let sTypes = nowSnowmansTypes.slice()
    let finish = true;
    for (let target of targets) {
        let teamIndex = sTypes.findIndex(item => item.length === target.length &&
            item.every((v, i) => v === target[i]));
        if (teamIndex != -1){
            sTypes[teamIndex] = [];
        }
        finish = (teamIndex!=-1 && finish);
    }
    return finish
}


// ルール説明用Dialog --------------------------------
const rulesDialog = document.getElementById("rulesDialog");
const openRulesBtn = document.getElementById("openRulesBtn");
const rulesActionBtn = document.getElementById("rulesActionBtn");

// "start"（初回：スタート） または "resume"（再表示：再開）
let rulesMode = "start";
let hasStartedGame = false;

/**
 * 説明ダイアログを開く
 * @param {"start" | "resume"} mode
 */
function openRulesDialog(mode = "resume") {
  if (!rulesDialog) return;
  rulesMode = mode;

  if (rulesActionBtn) {
    rulesActionBtn.textContent = mode === "start" ? "スタート" : "再開";
  }

  if (!rulesDialog.open) {
    rulesDialog.showModal();
  }
}

/**
 * 説明ダイアログを閉じる
 */
function closeRulesDialog() {
  if (!rulesDialog) return;

  if (rulesMode === "start" && !hasStartedGame) {
    hasStartedGame = true;
    // 必要であれば、スタートボタンを押した瞬間に始めたい処理があればここに書く
  }

  if (rulesDialog.open) {
    rulesDialog.close();
  }
}

// 右上の📕ボタンで再表示（再開モード）
openRulesBtn?.addEventListener("click", () => {
  openRulesDialog("resume");
});

// ダイアログ内の「スタート / 再開」ボタンで閉じる
rulesActionBtn?.addEventListener("click", () => {
  closeRulesDialog();
});

// Escキーで閉じられた場合も、初回スタートフラグなどを整合させる
rulesDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeRulesDialog();
});

// 画面読み込み時に最初の説明ダイアログを表示
window.addEventListener("DOMContentLoaded", () => {
  openRulesDialog("start");
});
// 👆ルール説明用Dialog --------------------------------
