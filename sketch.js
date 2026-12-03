// 宣告全域變數以儲存渲染器、攝影機、軌道控制器、時鐘與玩家狀態
let renderer;
let camera;
let controls;
let clock;
let raycaster;
let pointer;

let gameStarted = false;
let player = null;        // 玩家角色資料與 3D 群組
let targetMarker = null;  // 點擊地面時顯示的目的地光圈標記
let statusMessage = '';
let statusTimer = 0;

// 網頁載入完成後執行初始化、綁定開始面板事件並啟動動畫迴圈
window.addEventListener('DOMContentLoaded', () => {
  initRendererAndCamera();
  initScene();
  setupStartMenu();
  setupMouseMoveInput();
  clock = new THREE.Clock();
  window.addEventListener('resize', onWindowResize);
  animate();
});

// 初始化 WebGL 渲染器、透視攝影機與 OrbitControls
function initRendererAndCamera() {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    500
  );
  camera.position.set(16, 20, 38);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(4, 2, 4);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 6;
  controls.maxDistance = 120;
  controls.update();

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
}

// 綁定開始遊戲面板輸入與按鈕
function setupStartMenu() {
  const startBtn = document.getElementById('start-btn');
  const overlay = document.getElementById('start-overlay');
  const hudTip = document.getElementById('hud-tip');

  startBtn.addEventListener('click', () => {
    const rawName = document.getElementById('player-name').value.trim();
    const config = {
      name: rawName || '探險家',
      shirtColor: document.getElementById('shirt-color').value,
      hairColor: document.getElementById('hair-color').value,
      wearPlaid: document.getElementById('wear-plaid').checked,
      wearBackpack: document.getElementById('wear-backpack').checked,
      withPet: document.getElementById('with-pet').checked
    };

    createPlayerSystem(config);
    overlay.style.display = 'none';
    hudTip.style.display = 'block';
    gameStarted = true;
    showStatus(`歡迎 ${config.name}！點擊草地、平台或橋樑移動（不可走水面或穿過障礙物）`, 4);
  });
}

// 產生格紋 Canvas 貼圖供「是否戴格子」配件使用
function createPlaidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
  for (let x = 0; x < 128; x += 32) {
    ctx.fillRect(x, 0, 12, 128);
  }
  ctx.fillStyle = 'rgba(30, 64, 175, 0.5)';
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// 產生頭頂玩家名稱懸浮牌貼圖
function createNameSprite(nameText) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(16, 12, 224, 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.55, 1);
  sprite.position.set(0, 2.25, 0);
  return sprite;
}

// 建立玩家角色、配件與跟隨寵物
function createPlayerSystem(config) {
  // 若已有舊玩家先移除
  if (player && player.group) {
    scene.remove(player.group);
  }
  if (player && player.petGroup) {
    scene.remove(player.petGroup);
  }
  if (targetMarker) {
    scene.remove(targetMarker);
  }

  const group = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  // 身體
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.82, 0.34), shirtMat);
  body.position.y = 0.92;
  body.castShadow = true;
  group.add(body);

  // 頭部
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  group.add(head);

  // 頭髮（蓋在頭頂與後腦）
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  hair.position.set(0, 1.6, -0.02);
  hair.rotation.x = -0.25;
  hair.castShadow = true;
  group.add(hair);

  // 是否戴格子：加上格紋帽飾
  if (config.wearPlaid) {
    const plaidTex = createPlaidTexture();
    const plaidMat = new THREE.MeshStandardMaterial({ map: plaidTex, roughness: 0.65 });
    const hatTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), plaidMat);
    hatTop.position.set(0, 1.84, 0.02);
    hatTop.castShadow = true;
    group.add(hatTop);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.22), plaidMat);
    brim.position.set(0, 1.78, 0.24);
    brim.castShadow = true;
    group.add(brim);
  }

  // 是否背背包：在角色背後加上背包
  if (config.wearBackpack) {
    const packMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 });
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.22), packMat);
    backpack.position.set(0, 0.98, -0.26);
    backpack.castShadow = true;
    group.add(backpack);
  }

  // 左右腳
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 8), pantsMat);
  leftLeg.position.set(-0.14, 0.26, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 8), pantsMat);
  rightLeg.position.set(0.14, 0.26, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // 頭頂玩家名稱牌
  const nameSprite = createNameSprite(config.name);
  group.add(nameSprite);

  // 出生在平台 3 草地上（x: 0, z: 16, y: 1.66）
  const startX = 0;
  const startZ = 16;
  const startY = 1.66;
  group.position.set(startX, startY, startZ);
  scene.add(group);

  // 是否帶著寵物：建立跟隨在玩家身後的小寵物
  let petGroup = null;
  if (config.withPet) {
    petGroup = new THREE.Group();
    const petMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 });
    const petBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.52), petMat);
    petBody.position.y = 0.28;
    petBody.castShadow = true;
    petGroup.add(petBody);

    const petHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), petMat);
    petHead.position.set(0, 0.48, 0.28);
    petHead.castShadow = true;
    petGroup.add(petHead);

    petGroup.position.set(startX - 1.1, startY, startZ + 1.0);
    scene.add(petGroup);
  }

  // 建立目的地提示環
  const markerGeo = new THREE.RingGeometry(0.35, 0.58, 24);
  markerGeo.rotateX(-Math.PI / 2);
  const markerMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });
  targetMarker = new THREE.Mesh(markerGeo, markerMat);
  targetMarker.visible = false;
  scene.add(targetMarker);

  player = {
    config,
    group,
    petGroup,
    leftLeg,
    rightLeg,
    radius: 0.55,
    speed: 6.5,
    targetPos: null,
    currentGroundY: startY
  };
}

// 顯示短暫提示訊息
function showStatus(msg, durationSec = 2.5) {
  statusMessage = msg;
  statusTimer = durationSec;
}

// 綁定滑鼠按下事件：移動到滑鼠按下的位置
function setupMouseMoveInput() {
  renderer.domElement.addEventListener('pointerdown', event => {
    if (!gameStarted || !player) return;
    // 僅處理滑鼠左鍵點擊（避免右鍵平移視角干擾）
    if (event.button !== 0) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    // 檢測可走地面（平台草地、101 島草地、橋面）
    const walkHits = raycaster.intersectObjects(walkableMeshes, false);
    if (walkHits.length > 0) {
      const hit = walkHits[0];
      const walkY = hit.object.userData.walkY || hit.point.y;
      const dest = new THREE.Vector3(hit.point.x, walkY, hit.point.z);

      // 檢查目標點是否太靠近靜態障礙物
      const blockedBy = findBlockingObstacle(dest.x, dest.z, player.radius + 0.25);
      if (blockedBy) {
        showStatus(`那裡有「${blockedBy.label}」擋住，無法走到該位置！`);
        return;
      }

      player.targetPos = dest;
      targetMarker.position.set(dest.x, walkY + 0.04, dest.z);
      targetMarker.visible = true;
      showStatus(`前往 (${dest.x.toFixed(1)}, ${dest.z.toFixed(1)})`);
      return;
    }

    // 若沒有點到可走地面，檢查是否點到水面
    const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const waterPoint = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(waterPlane, waterPoint)) {
      showStatus('玩家角色不能走水面！請點擊草地、橋樑或 101 島嶼。');
    }
  });
}

// 檢查指定 (x, z) 是否與靜態障礙物（樹、物品、山壁、101 房屋）碰撞
function findBlockingObstacle(x, z, extraRadius = 0) {
  for (const obs of staticObstacles) {
    const dx = x - obs.x;
    const dz = z - obs.z;
    const minDist = obs.radius + extraRadius;
    if (dx * dx + dz * dz < minDist * minDist) {
      return obs;
    }
  }
  return null;
}

// 檢查指定 (x, z) 是否與其他移動中的人、單車、小狗或小貓碰撞
function findBlockingMover(x, z, extraRadius = 0) {
  for (const m of movers) {
    if (!m.mesh) continue;
    const dx = x - m.mesh.position.x;
    const dz = z - m.mesh.position.z;
    const moverRadius = m.type === 'cyclist' ? 0.95 : 0.65;
    const minDist = moverRadius + extraRadius;
    if (dx * dx + dz * dz < minDist * minDist) {
      return m.type === 'cyclist' ? '單車騎士' : m.type === 'walker' ? '行人' : '小動物';
    }
  }
  return null;
}

// 根據目前 (x, z) 取得所在的合法可走地面高度；若在水面上則回傳 null
function getWalkableGroundY(x, z) {
  // 1. 三塊方形平台草地（頂面 Y = 1.66）
  const grassBoxes = [
    { x: -16, z: -12, w: 17.2, d: 17.2, y: 1.66 },
    { x: 16,  z: -12, w: 17.2, d: 17.2, y: 1.66 },
    { x: 0,   z: 16,  w: 19.2, d: 17.2, y: 1.66 }
  ];
  for (const b of grassBoxes) {
    if (Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2) {
      return b.y;
    }
  }

  // 2. 101 大樓島嶼草地（中心 x=28, z=-42，半徑 11.5，頂面 Y = 1.6）
  const dxIsland = x - 28;
  const dzIsland = z - (-42);
  if (dxIsland * dxIsland + dzIsland * dzIsland <= 11.5 * 11.5) {
    return 1.6;
  }

  // 3. 四座橋樑走道（寬度 3.6，半寬留 1.55 避免踩出橋邊落水，橋面高度約 Y = 1.7）
  const bridgeSegments = [
    { a: new THREE.Vector2(-7, -12),  b: new THREE.Vector2(7, -12),  halfW: 1.55, y: 1.7 },
    { a: new THREE.Vector2(-12, -3),  b: new THREE.Vector2(-5, 7),    halfW: 1.55, y: 1.7 },
    { a: new THREE.Vector2(12, -3),   b: new THREE.Vector2(5, 7),     halfW: 1.55, y: 1.7 },
    { a: new THREE.Vector2(18, -20),  b: new THREE.Vector2(24, -32),  halfW: 1.55, y: 1.7 }
  ];
  const p = new THREE.Vector2(x, z);
  for (const seg of bridgeSegments) {
    const ab = new THREE.Vector2().subVectors(seg.b, seg.a);
    const lenSq = ab.lengthSq();
    const t = Math.max(0, Math.min(1, new THREE.Vector2().subVectors(p, seg.a).dot(ab) / lenSq));
    const closest = seg.a.clone().addScaledVector(ab, t);
    if (p.distanceTo(closest) <= seg.halfW) {
      return seg.y;
    }
  }

  // 不在任何草地、島嶼或橋面上，代表屬於水面區域
  return null;
}

// 更新玩家移動、碰撞避讓與寵物跟隨
function updatePlayer(deltaSec, timeSec) {
  if (!gameStarted || !player) return;

  const { group, petGroup, leftLeg, rightLeg, speed, radius } = player;
  let isMoving = false;

  if (player.targetPos) {
    const toTarget = new THREE.Vector3(
      player.targetPos.x - group.position.x,
      0,
      player.targetPos.z - group.position.z
    );
    const dist = toTarget.length();

    if (dist < 0.18) {
      player.targetPos = null;
      if (targetMarker) targetMarker.visible = false;
    } else {
      toTarget.normalize();
      const stepDist = Math.min(dist, speed * deltaSec);
      const nextX = group.position.x + toTarget.x * stepDist;
      const nextZ = group.position.z + toTarget.z * stepDist;

      // 檢查下一步是否會踏入水面
      const nextGroundY = getWalkableGroundY(nextX, nextZ);
      // 檢查下一步是否會穿過靜態障礙物（樹、物品、山壁、101 房屋）
      const hitStatic = findBlockingObstacle(nextX, nextZ, radius);
      // 檢查下一步是否會穿過其他移動中的人／單車／動物
      const hitMover = findBlockingMover(nextX, nextZ, radius);

      if (nextGroundY === null) {
        player.targetPos = null;
        if (targetMarker) targetMarker.visible = false;
        showStatus('前方是水面，已停止移動！');
      } else if (hitStatic) {
        player.targetPos = null;
        if (targetMarker) targetMarker.visible = false;
        showStatus(`被「${hitStatic.label}」擋住，無法穿過！`);
      } else if (hitMover) {
        player.targetPos = null;
        if (targetMarker) targetMarker.visible = false;
        showStatus(`前方有「${hitMover}」，已停止避免碰撞！`);
      } else {
        // 合法移動：更新位置、高度與面向方向
        group.position.x = nextX;
        group.position.z = nextZ;
        group.position.y = nextGroundY;
        player.currentGroundY = nextGroundY;

        const angleY = Math.atan2(toTarget.x, toTarget.z);
        group.rotation.y = angleY;
        isMoving = true;
      }
    }
  }

  // 走路擺腳動畫
  if (isMoving) {
    const swing = Math.sin(timeSec * 12) * 0.45;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    group.position.y = player.currentGroundY + Math.abs(Math.sin(timeSec * 12)) * 0.05;
  } else {
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    group.position.y = player.currentGroundY;
  }

  // 更新跟隨寵物位置（保持在玩家後方並貼合合法地面）
  if (petGroup) {
    const backOffset = new THREE.Vector3(0, 0, -1.25).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      group.rotation.y
    );
    const desiredPetX = group.position.x + backOffset.x;
    const desiredPetZ = group.position.z + backOffset.z;
    const petGroundY = getWalkableGroundY(desiredPetX, desiredPetZ);

    if (petGroundY !== null && !findBlockingObstacle(desiredPetX, desiredPetZ, 0.35)) {
      petGroup.position.x = THREE.MathUtils.lerp(petGroup.position.x, desiredPetX, 0.12);
      petGroup.position.z = THREE.MathUtils.lerp(petGroup.position.z, desiredPetZ, 0.12);
      petGroup.position.y = petGroundY + Math.abs(Math.sin(timeSec * 10)) * 0.03;
      petGroup.lookAt(group.position.x, petGroup.position.y, group.position.z);
    }
  }

  // 更新左上角提示列內容
  const hudTip = document.getElementById('hud-tip');
  if (hudTip) {
    if (statusTimer > 0) {
      statusTimer -= deltaSec;
    } else {
      statusMessage = '';
    }
    const baseLine = `玩家：<b>${player.config.name}</b> ｜ 左鍵點擊地面移動 ｜ 右鍵或滾輪調整視角`;
    hudTip.innerHTML = statusMessage ? `${baseLine}<br><span style="color:#fde047;">${statusMessage}</span>` : baseLine;
  }
}

// 視窗大小變動時更新攝影機長寬比與渲染器尺寸
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// 逐幀更新動畫與渲染 3D 場景的主迴圈
function animate() {
  requestAnimationFrame(animate);

  const deltaSec = clock.getDelta();
  const elapsedSec = clock.getElapsedTime();

  if (typeof updateMovers === 'function') {
    updateMovers(elapsedSec);
  }

  updatePlayer(deltaSec, elapsedSec);

  controls.update();
  renderer.render(scene, camera);
}