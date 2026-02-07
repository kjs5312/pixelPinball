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
let countBalls =[];

const render = Render.create({
  canvas: document.getElementById("world"),
  engine: engine,
  options: {
    width: 1000,
    height: 5650,
    wireframes: false,
    background: "#121212"
  }
});

Render.run(render);
Runner.run(Runner.create(), engine);
engine.timing.timeScale = 0.9;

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
    const startY = 40;      // 위쪽 시작 지점 여백

    const canvasWidth = render.canvas.width;
    const availableWidth = canvasWidth - (startX * 1.8);
    const itemsPerRow = Math.floor(availableWidth / spacingX);

    const existingBalls = Composite.allBodies(world).filter(body => body.label === "ball");

    const srcRoot = "img/creator/circle_edit/";
    const extention = ".png";
    if(waitingBalls.length + Number(count) >= 84){
      alert("공갯수는 84개로 제한했습니다");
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
}

/* 공에 label */
Events.on(render, 'afterRender', () => {
  const context = render.context;
  const bodies = Composite.allBodies(engine.world);

  context.font = "14px Arial";
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";

  bodies.forEach(body => {
    if (body.userName) {
      const { x, y } = body.position;
      context.fillText(body.userName, x, y - 25); 
    }
  });
});

/* 공 리셋 */
function reset(){
    waitingBalls.forEach(ball => Composite.remove(world, ball));

    document.getElementById("nameInput").value = "";
    document.getElementById("inputVal").value = 1;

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
  confetti.reset();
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
  /* 공 생성시 남은 갯수 표시 */


}
// #endregion

// #region 공갯수
  function renderCountPanel(countBalls) {
    const panel = document.getElementById("countPanel");
    panel.innerHTML = "";
    countBalls.forEach(item => {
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
const leftWall  = Bodies.rectangle(200, 300, 20, 1600, 
                { 
                  isStatic: true, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });
const rightWall = Bodies.rectangle(800, 300, 20, 1600,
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
const twist1_left=Bodies.rectangle(288, 1380, 20, 600, 
                { 
                  isStatic: true, 
                  angle: -0.3,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const twist1_right=Bodies.rectangle(712, 1380, 20, 600,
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
const zigzag1_left=Bodies.rectangle(243, 1805, 20, 400, 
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

const zigzag1_right=Bodies.rectangle(490, 1810, 20, 400,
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
const zigzag2_left=Bodies.rectangle(243, 2085, 20, 400, 
                { 
                  isStatic: true, 
                  angle: -0.75,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const zigzag2_right=Bodies.rectangle(490, 2090, 20, 400,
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
const twist2_left=Bodies.rectangle(218, 2335, 20, 400, 
                { 
                  isStatic: true, 
                  angle: 0.95,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const twist2_right=Bodies.rectangle(780, 2345, 20, 400,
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
  const st2_left=Bodies.rectangle(59, 2845, 20, 400, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st2_right=Bodies.rectangle(938, 2852, 20, 399,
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
  const st3_left=Bodies.rectangle(59, 3345, 20, 1800, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st3_right=Bodies.rectangle(938, 3355, 20, 1800,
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
  const st4_left=Bodies.rectangle(59, 4390, 20, 1200, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: '#333333',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const st4_right=Bodies.rectangle(938, 4390, 20, 1200,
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
 const twist3_left=Bodies.rectangle(258, 5128, 20, 500, 
                { 
                  isStatic: true, 
                  angle: -0.95,
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  const twist3_right=Bodies.rectangle(737, 5128, 20, 500,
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
const st5_left=Bodies.rectangle(457, 5441, 20, 350, 
                { 
                  isStatic: true, 
                  render:{
                    fillStyle: '#333333',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

const st5_right=Bodies.rectangle(538, 5441, 20, 350,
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
  const unvisable1_left=Bodies.rectangle(19, 3750, 100, 2600, 
                  { 
                    isStatic: true, 
                    render:{
                      fillStyle: 'rgba(0,0,0,0)',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });

  const unvisable1_right=Bodies.rectangle(980, 3750, 100, 2600,
                  { 
                    isStatic: true,
                    render:{
                      fillStyle: 'rgba(0,0,0,0)',
                      strokeStyle: 'rgba(0,0,0,0)', 
                      lineWidth:0 
                    }
                  });
  Composite.add(world, [unvisable1_left, unvisable1_right]);

 const unvisable2_left=Bodies.rectangle(235, 5133, 50, 470, 
                { 
                  isStatic: true, 
                  angle: -0.95,
                  render:{
                    fillStyle: 'rgba(0,0,0,0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  const unvisable2_right=Bodies.rectangle(758, 5133, 50, 470,
                { 
                  isStatic: true,
                  angle: 0.95, 
                  render:{
                    fillStyle: 'rgba(0,0,0,0)',
                    strokeStyle: 'rgba(0,0,0,0)', 
                    lineWidth:0 
                  }
                });

  Composite.add(world, [unvisable2_left, unvisable2_right]);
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
  { x: 430, y: 2350, a: -0.3, b: 150 },
  { x: 620, y: 2490, a: 0.4, b: 200 },
  { x: 200, y: 2580, a: -0.3, b: 150 },
  { x: 320, y: 2700, a: -0.4, b: 130 },
  { x: 500, y: 2800, a: 0.3, b: 180 },
  { x: 770, y: 2690, a: -0.4, b: 130 },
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
  {x: 180, y: 3350, w:220, h:33, dir:-1},
  {x: 400, y: 3350, w:220, h:33, dir:1},
  {x: 620, y: 3350, w:220, h:33, dir:-1},
  {x: 830, y: 3350, w:220, h:33, dir:1},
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
  {x:110,y:3650, l:80, h:15, a: 0.1},
  {x:886,y:3650, l:80, h:15, a: -0.1},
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
  { x: 260, y: 4250, a: -0.3, b: 217 , h:117, img:'img/obstacle/ddobokobstacle.png'},
  { x: 600, y: 4130, a: 0.5, b: 150, h:128, img:'img/obstacle/ppuyoobstacle.png'},
  { x: 400, y: 4540, a: 0.3, b: 150, h:167, img:'img/obstacle/pixelobstacle.png' },
  { x: 125, y: 4460, a: 0.4, b: 120, h:61, img:'img/obstacle/ag24food.png'},
  { x: 780, y: 4370, a: -0.3, b: 180, h:169, img:'img/obstacle/doughnutobstacle.png' },
  { x: 650, y: 4600, a: -0.4, b: 120, h:95,  img:'img/obstacle/imnaobstacle.png'},
  { x: 300, y: 4800, a: 0.18, b: 120, h:95,  img:'img/obstacle/bbongeobstacle.png'},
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
  {x: 360, y: 5120, w:240, h:40, dir:-1, scale: 1.5, speed: 0.02},
  {x: 422, y: 5295, w:250, h:45, dir:-1, scale: 2, speed:0.014},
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
  const finishLine = Bodies.rectangle(500, 5570, 200, 10, {
    isStatic: true,
    isSensor: true, // 감지 
    render: {
        // fillStyle: 'rgba(0,0,0,0)', // 통과지점을 확인하기 위한 반투명 색상
        fillStyle: 'rgb(248, 248, 248)',
                      strokeStyle: 'rgb(255, 255, 255)', 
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
      //  공 객체
      const ballBody = bodyA.label === 'ball' ? bodyA : bodyB;

      //  공의 정보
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

  if (remainBalls.length <= 5 && !slowApplied) {
    engine.timing.timeScale = 0.5;
    slowApplied = true;
  }

  const lastPlayer = countBalls.filter(item => item.ballCount > 0);

  if (lastPlayer.length === 1) {
    const winnerBox = document.getElementById("winnerBox");
    const winnerName = document.getElementById("winnerName");

    winnerName.textContent = lastPlayer[0].userName;
    winnerBox.classList.remove("hidden");

    fireConfetti();

    engine.timing.timeScale = 0.9;
    slowApplied = false;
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

const userList = [
  // id: img 이름, name: 공, 공만드는곳에 표시할 이름
  { id: "ag24", name: "아구이뽀" },
  { id: "badgirl", name: "악녀" },
  { id: "bbibu", name: "삐부" },
  { id: "bbonge", name: "김뿡" },
  { id: "chaehyeonzzi", name: "채현찌" },
  { id: "chohong", name: "이초홍" },
  { id: "ddolbok", name: "김똘복" },
  { id: "esam", name: "윤이샘" },
  { id: "ganggi", name: "강지" },
  { id: "hangdol", name: "행돌" },
  { id: "imnauen", name: "임나은" },
  { id: "j1nu", name: "김지누" },
  { id: "dduddi", name: "김뚜띠" },
  { id: "luda", name: "루다" },
  { id: "manggae", name: "망개" },
  { id: "nambong", name: "남봉" },
  { id: "nanayang", name: "나나양" },
  { id: "neobul", name: "너불" },
  { id: "noonggot", name: "눈꽃" },
  { id: "nyorong", name: "뇨롱" },
  { id: "sahyang", name: "금사향" },
  { id: "silph", name: "실프" },
  { id: "sulbaek", name: "설백" },
  { id: "chamcham", name: "탬탬버린" },
  { id: "yeonbini", name: "연비니" }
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
  // userList
  //   .filter(u => u.name.toLowerCase().includes(keyword))
  //   .forEach(u => {
  //     const li = document.createElement("li");
  //     li.textContent = u.name;
  //     li.dataset.id = u.id;

  //     li.addEventListener("mousedown", () => {
  //       nameInput.value = u.name;
  //       selectedUserId = u.id;
  //       selectedUserName = u.name;
  //       list.innerHTML = "";
  //     });

  //     list.appendChild(li);
  //   });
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

  userList.forEach((user, index) => {
    const li = document.createElement("li");
    li.textContent = user.name;
    li.dataset.id = user.id;

    li.addEventListener("mousedown", () => {
      nameInput.value = user.name;
      selectedUserId = user.id;
      selectedUserName = user.name;
      list.style.display = "none";
    });

    list.appendChild(li);
  });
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
      particleCount: 10,
      spread: 70,
      angle: 60,
      origin: { x: 0, y: 0.8}
    });

    myConfetti({
      particleCount: 10,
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
