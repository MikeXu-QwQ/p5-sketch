let sound;
let amplitude;
let fft;
//rolling background↓
let img;
let img2;
let img3;
let img4;
let img5;
let img6;
let img7;
let img8;
let x = 0;
//new function 
//this runs first, it runs once
function preload() {
  soundFormats('mp3', 'ogg');
  sound = loadSound('CesareLiang - Vice city Theme.mp3');
  img = loadImage('background/BG.png'); //thats my background

  img2 = loadImage('UTE pickup truck/modified.png'); //thats my Jumping car
  img3 = loadImage('UTE pickup truck/WEELS.png'); //thats my Jumping car
  
  img4=loadImage('Rocket/rockets.png'); //thats the Mr.YPA rocket

}

//setup wait for preloading to be done
function setup() {
  createCanvas(1920, 1080);
  textAlign(CENTER);
  
  amplitude = new p5.Amplitude();
  amplitude.setInput(sound);
  sound.setLoop(true);
  
  fft = new p5.FFT(0.5, 256);
  fft.setInput(sound); // set the fft to analyze the sound file
}

function draw() {
  background(0,70);

  

  //visulise the current time 
  let level = amplitude.getLevel();
  let timePosition = map(sound.currentTime(),0,sound.duration(),0,width);
  let circleSize = map(level,0,1,250,500);
  let img2Size = map(level,0,1,img2.height/5,img2.height/2);
  let img3Size = map(level,0,1,img3.width/2,img3.width);
  let img4Size = map(level,0,1,img4.width/15,img4.width/9);
  let img4Size2 = map(level,0,1,img4.height/15,img4.height/9);

  let spectrum = fft.analyze(); // have to do this first for FFT to work

  let spectralCentroid = fft.getCentroid();
//console.log(spectralCentroid); // log this out to analyze the range range of Hertz values in the sound file
  let spectralColor = map(spectralCentroid, 0, 5000, 0, 255); // map from Hertz to color range

// try different frequency ranges "bass", "lowMid", "mid", "highMid", "treble" 
  let energyColor = fft.getEnergy("bass"); // returns a value between 0 - 255

  // draw my background twice,x+=img width(this is my note,i found the reference from deepseek)
  image(img, x, 0, img.width/6, height);
  image(img, x + img.width/6, 0, img.width/6, height);
  x+=-0.0625*energyColor; //what will happened if the background rolling according to the pace?Owo 
  if (x <= -img.width/6) {
    x = 0;
  }

  fill(255);
  noStroke();
  text("press mouse to Start the journey",width/2,20);

  stroke(252, 245, 200,150);
  strokeWeight(0.5*energyColor);
  fill(spectralColor,0.6*energyColor,0.5*energyColor);
  circle(width-timePosition,0.3*timePosition,circleSize);


  //body of pickup truck
  image(img2, 700, 840-0.001*energyColor*energyColor, img2.width/5, img2Size);

  //wheels and rotation
  push(); 
  translate(747 + img3Size / 2, 920 + img3Size / 2);
  rotate(energyColor * 0.05); 
  image(img3, -img3Size / 2, -img3Size / 2, img3Size, img3Size); 
  pop(); 
  
  push();
  translate(1055 + img3Size / 2, 912 + img3Size / 2);
  rotate(energyColor * 0.05);
  image(img3, -img3Size / 2, -img3Size / 2, img3Size, img3Size);
  pop();


  let binHeight = img4.height/ spectrum.length; //decide size of bins

  // Draw bins
  for (let i = 0; i < 7; i++) {
    let binWidth = map(spectrum[i], 0, 255, 0, width/4);
    fill(252, 245, 200,150);
    rect(10+timePosition,405-energyColor+i*binHeight, -binWidth, binHeight);
  }




  //rockets
  image(img4, timePosition, 350-energyColor, img4Size, img4Size2);

}

function mousePressed(){
  //as there is user interaction to play this works
  if(!sound.isPlaying()){
    sound.play();
  }else{
    sound.pause();
    // sound.stop();
  }
}
