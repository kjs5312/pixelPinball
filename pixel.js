const {
  Engine,
  Render,
  Runner,
  Bodies,
  Composite,
  Events
} = Matter;

const engine = Engine.create();
const world = engine.world;

let waitingBalls = [];
let countBalls = [];

let gamming = false;
let minimapHover = false;

let zoomMode = false;
let cameraLock = false;

let startTime = null;

const render = Render.create({
  canvas: document.getElementById("world"),
  engine: engine,
  options: {
    width: 1000,
    height: window.innerHeight,
    // height: 5650,
    wireframes: false,
    background: "#121212"
  }
});

Render.run(render);
Runner.run(Runner.create(), engine);
engine.timing.timeScale = 0.6;

let cameraInitialized = false;

Matter.Events.on(render, "afterRender", () => {
  if (cameraInitialized) return;

  moveCameraTo(0);
  cameraInitialized = true;
});

// #region 공생성, 떨어뜨리기, 초기화

/* 공생성 */
function generateBall(){
    let ballName = getUserId();
    let userName = getUserName();

    const count = document.getElementById('inputVal').value;  // 공 갯수

    if (!selectedUserId) {
      alert("목록에서 이름을 선택해주세요");
      nameInput.focus();
      return;
    } else if(count <= 0){
      alert("공 생성은 1개 이상부터 가능합니다 ㅎㅎ")
      nameInput.focus();
      return;
    }

    const beforeCount = waitingBalls.length;
    const spacingX = 45;    // 가로 간격
    const spacingY = 50;    // 세로 간격
    const startX = 250;      // 왼쪽 시작 지점 여백
    const startY = 0;      // 위쪽 시작 지점 여백

    const canvasWidth = render.canvas.width;
    const availableWidth = canvasWidth - (startX * 1.8);
    const itemsPerRow = Math.floor(availableWidth / spacingX);

    const existingBalls = Composite.allBodies(world).filter(body => body.label === "ball");

    const srcRoot = "img/creator/circle_edit/";
    const extention = ".png";
    if(waitingBalls.length + Number(count) >= 120){
      alert("공갯수는 120개로 제한했습니다");
      return false;
    }else{
    for (let i = 0; i < count; i++) {
        const total = beforeCount + i;
        // 줄(row)과 칸(col) 계산
        const row = Math.floor(total / itemsPerRow);
        const col = total % itemsPerRow;

        const xPos = startX + (col * spacingX);
        const yPos = startY + (row * spacingY);
        
        const ball = Bodies.circle(xPos, yPos, 14, {
            isStatic: true,     // 처음에는 공중에 고정
            restitution: 1.0,      // 탄성
            friction: 0.002,         // 마찰
            frictionAir: 0.02,      // 공기저항
            frictionStatic: 0,
            label: "ball",
            userName: userName,
            // mass:1.0,
            density: 0.0005,
            render: {
                sprite: {
                texture: srcRoot+ballName+extention,
                xScale: 0.3,
                yScale: 0.3
                }
            }
        });

        waitingBalls.push(ball);
        Composite.add(world, ball);
   }
  }
  const ballCount = waitingBalls.filter(ball => ball.userName === userName).length;
  
  const existingUser = countBalls.find(item => item.userName === userName);
  
  if(existingUser){
    existingUser.ballCount = ballCount;
  }else{
    countBalls.push({
      "userName":userName,
      "ballName":ballName,
      "ballCount":ballCount
    });
  }

  renderCountPanel(countBalls);

  nameInput.value = "";
  selectedUserId = null;
  selectedUserName = null;
}

function allCreaterGen(){
  const count = document.getElementById('inputVal').value;  // 공 갯수

  const beforeCount = waitingBalls.length;
  const spacingX = 45;    // 가로 간격
  const spacingY = 50;    // 세로 간격
  const startX = 250;      // 왼쪽 시작 지점 여백
  const startY = 0;      // 위쪽 시작 지점 여백

  const canvasWidth = render.canvas.width;
  const availableWidth = canvasWidth - (startX * 1.8);
  const itemsPerRow = Math.floor(availableWidth / spacingX);

  const srcRoot = "img/creator/circle_edit/";
  const extention = ".png";

  let total = beforeCount;
  for(let i=0; i<count;i++){
    userList.forEach(a => {
      // 줄(row)과 칸(col) 계산
      const row = Math.floor(total / itemsPerRow);
      const col = total % itemsPerRow;
    
      const xPos = startX + (col * spacingX);
      const yPos = startY + (row * spacingY);

      total++;

      const ball = Bodies.circle(xPos, yPos, 14, {
          isStatic: true,     // 처음에는 공중에 고정
          restitution: 1.0,      // 탄성
          friction: 0.002,         // 마찰
          frictionAir: 0.02,      // 공기저항
          frictionStatic: 0,
          label: "ball",
          userName: a.name,
          density: 0.0005,
          render: {
              sprite: {
              texture: srcRoot+a.id+extention,
              xScale: 0.3,
              yScale: 0.3
              }
          }
      });
      waitingBalls.push(ball);
      Composite.add(world, ball);
      const ballCount = waitingBalls.filter(ball => ball.userName === a.name).length;
      
      const existingUser = countBalls.find(item => item.userName === a.name);
      
      if(existingUser){
        existingUser.ballCount = ballCount;
      }else{
        countBalls.push({
          "userName":a.name,
          "ballName":a.id,
          "ballCount":ballCount
        });
      }
    
    });
  }
  renderCountPanel(countBalls);
}



/* 공에 label */
Events.on(render, 'afterRender', () => {
  const bounds = render.bounds;
  const scaleX = render.options.width / (bounds.max.x - bounds.min.x);
  const scaleY = render.options.height / (bounds.max.y - bounds.min.y);

  const context = render.context;
  const bodies = Composite.allBodies(engine.world);

  context.font = "14px Arial";
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";

  bodies.forEach(body => {
    if (body.userName) {
      const { x, y } = body.position;
      const screenX = (x - bounds.min.x) * scaleX;
      const screenY = (y - bounds.min.y) * scaleY;
      context.fillText(body.userName, screenX, screenY - 25); 
    }
  });
});

/* 공 리셋 */
function reset(){
    waitingBalls.forEach(ball => Composite.remove(world, ball));

    document.getElementById("nameInput").value = "";
    document.getElementById("inputVal").value = 1;
    engine.timing.timeScale = 0.6;

    selectedUserId = null;
    selectedUserName = null;

    const panel = document.getElementById("countPanel");
    panel.innerHTML = "";

    waitingBalls.length=0;
    countBalls.length=0;
    const bodies = Composite.allBodies(world);

    bodies.forEach(body => {
      if (body.label === "ball") {
        Composite.remove(world, body);
      }
    });

    document.getElementById("winnerBox").classList.add("hidden");
    document.getElementById("confettiCanvas").classList.add("hidden");

    gamming = false;
    zoomMode = false;
    // cameraAnimating = false;
    zoomAnimating = false;
    targetBounds = null;
    cameraMode = "mid";
    startTime = Date.now();
    cameraY = 0;
    cameraReset();
}

/* 공 속도 조절 */
Matter.Events.on(engine, 'beforeUpdate', () => {
  const maxSpeed = 28; // 적절한 최대 속도 제한

  const balls = Matter.Composite.allBodies(world).filter(body => body.label === "ball");

  balls.forEach(ball => {
    if (ball.speed > maxSpeed) {
      // 현재 속도 방향은 유지하면서 크기만 maxSpeed로 고정
      const ratio = maxSpeed / ball.speed;
      Matter.Body.setVelocity(ball, {
        x: ball.velocity.x * ratio,
        y: ball.velocity.y * ratio
      });
    }
  });
});

/* 공 떨구는거 */
function dropBall() {
  gamming = true;
  startTime = Date.now();

  const allBodies = Composite.allBodies(world);
  allBodies.forEach(body => {
    if (body.label === "ball") {
      Matter.Body.setStatic(body, false);
    }
  });

  waitingBalls = [];
}

/* 공 랜덤 섞기 */
function randomSort(){
  const ballData = waitingBalls.map(ball => ({
    texture: ball.render.sprite.texture,
    userName: ball.userName
  }));

  waitingBalls.sort(() => Math.random() - 0.5);

  waitingBalls.forEach((ball, index) => {
    ball.render.sprite.texture = ballData[index].texture;
    ball.userName = ballData[index].userName;
  });
}
// #endregion



// #region 남은 공갯수
  function renderCountPanel(countBalls) {
    const panel = document.getElementById("countPanel");
    panel.innerHTML = "";

    // 공 많은 순으로 정렬
    const sorted = [...countBalls].sort((a, b) => b.ballCount - a.ballCount);

    sorted.forEach(item => {
      const nameDiv = document.createElement("div");
      nameDiv.className = "count-name";
      nameDiv.textContent = item.userName;

      const countDiv = document.createElement("div");
      countDiv.className = "count-value";
      countDiv.textContent = item.ballCount;

      panel.appendChild(nameDiv);
      panel.appendChild(countDiv);
    });
  }
// #endregion



// #region 벽 세팅 

// #region 가장 처음 벽 세팅
const leftWall  = Bodies.rectangle(200, 500, 20, 1600, 
                { 
                  isStatic: true, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
const rightWall = Bodies.rectangle(800, 500, 20, 1600,
                { 
                  isStatic: true, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
Composite.add(world, [leftWall, rightWall]);
//#endregion 

// #region 첫번째 꺾인벽
const twist1_left=Bodies.rectangle(288, 1580, 20, 600, 
                { 
                  isStatic: true, 
                  angle: -0.3,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const twist1_right=Bodies.rectangle(712, 1580, 20, 600,
                { 
                  isStatic: true,
                  angle: 0.3, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

Composite.add(world, [twist1_left, twist1_right]);
//#endregion

// #region 첫번째 지그재그
const zigzag1_left=Bodies.rectangle(243, 2005, 20, 400, 
                { 
                  isStatic: true, 
                  angle: 0.75,
                  restitution: 0.9,
                  friction: 0,
                  frictionStatic: 0,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const zigzag1_right=Bodies.rectangle(490, 2010, 20, 400,
                { 
                  isStatic: true,
                  angle: 0.75, 
                  restitution: 0.9,
                  friction: 0,
                  frictionStatic: 0,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
Composite.add(world, [zigzag1_left, zigzag1_right]);

// 두번째 지그재그
const zigzag2_left=Bodies.rectangle(243, 2285, 20, 400, 
                { 
                  isStatic: true, 
                  angle: -0.75,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const zigzag2_right=Bodies.rectangle(490, 2290, 20, 400,
                { 
                  isStatic: true,
                  angle: -0.75, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
Composite.add(world, [zigzag2_left, zigzag2_right]);
//#endregion

// #region 두번째 꺾인벽
const twist2_left=Bodies.rectangle(218, 2535, 20, 400, 
                { 
                  isStatic: true, 
                  angle: 0.95,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const twist2_right=Bodies.rectangle(780, 2545, 20, 400,
                { 
                  isStatic: true,
                  angle: -0.95, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
Composite.add(world, [twist2_left, twist2_right]);
//#endregion

// #region 두번째 일자벽
  const st2_left=Bodies.rectangle(59, 3445, 20, 400, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st2_right=Bodies.rectangle(938, 3452, 20, 399,
                  { 
                    isStatic: true,
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });
  Composite.add(world, [st2_left, st2_right]);
//#endregion

// #region 세번째 일자벽
  const st3_left=Bodies.rectangle(59, 3545, 20, 1800, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st3_right=Bodies.rectangle(938, 3555, 20, 1800,
                  { 
                    isStatic: true,
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });
  Composite.add(world, [st3_left, st3_right]);
//#endregion

// #region 네번째 일자벽
  const st4_left=Bodies.rectangle(59, 4590, 20, 1200, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st4_right=Bodies.rectangle(938, 4590, 20, 1200,
                  { 
                    isStatic: true,
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });
  Composite.add(world, [st4_left, st4_right]);
// #endregion

// #region 세번째 꺾인벽
 const twist3_left=Bodies.rectangle(258, 5328, 20, 500, 
                { 
                  isStatic: true, 
                  angle: -0.95,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  const twist3_right=Bodies.rectangle(737, 5328, 20, 500,
                { 
                  isStatic: true,
                  angle: 0.95, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
  Composite.add(world, [twist3_left, twist3_right]);             


// #endregion

// #region 다섯번째 일자벽
const st5_left=Bodies.rectangle(457, 5641, 20, 350, 
                { 
                  isStatic: true, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const st5_right=Bodies.rectangle(538, 5641, 20, 350,
                { 
                  isStatic: true,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
Composite.add(world, [st5_left, st5_right]);
// #endregion

// #region 투명벽 (공 맵뚫 방지)
  const unvisable1_left=Bodies.rectangle(19, 3950, 100, 2600, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: 'rgba(0, 0, 0, 0)',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const unvisable1_right=Bodies.rectangle(980, 3950, 100, 2600,
                  { 
                    isStatic: true,
                    render:{
                      fillStyle: 'rgba(0,0,0,0)',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });
  Composite.add(world, [unvisable1_left, unvisable1_right]);

 const unvisable2_left=Bodies.rectangle(244, 5338, 50, 470, 
                { 
                  isStatic: true, 
                  angle: -0.95,
                  render:{
                    fillStyle: 'rgba(0, 0, 0, 0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  const unvisable2_right=Bodies.rectangle(750, 5338, 50, 470,
                { 
                  isStatic: true,
                  angle: 0.95, 
                  render:{
                    fillStyle: 'rgba(0, 0, 0, 0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  Composite.add(world, [unvisable2_left, unvisable2_right]);
  
  
  const unvisable3_left=Bodies.rectangle(435, 5701, 50, 470, 
                { 
                  isStatic: true, 
                  angle: 0,
                  render:{
                    fillStyle: 'rgba(0, 0, 0, 0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  const unvisable3_right=Bodies.rectangle(565, 5701, 50, 470,
                { 
                  isStatic: true,
                  angle: 0, 
                  render:{
                    fillStyle: 'rgba(0, 0, 0, 0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  Composite.add(world, [unvisable3_left, unvisable3_right]);
// #endregion

// #endregion 


// #region 맨 위 원 장애물
const circleObstacle = [
  {x: 300, y: 700, a: 13},
  {x: 370, y: 700, a: 13},
  {x: 440, y: 700, a: 13},
  {x: 510, y: 700, a: 13},
  {x: 580, y: 700, a: 13},
  {x: 650, y: 700, a: 13},
  {x: 720, y: 700, a: 13},

  {x: 260, y: 850, a: 13},
  {x: 335, y: 850, a: 13},
  {x: 405, y: 850, a: 13},
  {x: 475, y: 850, a: 13},
  {x: 545, y: 850, a: 13},
  {x: 615, y: 850, a: 13},
  {x: 685, y: 850, a: 13},
  {x: 755, y: 850, a: 13},
];

circleObstacle.forEach(p => {
  Composite.add(world, 
    Bodies.circle(p.x-5, p.y, p.a,{
      isStatic: true,
      restitution: 1.1,
      friction: 0.1,
      // friction: 0.8,
      // frictionStatic: 0.9,
      density: 0.01,
      label: "circleObstacle",
      sprite: {
        xScale: 0.6,
        yScale: 0.6
      },
      render: {
        fillStyle: '#444444',
        lineWidth: 0
      }
    })
  );
})
//#endregion

// #region 중간 일자 장애물
const path = [
  { x: 430, y: 2630, a: -0.3, b: 150 },
  { x: 620, y: 2800, a: 0.4, b: 200 },
  { x: 200, y: 2850, a: -0.3, b: 150 },
  { x: 320, y: 2980, a: -0.4, b: 130 },
  { x: 500, y: 3100, a: 0.3, b: 180 },
  { x: 770, y: 2950, a: -0.4, b: 130 },
];

path.forEach(p => {
  Composite.add(world,
                    //시작x,y, 길이, 두깨
    Bodies.rectangle(p.x, p.y, p.b, 8, {
      isStatic: true,
      restitution: 2,
      friction: 0,
      frictionStatic: 0,
      angle: p.a,
      render:{
        fillStyle: '#333333',
        strokeStyle: 'rgba(0,0,0,0)', 
        lineWidth:0,
      }
    })
  );
});

//#endregion

// #region 회전 장애물
const spinnerData = [
  {x: 180, y: 3550, w:220, h:33, dir:-1},
  {x: 400, y: 3550, w:220, h:33, dir:1},
  {x: 620, y: 3550, w:220, h:33, dir:-1},
  {x: 830, y: 3550, w:220, h:33, dir:1},
]

const spinners = [];

spinnerData.forEach(data => {
  const spinner = Bodies.rectangle(data.x, data.y, data.w, data.h, {
    isStatic: false, // 회전해야 하므로 false (축으로 고정할 것임)
    // restitution: 0.9,
    // friction: 0,
    restitution: 0.1,        // ❗ 낮게 (튕기지 않게)
    friction: 0.8,           // ❗ 중요: 공을 밀어내는 느낌
    frictionStatic: 0.9,
    frictionAir: 0,
    render: {
      sprite: {
        texture: 'img/obstacle/pixelnetwork.svg',
        // 중요: 이미지의 실제 픽셀 크기에 맞춰 Scale을 계산해야 합니다.
        // 예를 들어 이미지 가로가 200px인데 width를 100으로 잡았다면 0.5 이미지 픽셀이 어떻게 나올지 몰라서 임의 설정
        xScale: 1.8, 
        yScale: 1.5
      }
    }
  });

  const pivot = Matter.Constraint.create({
    pointA: { x: data.x, y: data.y },
    bodyB: spinner,
    length: 0,
    stiffness: 1,
    render: { visible: false }
  });

  spinners.push(spinner);
  Composite.add(world, [spinner, pivot]);
});

Matter.Events.on(engine, 'beforeUpdate', () => {
  spinners.forEach((s,index) => {
    const direction = spinnerData[index].dir;
    Matter.Body.setAngularVelocity(s, 0.03*direction); // 0.06 속도로 회전
  });
});
//#endregion

// #region 트램펄린 장애물
const trampolineData =[
  {x:110,y:3850, l:80, h:15, a: 0.1},
  {x:886,y:3850, l:80, h:15, a: -0.1},
]

trampolineData.forEach(p => {
Composite.add(world,
    Bodies.rectangle(p.x, p.y, p.l, p.h, {
      isStatic: true,
      restitution: 3, 
      friction: 0,      // 마찰력 제로
      angle: p.a,
      render: {
        fillStyle: '#ff00ff', 
        strokeStyle: '#rgba(0,0,0,0)',
        lineWidth: 3,
        shadowBlur: 20,
        shadowColor: '#ff00ff'
      },
      label: "trampoline"
    })
  )
})


Events.on(engine, 'collisionStart', (event) => {
  event.pairs.forEach((pair) => {
    // 공과 범퍼 벽이 부딪혔는지 확인
    if (pair.bodyA.label === "trampoline" || pair.bodyB.label === "trampoline") {
      const ball = pair.bodyA.label === "ball" ? pair.bodyA : pair.bodyB;
      
      // 공의 현재 속도 방향을 유지하면서 힘만
      Matter.Body.setVelocity(ball, {
        x: ball.velocity.x * 2.4, 
        y: ball.velocity.y * 2.4
      });
    }
  });
});
//#endregion

// #region 마지막 장애물
const pixelObstacle = [
  { x: 260, y: 4350, a: -0.3, b: 217 , h:117, img:'img/obstacle/ddobokobstacle.png'},
  { x: 600, y: 4230, a: 0.5, b: 150, h:128, img:'img/obstacle/ppuyoobstacle.png'},
  { x: 400, y: 4640, a: 0.3, b: 150, h:167, img:'img/obstacle/pixelobstacle.png' },
  { x: 175, y: 4660, a: 0.4, b: 120, h:61, img:'img/obstacle/ag24food.png'},
  { x: 780, y: 4470, a: -0.3, b: 180, h:169, img:'img/obstacle/doughnutobstacle.png' },
  { x: 650, y: 4700, a: -0.4, b: 120, h:95,  img:'img/obstacle/imnaobstacle.png'},
  { x: 300, y: 4900, a: 0.18, b: 120, h:95,  img:'img/obstacle/bbongeobstacle.png'},
];

pixelObstacle.forEach(p => {
  Composite.add(world,
                    //시작x,y, 길이, 두깨
    Bodies.rectangle(p.x, p.y, p.b, p.h, {
      isStatic: true,
      restitution: 2.0,
      friction: 0,
      angle: p.a,
      render:{
        sprite:{
          texture: p.img,
          xScale: 1, 
          yScale: 1
        },
        fillStyle: '#333333',
        strokeStyle: 'rgba(0,0,0,0)', 
        lineWidth:0,
      }
    })
  );
});
//#endregion

// #region 마지막 회전 장애물
const lastspinnerData = [
  {x: 360, y: 5320, w:240, h:40, dir:-1, scale: 1.5, speed: 0.02},
  {x: 422, y: 5495, w:250, h:45, dir:-1, scale: 2, speed:0.014},
]

const lastspinners = [];

lastspinnerData.forEach(data => {
  const spinner = Bodies.rectangle(data.x, data.y, data.w, data.h,{
    isStatic: true, 
    friction: 0.1,
    restitution: 1.0,
    chamfer: { radius: 10 },
    render: {
      sprite: {
        texture: 'img/obstacle/pixelnetwork.svg',
        xScale: data.scale, 
        yScale: data.scale
      }
    }
  });
  lastspinners.push(spinner);

  Composite.add(world, spinner);
});

Matter.Events.on(engine, 'beforeUpdate', () => {
    lastspinners.forEach((s, index) => {
        const direction = lastspinnerData[index].dir;
        const speed = lastspinnerData[index].speed * engine.timing.timeScale;
        
        const newAngle = s.angle + (speed * direction);
        Matter.Body.setAngle(s, newAngle);
        
        Matter.Body.setAngularVelocity(s, speed * direction);
    });
});

// #endregion

// #region 통과지점
  const finishLine = Bodies.rectangle(500, 5770, 200, 10, {
    isStatic: true,
    isSensor: true, // 감지 
    render: {
        fillStyle: 'rgba(0, 0, 0, 0)', // 통과지점을 확인하기 위한 반투명 색상
    },
    label: 'finish' // 감지를 위한 이름표
  });

  Composite.add(world, finishLine);
// #endregion

// #region 통과 이벤트 
let slowApplied = false;

Matter.Events.on(engine, 'collisionStart', (event) => {
  
  event.pairs.forEach((pair) => {
    const { bodyA, bodyB } = pair;
    // 두 물체 중 하나가 'finish'이고, 다른 하나가 'ball'인지 확인
    const isFinishCollision = (bodyA.label === 'finish' && bodyB.label === 'ball') ||
                              (bodyB.label === 'finish' && bodyA.label === 'ball');

    if (isFinishCollision) {
      const ballBody = bodyA.label === 'ball' ? bodyA : bodyB;
      handleBallPass(ballBody);
    }
  });
});

function handleBallPass(ball) {
  const name = ball.userName;
  const target = countBalls.find(u => u.userName === name);

  if (target) {
    target.ballCount--;
    }
    
  renderCountPanel(countBalls);
  Matter.Composite.remove(world, ball);

  const remainBalls = Matter.Composite
    .allBodies(world)
    .filter(b => b.label === "ball");

  if(remainBalls.length <= 15){
    zoomMode = true;
    zoomToFinish();
  }


  if (remainBalls.length <= 5 && !slowApplied) {
    engine.timing.timeScale = 0.3;
    slowApplied = true;
  }

  const lastPlayer = countBalls.filter(item => item.ballCount > 0);

  if (lastPlayer.length === 1) {
    const winnerBox = document.getElementById("winnerBox");
    const winnerName = document.getElementById("winnerName");

    winnerName.textContent = lastPlayer[0].userName;
    winnerBox.classList.remove("hidden");
    slowApplied = false;

    fireConfetti();
  }
}
//  #endregion


// #region 일반 이벤트
function getUserId() {
  return selectedUserId;
}

function getUserName() {
  return selectedUserName;
}

const userList=[
  // id: img 이름, name: 공, 공만드는곳에 표시할 이름
  { id: "j1nu", name: "김지누", platform:"chzzk"},
  { id: "sahyang", name: "금사향", platform:"chzzk" },
  { id: "bbonge", name: "김뿡", platform:"chzzk" },
  { id: "nanayang", name: "나나양", platform:"chzzk" },
  { id: "bbibu", name: "삐부", platform:"chzzk" },
  { id: "chamcham", name: "탬탬버린", platform:"chzzk" },
  { id: "ddolbok", name: "김똘복", platform:"chzzk" },
  { id: "silph", name: "실프", platform:"chzzk" },
  { id: "ag24", name: "아구이뽀", platform:"chzzk" },
  { id: "chohong", name: "이초홍", platform:"chzzk" },
  { id: "ganggi", name: "강지", platform:"chzzk" },
  { id: "badgirl", name: "악녀", platform:"chzzk" },
  { id: "dduddi", name: "김뚜띠", platform:"chzzk" },
  { id: "sulbaek", name: "설백", platform:"chzzk" },
  { id: "imnauen", name: "임나은", platform:"chzzk" },
  { id: "neobul", name: "너불", platform:"chzzk" },
  { id: "hangdol", name: "행돌", platform:"chzzk" },
  { id: "noonggot", name: "눈꽃", platform:"chzzk" },
  { id: "luda", name: "루다", platform:"chzzk" },
  { id: "chaehyeonzzi", name: "채현찌", platform:"chzzk" },
  { id: "nambong", name: "남봉", platform:"chzzk" },
  { id: "yeonbini", name: "연비니", platform:"chzzk" },
  { id: "nyorong", name: "뇨롱", platform:"chzzk" },
  { id: "manggae", name: "망개", platform:"soop" },
  { id: "esam", name: "윤이샘", platform:"soop" },
];

const nameInput = document.getElementById("nameInput");
const list = document.getElementById("autocompleteList");

let selectedUserId = null;
let selectedUserName = null;

let activeIndex = -1;

/* 이름 자동완성 */
nameInput.addEventListener("input", () => {
  const keyword = nameInput.value.trim().toLowerCase();
  // list.innerHTML = "";
  selectedUserId = null;

  if (keyword === "") {
    renderList(userList);
    list.style.display = "block";
  } else {
    const filtered = userList.filter(u =>
      u.name.includes(keyword)
    );
    renderList(filtered);
    list.style.display = "block";
  }
});

/* 방향키로 이름 선택 */
nameInput.addEventListener("keydown", (e) => {
  const items = list.querySelectorAll("li");
  if (!items.length) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    activeIndex = (activeIndex + 1) % items.length;
    updateActive(items);
  }

  if (e.key === "ArrowUp") {
    e.preventDefault();
    activeIndex = (activeIndex - 1 + items.length) % items.length;
    updateActive(items);
  }

  if (e.key === "Enter") {
    e.preventDefault();
    if (activeIndex >= 0) {
      items[activeIndex].dispatchEvent(
        new MouseEvent("mousedown")
      );
    }
  }
});

function updateActive(items) {
  items.forEach((item, idx) => {
    item.classList.toggle("active", idx === activeIndex);
  });

  // 스크롤 자동 따라가기
  items[activeIndex]?.scrollIntoView({
    block: "nearest"
  });
}

/* 이름 선택 안하면 빈문자열 */
nameInput.addEventListener("blur", () => {
  if (!selectedUserId) {
    nameInput.value = "";
    list.style.display = "none";
  }
});

nameInput.addEventListener("focus", () => {
  if(nameInput.value.trim() === ""){
    renderList(userList);
    list.style.display = "block";
  }
});

document.addEventListener("mousedown", e => {
  if (!e.target.closest(".autocomplete-list")) {
    list.style.display = "none";
  }
});

function renderList(userList) {
  list.innerHTML = "";
  activeIndex = -1;

  const chzzkUsers = userList.filter(u => u.platform === "chzzk");
  const soopUsers  = userList.filter(u => u.platform === "soop");

  if (chzzkUsers.length > 0) {
    list.appendChild(makeHeader("img/obstacle/chzzk.svg"));
    chzzkUsers.forEach(u => list.appendChild(makeItem(u)));
  }

  if (soopUsers.length > 0) {
    list.appendChild(makeHeader("img/obstacle/soop.svg"));
    soopUsers.forEach(u => list.appendChild(makeItem(u)));
  }

}

function makeHeader(imgSrc) {
  const div = document.createElement("div");
  div.className = "list-header";
  div.innerHTML = `<img src="${imgSrc}" style="width:70px; margin:10px auto; display:block;">`;
  return div;
}

function makeItem(u) {
  const li = document.createElement("li");
  li.textContent = u.name;
  li.dataset.id = u.id;

  li.addEventListener("mousedown", () => {
    nameInput.value = u.name;
    selectedUserId = u.id;
    selectedUserName = u.name;
    list.innerHTML = "";
    list.style.display = "none";
  });

  return li;
}



const confettiCanvas = document.getElementById("confettiCanvas");

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

resizeConfettiCanvas();
window.addEventListener("resize", resizeConfettiCanvas);

const myConfetti = confetti.create(confettiCanvas, {
  resize: false,
  useWorker: true
});

function fireConfetti() {
  document.getElementById("confettiCanvas").classList.remove("hidden");
  const duration = 2500;
  const end = Date.now() + duration;

  (function frame() {
    myConfetti({
      particleCount: 7,
      spread: 70,
      angle: 60,
      origin: { x: 0, y: 0.8}
    });

    myConfetti({
      particleCount: 7,
      spread: 70,
      angle: 120,
      origin: { x: 1, y: 0.8}
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}
// #endregion


// #region 미니맵

const minimap = document.getElementById("minimap");
const minimapViewport = document.getElementById("minimapViewport");

const renderY = 5500;

minimap.addEventListener("mousemove", (e) => {
  if(!minimapHover) return;
  if(gamming) return;

  const rect = minimap.getBoundingClientRect();
  const ratioY = e.offsetY / rect.height;
  const worldY = ratioY * renderY;
  
  moveCameraTo(worldY);
});

function moveCameraTo(cy) {
  const vw = render.options.width;
  const vh = render.options.height;

  const minY = 0;
  const maxY = 5600;

  const afterY = Math.max(minY, Math.min(cy, maxY));

  Matter.Render.lookAt(render, {
    min: { x: 0, y: afterY - vh / 2 },
    max: { x: vw, y: afterY + vh / 2 }
  });

  updateMinimapViewport(afterY);
}

function updateMinimapViewport(cameraY) {
  const minimapHeight = minimap.clientHeight;
  const vh = window.innerHeight;

  const viewRatio = vh / renderY;
  const boxHeight = minimapHeight * viewRatio;

  const rawTop = ((cameraY - vh / 2) / renderY) * minimapHeight;

  const minTop = 0;
  const maxTop = minimapHeight - boxHeight;
  const safeTop = Math.max(minTop, Math.min(rawTop, maxTop));

  minimapViewport.style.height = `${boxHeight}px`;
  minimapViewport.style.top = `${safeTop}px`;
}


// #endregion


// #region 카메라 따라가기

let cameraMode = "mid";

Matter.Events.on(engine, "afterUpdate", () => {
  if(!gamming) return;
  if(zoomMode) return;
  if(cameraLock) return;

  const balls = Matter.Composite.allBodies(world).filter(b => b.label === "ball");
  if (balls.length === 0) return;

  const elapsed = (Date.now() - startTime) / 1000;

  if (elapsed > 18) {
    cameraMode = "last";
  }

  // y 기준 정렬 (위쪽이 작은값, 아래쪽이 큰값)
  const sorted = balls.slice().sort((a, b) => a.position.y - b.position.y);

  let targetBall;

  if (cameraMode === "mid") {
    // 중간 공 = 중앙 index
    targetBall = sorted[Math.floor(sorted.length / 2)];
  } else {
    // 후발주자 = 가장 위 공
    targetBall = sorted[0];
  }
  
  followBall(targetBall);
});

let cameraY = 0;

function followBall(ball) {
  const targetY = ball.position.y;

  cameraY = cameraY + (targetY - cameraY) * 0.05;

  moveCameraTo(cameraY);
}

minimap.addEventListener("mouseenter", () => {
  minimapHover = true;
});

minimap.addEventListener("mouseleave", () => {
  minimapHover = false;
});
// #endregion


//#region 카메라 결승 고정
let zoomAnimating = false;
let targetBounds = null;


function zoomToFinish() {
  const finish = Matter.Composite.allBodies(world).find(b => b.label === "finish");
  if (!finish) return;

  engine.timing.timeScale = 0.45

  const finishY = finish.position.y;

  // 줌 비율 (0.6이면 더 확대됨)
  const zoomRatio = 0.8;

  const vw = 1000;
  const vh = window.innerHeight;

  const zoomW = vw * zoomRatio;
  const zoomH = vh * zoomRatio;

  const centerX = vw / 2;
  const centerY = finishY - 400;

  targetBounds = {
    min: { x: centerX - zoomW / 2, y: centerY - zoomH / 2 },
    max: { x: centerX + zoomW / 2, y: centerY + zoomH / 2 }
  };
  zoomAnimating = true;
}

Matter.Events.on(engine, "afterUpdate", () => {
  if (!zoomAnimating || !targetBounds) return;

  const lerp = 0.08; // 값이 작을수록 더 천천히 부드러움

  render.bounds.min.x += (targetBounds.min.x - render.bounds.min.x) * lerp;
  render.bounds.min.y += (targetBounds.min.y - render.bounds.min.y) * lerp;

  render.bounds.max.x += (targetBounds.max.x - render.bounds.max.x) * lerp;
  render.bounds.max.y += (targetBounds.max.y - render.bounds.max.y) * lerp;

  // 거의 도착하면 애니메이션 종료
  const dx = Math.abs(render.bounds.min.x - targetBounds.min.x);
  const dy = Math.abs(render.bounds.min.y - targetBounds.min.y);

  if (dx < 0.8 && dy < 0.8) {
    zoomAnimating = false;
  }
});


function cameraReset() {
  cameraLock = true;  // 🔥 followBall 강제 중단

  let startY = render.bounds.min.y;
  let targetY = 0;

  let t = 0;

  function animate() {
    t += 0.03;
    if (t > 1) t = 1;

    let eased = t * (2 - t); // easeOut

    let y = startY + (targetY - startY) * eased;

    moveCameraTo(y);

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      cameraLock = false; // 원하면 false, 아니면 계속 lock 유지
    }
  }

  animate();
}

//#endregion