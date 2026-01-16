const VID_WIDTH = 960;
const VID_HEIGHT = 720;

let video;
let offscreen;
let soundFile;
let started = false;
let gameOver = false; 
let img;          // img=Cars(white outlaw)
let backgroundImg;
let obstacleImg;   // police roadblock
let gameOverImg;   // you can see this if game over

// rolling road
let roadOffsetY = 0; 
const ROAD_SPEED = 5; 
const CAR_HEIGHT_ADJUST = 20; 
let blurIntensity = 0; 
let bodyOffset = 0.5; // offset middle point

// This is the code for modifying the size of the roadblocks
//  (I initially found that the roadblock textures were severely distorted, 
// and I had to modify the code repeatedly.  Ultimately, Deepseek helped me out with this...).
//ehhhhh.......
let obstacles = []; // call roadblock
const OBSTACLE_WIDTH = 80;     
const OBSTACLE_HEIGHT = 80;     
const MIN_OBSTACLE_DISTANCE = 600; // Initially, the number was set at 30, but after testing,
//  ↑it was found that the quantity was too large to complete the level easily, 
// ↑so it was finally set at 600.
const OBSTACLE_GEN_RATE = 0.6; // Initially, the number was set at 1.2, but after testing,
//  ↑it was found that the quantity was too large to complete the level easily, 
// ↑so it was finally set at 0.6.
const ROAD_PADDING = 100; // ⬅️DStold me to do that，or the road block will randomly be out of the range of Rd
let lastObstacleTime = 0; // ⬅️DS help me to correct this，let original parameter=0 so roadblock will start from the biginning
let collisionCount = 0; // ⬅️how much you hit，start from 0 likewise

const MAX_COLLISIONS = 50; 
// Initially, the number was set at 10, but after testing,
//  ↑But somehow,my bounding detection was a bit in accurate,it will misdetect sometimes
// ↑so it was finally set at 50.

function preload() {
  soundFormats('m4a');
  soundFile = loadSound('alarm.m4a');
  img = loadImage('car top.png');
  backgroundImg = loadImage('20260105185241.png');
  obstacleImg = loadImage('obstacle.png'); 
  gameOverImg = loadImage('game_over.png'); 
}
//↑ this is let img/obimg/gameoverimg bla bla bla

function setup() {
  createCanvas(VID_WIDTH, VID_HEIGHT);
  
  video = createCapture(VIDEO);
  video.size(VID_WIDTH / 3, VID_HEIGHT / 3);
  video.hide();

  offscreen = createGraphics(width * 2, height * 2);
  //↑ the original version is the same size like the hackthon，
  //⬇️I call DS to designa start button for me
  let btn = createButton("!RUN!");
  btn.position(width - 150, height - 30);
  btn.style('font-size', '20px');
  btn.style('padding', '10px 20px');
  btn.style('background-color', '#ff3300');
  btn.style('color', 'white');
  btn.style('border', 'none');
  btn.style('cursor', 'pointer');
  //⬇⬆️I call DS to designa start button for me

  btn.mousePressed(() => {
    // START TO PLAY THE GAME
    if (!started && !gameOver) {
      soundFile.loop();
      started = true;
      gameOver = false; 
    } else if (gameOver) {
      // RESTART
      soundFile.stop();
      soundFile.loop();
      started = true;
      gameOver = false;
    }
    
    blurIntensity = 3; 
    // At the start
    obstacles = [];
    collisionCount = 0;
    lastObstacleTime = millis();
  });
  
  // call roadblock（deepseek help me correct this）
  obstacles = [];
}

// 生成路障函数（确保在道路范围内）
function generateObstacle() {
  // 道路安全区域（使用路障宽度计算）
  const minX = ROAD_PADDING;
  const maxX = VID_WIDTH - ROAD_PADDING - OBSTACLE_WIDTH; 
  
  const minDistance = MIN_OBSTACLE_DISTANCE;
  let tryCount = 0;
  let newObstacleX;
  let obstacleTooClose;
  
  // SET THE RULES--REACH THE MAX HIT POINTS THE GAME WILL OVER
  do {
    obstacleTooClose = false;
    newObstacleX = random(minX, maxX);
    // detect the distance of the roadblock 
    for (const o of obstacles) {
      if (abs(o.x - newObstacleX) < minDistance) {
        obstacleTooClose = true;
        break;
      }
    }
    
    tryCount++;
    if (tryCount > 50) break;
  } while (obstacleTooClose);
  
  // Refresh the roadblocks.
  obstacles.push({
    x: newObstacleX,
    y: -OBSTACLE_HEIGHT,  
    width: OBSTACLE_WIDTH,
    height: OBSTACLE_HEIGHT,
    velocity: ROAD_SPEED * 0.7
  });
}

// how the roadblock appear
function updateObstacles() {
  
  if (gameOver) return;
  
  // how roadblock move on canvas 
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.y += o.velocity;
    
    if (o.y > height + OBSTACLE_HEIGHT) {
      obstacles.splice(i, 1);
      continue;
    }
  }
  
  // randomly refresh roadblock
  if (started && obstacles.length < 6) {
    const timeSinceLast = millis() - lastObstacleTime;
    if (timeSinceLast > (1000 / OBSTACLE_GEN_RATE) && random(10) > 7) {
      generateObstacle();
      lastObstacleTime = millis();
    }
  }
}

// I was having trouble with the aspect ratio of my roadblock images,
// //  so I asked the design team to help me fix this section.⬇️
function drawObstacles(horizontalOffset) {
  if (!obstacleImg) return;
  
  push();
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = "rgba(0,0,0,0.8)";
  
  for (const o of obstacles) {
    const displayHeight = OBSTACLE_HEIGHT
    const displayWidth = obstacleImg.width * (displayHeight / obstacleImg.height);
    const drawX = o.x + horizontalOffset + (OBSTACLE_WIDTH - displayWidth)/2;
    
    image(
      obstacleImg,
      drawX,  
      o.y,
      displayWidth,
      displayHeight
    );
  }
  pop();
}
// I was having trouble with the aspect ratio of my roadblock images,
//  so I asked the design team to help me fix this section.⬆️
// how your car's bounding box will be defined
function getCarCollisionBounds() {
  if (!img) return null;
  
  const scaleFactor = 0.3;
  const carWidth = img.width * scaleFactor;
  const carHeight = img.height * scaleFactor;
  
  return {
    x: width/2 - carWidth/3, 
    y: height - carHeight/1.5 - carHeight/2, 
    width: carWidth/1.5,
    height: carHeight/1.2
  };
}

//how to define the collision
function checkCollisions() {
  const car = getCarCollisionBounds();
  if (!car) return false;
  
  for (const o of obstacles) {
    if (
      car.x + car.width > o.x &&
      car.x < o.x + o.width &&
      car.y + car.height > o.y &&
      car.y < o.y + o.height
    ) {
      return true;
    }
  }
  return false;
}

//game over
function handleGameOver() {
  started = false;
  gameOver = true;
  soundFile.stop();
  
  // This is the picture and the text will shown on the screen if the game is over
  if (gameOverImg) {
    imageMode(CENTER);
    push();
    image(gameOverImg, width/2, height/2, width, height);
    fill(255, 0, 0);
    textSize(24);
    textAlign(CENTER, TOP);
    text("The law is impartial and unforgiving; let this serve as a constant warning.", width/2, height - 100);
    pop();
  }
}

// the poportion of offset value/ how much pixels your move
const MAX_BG_OFFSET = 0.6; // 

function draw() {
  // body swaying detection
  let centerX = width / 2;
  if (video.loadedmetadata && video.width > 0 && !gameOver) {
    video.loadPixels();
    let leftWeight = 0;
    let rightWeight = 0;
    
    const colWidth = 10; 
    
   //left side area detection
    for (let y = 0; y < video.height; y++) {
      for (let x = 0; x < colWidth; x++) {
        let idx = (y * video.width + x) * 4;
        let r = video.pixels[idx];
        let g = video.pixels[idx+1];
        let b = video.pixels[idx+2];
        leftWeight += (r + g + b) / 3;
      }
    }
    
    // right side area detection
    for (let y = 0; y < video.height; y++) {
      for (let x = video.width - colWidth; x < video.width; x++) {
        let idx = (y * video.width + x) * 4;
        let r = video.pixels[idx];
        let g = video.pixels[idx+1];
        let b = video.pixels[idx+2];
        rightWeight += (r + g + b) / 3;
      }
    }
    
    if (leftWeight + rightWeight > 0) {
      bodyOffset = rightWeight / (leftWeight + rightWeight);
      bodyOffset = constrain(bodyOffset, 0.1, 0.9);
    }
  }

  // === let background rolling from upside to downside ===
  push();
  
  let bgShiftX = map(bodyOffset, 0, 1, MAX_BG_OFFSET, -MAX_BG_OFFSET);
  let horizontalOffset = bgShiftX * width;
  
  // dont let it rolling forever！⬇↓
  if (started && !gameOver) roadOffsetY += ROAD_SPEED;
  if (roadOffsetY >= height) roadOffsetY = 0;
  
  if (blurIntensity > 0) {
    drawingContext.filter = `blur(${blurIntensity}px)`;
    blurIntensity *= 0.95; 
  }
  
  if (backgroundImg) {
    image(
      backgroundImg, 
      horizontalOffset,
      roadOffsetY - height, 
      width, 
      height * 2
    );
  }
  
  pop();

  // how roadblock detect whether you crash on them or not
  if (started && !gameOver) {
    updateObstacles();
    drawObstacles(horizontalOffset);
    
   // ⬇️DS told me this is to prevent 
    if (checkCollisions() && !gameOver) {
      if (frameCount % 10 === 0) {
        collisionCount++;
        if (collisionCount >= MAX_COLLISIONS) {
          handleGameOver();
        }
      }
      
      push();
      fill(255, 50, 50, 100);
      rect(0, 0, width, height);
      pop();
    }
  }

  // cars 
  if (img && !gameOver) {
    push();
    
    let driftCompensation = bgShiftX * 0.4;
    let driftRotation = bgShiftX * 10;
    
    let scaleFactor = 0.3 + 0.1 * (1 - abs(bgShiftX) / MAX_BG_OFFSET);
    let carWidth = img.width * scaleFactor;
    let carHeight = img.height * scaleFactor;
    
    drawingContext.shadowBlur = 15 + 10 * abs(bgShiftX);
    drawingContext.shadowColor = `rgba(0,0,0,${0.4 + 0.4 * abs(bgShiftX)})`;
    
    imageMode(CENTER);
    translate(width/2 + driftCompensation, height - carHeight/1.5);
    rotate(radians(driftRotation));
    image(img, 0, 0, carWidth, carHeight);
    
    pop();
  }

  
  push();
  translate(width - VID_WIDTH/3 - 20, 20);
  scale(-1, 1);
  image(video, -VID_WIDTH/3, 0, VID_WIDTH/3, VID_HEIGHT/3);
  pop();
  
  // the more movement you do，the larger Excitement level
  // the more roadblock you hit，the more score you get（MAX50)
  // the more roadblock you hit，the more score you get
  // all will shown base on these⬇️
  if (!gameOver) {
    push();
    textSize(20);
    textAlign(CENTER, CENTER);
    fill(255, 0, 0);
    
    let driftPower = abs(3*bgShiftX) * 100;
    text(`Excitement level: ${floor(driftPower)}%`, width/2, 30);
    
    let barWidth = width * 0.6;
    let barX = width/2 - barWidth/2;
    
    stroke(255);
    strokeWeight(2);
    noFill();
    rect(barX, 60, barWidth, 15);//this is the offset value based on hackthon
    
    let indicatorPos = map(bodyOffset, 0, 1, barX, barX + barWidth);
    fill(255, 0, 0);
    ellipse(indicatorPos, 67.5, 25, 25);//this is the offset value based on hackthon
    
    fill(0, 0, 255);
    text(`offset value: ${bgShiftX.toFixed(2)}`, width/2, 100);
    
    fill(255);
    text(`Collisions: ${collisionCount}/${MAX_COLLISIONS}`, width/2, 130);
    
    // ↓DS add this alarm，wiredly
    if (collisionCount >= MAX_COLLISIONS - 2) {
      fill(255, 50, 50); 
    }
    pop();
  }
  
  //this if can make the gameover happened
  if (gameOver) {
    handleGameOver();
  }
}
