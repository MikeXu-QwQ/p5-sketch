const VID_WIDTH = 320;
const VID_HEIGHT = 240;

let video;
let offscreen;
let soundFile;
let started = false;
function preload() {
  // 载入音频文件 (放在和html同级目录)
  soundFormats('m4a');
  soundFile = loadSound('drift.m4a');
  
  img = loadImage('car2.png');
}

function setup() {
  createCanvas(VID_WIDTH * 2, VID_HEIGHT * 2);

  video = createCapture(VIDEO);
  video.size(VID_WIDTH, VID_HEIGHT);
  video.hide();

  offscreen = createGraphics(VID_WIDTH, VID_HEIGHT);

   let btn = createButton("Start drifting!");
  btn.position(290, 390);
  btn.mousePressed(() => {
    soundFile.loop();
    started = true;
  });
}

function draw() {
  background(0);
push();
  translate(width, 0);  // 将原点移动到右侧
  scale(-1, 1); 
  
  video.loadPixels();
  offscreen.loadPixels();

  // 摇晃参数
  let wobble = sin(frameCount * 0.08) * 10;
  let wobbleY = cos(frameCount * 0.08) * 5;

  offscreen.tint(255, 10);
  offscreen.image(video, wobble, wobbleY);

  push();
  translate(width / 2, height / 2);
  imageMode(CENTER);
  tint(255, 0, 0, 100);
  image(offscreen, wobble, wobbleY, width, height);
  tint(0, 0, 255, 100);
  image(offscreen, -wobble, -wobbleY, width, height);
  tint(255, 100);
  image(offscreen, 0, 0, width, height);
  pop();

  filter(BLUR, 1);

  noTint();
  image(video, 10, 10, VID_WIDTH / 3, VID_HEIGHT / 3);

  // ====== 分析图像亮度重心 (判断左右偏移) ======
  let brightnessSum = 0;
  let weightedXSum = 0;

  for (let y = 0; y < VID_HEIGHT; y += 5) {
    for (let x = 0; x < VID_WIDTH; x += 5) {
      let index = (y * VID_WIDTH + x) * 4;
      let r = video.pixels[index];
      let g = video.pixels[index + 1];
      let b = video.pixels[index + 2];
      let bright = (r + g + b) / 3;
      brightnessSum += bright;
      weightedXSum += bright * x;
    }
  }

  if (brightnessSum > 0) {
    let centerX = weightedXSum / brightnessSum;

    // 转换为 [-1, 1] 范围
    let offset = map(centerX, 0, VID_WIDTH, -1, 1);

    // 根据偏移控制音量 (0 ~ 1)
    let volume = map(abs(offset), 0, 1, 1.0, 0.1);
    soundFile.setVolume(volume);

    // 可视化偏移
    fill(255);
    noStroke();
    ellipse(map(centerX, 0, VID_WIDTH, 0, width), height - 20, 20, 20);
    textSize(16);
    textAlign(CENTER);
    text(`Offset: ${offset.toFixed(2)}  Volume: ${volume.toFixed(2)}`, width / 2, height - 40);
  }
  image(img, 0, 0);
}