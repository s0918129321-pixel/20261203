// 宣告全域變數以儲存場景、瀑布水滴、小船、移動物件與碰撞障礙資料
let scene;
let movers = [];            // 存放所有移動中的行人、腳踏車騎士、小狗與小貓
let waterfallDrops = [];    // 存放沿山壁壁緣下落的水流方塊物件
let boats = [];             // 存放水面上緩慢移動與晃動的小船物件
let walkableMeshes = [];    // 存放玩家可站立行走的地面網格（草地、平台、101 島草地、橋面）
let staticObstacles = [];   // 存放靜態障礙物（樹、長椅、路燈、山壁瀑布、101 大樓）

// 初始化 3D 場景的主函式
function initScene() {
  // 重置陣列避免重複初始化時殘留舊物件
  movers = [];
  waterfallDrops = [];
  boats = [];
  walkableMeshes = [];
  staticObstacles = [];

  // 建立 Three.js 場景物件
  scene = new THREE.Scene();
  // 設定場景背景為柔和的淡藍色
  scene.background = new THREE.Color(0xbce6ff);
  // 加入淡藍色霧氣，增加空間遠近層次
  scene.fog = new THREE.Fog(0xbce6ff, 45, 160);

  // 呼叫燈光設定函式
  setupLights();
  // 建立淡藍色水面
  createWater();
  // 在遠景水面建立一座小島，並將 101 大樓與島上造景放上去
  createTaipei101();
  // 在水面上建立會緩慢巡航與晃動的小船
  createBoats();
  // 建立 3 塊帶有黃黑斜條紋側邊的方形平台
  createPlatforms();
  // 在 3 塊平台上建立草地層
  createGrass();
  // 建立連接平台與通往 101 大樓島嶼的黃色欄杆橋樑
  createBridges();
  // 在陸地草地上建立山壁與沿山壁壁緣流下的瀑布與水花
  createWaterfall();
  // 在平台上建立櫻花樹、長椅與路燈
  populateDecorations();
  // 建立走路的行人、騎腳踏車的路人、小狗與小貓
  createMovers();
}

// 設定環境光與產生柔和陰影的平行光
function setupLights() {
  // 建立環境光，讓陰影處保有柔和亮度
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  // 將環境光加入場景
  scene.add(ambientLight);

  // 建立平行光（模擬右上方太陽光）
  const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.85);
  // 設定平行光位置在右上方
  dirLight.position.set(30, 50, 30);
  // 開啟平行光投射陰影的功能
  dirLight.castShadow = true;
  // 設定陰影貼圖解析度
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  // 設定陰影攝影機的涵蓋範圍
  const d = 55;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  // 設定陰影偏移量以減少陰影條紋瑕疵
  dirLight.shadow.bias = -0.0005;
  // 將平行光加入場景
  scene.add(dirLight);
}

// 建立淡藍色的水面
function createWater() {
  // 建立大尺寸水平面幾何體作為水面
  const waterGeo = new THREE.PlaneGeometry(320, 320);
  // 建立淡藍色水面材質
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x7ec8e3, // 淡藍色
    roughness: 0.2,  // 表面光澤度
    metalness: 0.1   // 輕微金屬感
  });
  // 建立水面網格
  const water = new THREE.Mesh(waterGeo, waterMat);
  // 標記為水面，讓滑鼠點擊射線判斷時知道不可行走
  water.userData.isWater = true;
  // 將平面旋轉 -90 度使其水平躺平
  water.rotation.x = -Math.PI / 2;
  // 設定水面高度在 Y = 0
  water.position.y = 0;
  // 讓水面接收陰影
  water.receiveShadow = true;
  // 將水面加入場景
  scene.add(water);
}

// 建立一座小島，並將 101 大樓與島上造景蓋在島上
function createTaipei101() {
  // 建立島嶼與 101 大樓的整體群組
  const islandWith101 = new THREE.Group();

  // 島嶼尺寸與高度設定（島嶼頂部草地表面位於 Y = 1.6）
  const islandHeight = 1.4;
  const islandGroundY = 1.6;
  const islandCenterX = 28;
  const islandCenterZ = -42;

  // 建立島嶼下方岩層基座（圓柱體，底部沉入水面以下並向上延伸至 Y = 1.4）
  const islandBaseGeo = new THREE.CylinderGeometry(11.5, 13.5, islandHeight + 0.6, 20);
  const islandBaseMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8, // 島嶼岩土灰
    roughness: 0.85,
    flatShading: true
  });
  const islandBase = new THREE.Mesh(islandBaseGeo, islandBaseMat);
  islandBase.position.y = (islandHeight - 0.6) / 2;
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  islandWith101.add(islandBase);

  // 建立島嶼頂部草地（圓柱體，頂部在 Y = 1.6）
  const islandGrassGeo = new THREE.CylinderGeometry(11.6, 11.7, 0.2, 20);
  const islandGrassMat = new THREE.MeshStandardMaterial({
    color: 0x86efac, // 清新草綠
    roughness: 0.85
  });
  const islandGrass = new THREE.Mesh(islandGrassGeo, islandGrassMat);
  islandGrass.position.y = islandGroundY - 0.1;
  islandGrass.castShadow = true;
  islandGrass.receiveShadow = true;
  islandGrass.userData = { walkY: islandGroundY, isWalkable: true };
  islandWith101.add(islandGrass);
  walkableMeshes.push(islandGrass);

  // 建立 101 大樓群組並座落於島嶼草地表面（islandGroundY）
  const tower101 = new THREE.Group();
  tower101.position.y = islandGroundY;

  // 建立大樓玻璃帷幕材質（清透藍綠玻璃色）
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.2,
    metalness: 0.45
  });
  // 建立結構柱與外挑節材質（柔和金屬銀灰）
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.6
  });
  // 建立頂部圓柱塔尖材質
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.75
  });

  // 建立基座方塊（位於島嶼草地表面之上）
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.2, 8.2), frameMat);
  base.position.y = 1.1;
  base.castShadow = true;
  base.receiveShadow = true;
  tower101.add(base);

  // 建立 8 節層疊主體（每節包含主方塊與上方外挑節）
  const sectionCount = 8;
  const sectionHeight = 2.4;
  let currentY = 2.2;

  for (let i = 0; i < sectionCount; i++) {
    // 每節寬度略微遞減，呈現經典倒梯形／竹節比例
    const width = 6.2 - i * 0.18;
    const depth = 6.2 - i * 0.18;

    // 該節玻璃主體方塊
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width, sectionHeight, depth),
      glassMat
    );
    body.position.y = currentY + sectionHeight / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    tower101.add(body);

    // 該節頂端外挑節方塊（模擬 101 節與節之間的向外延伸結構）
    const flare = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.7, 0.35, depth + 0.7),
      frameMat
    );
    flare.position.y = currentY + sectionHeight;
    flare.castShadow = true;
    tower101.add(flare);

    // 累加下一節的起始高度
    currentY += sectionHeight;
  }

  // 建立頂部圓柱塔尖基座與主天線圓柱
  const spireBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.5, 1.4, 16),
    spireMat
  );
  spireBase.position.y = currentY + 0.7;
  spireBase.castShadow = true;
  tower101.add(spireBase);

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.28, 5.2, 12),
    spireMat
  );
  antenna.position.y = currentY + 1.4 + 2.6;
  antenna.castShadow = true;
  tower101.add(antenna);

  // 將 101 大樓加入島嶼群組
  islandWith101.add(tower101);

  // 將 101 大樓房屋建築加入靜態障礙清單，避免玩家穿過大樓
  staticObstacles.push({
    x: islandCenterX,
    z: islandCenterZ,
    radius: 5.2,
    label: '101大樓'
  });

  // 在 101 島嶼草地上加兩棵小櫻花樹豐富島上環境
  [-6.8, 6.8].forEach((offsetX, idx) => {
    const miniTree = new THREE.Group();
    miniTree.position.set(offsetX, islandGroundY, 2.5);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
    );
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    miniTree.add(trunk);

    const blossomMat = new THREE.MeshStandardMaterial({
      color: idx % 2 === 0 ? 0xf9a8d4 : 0xfbcfe8,
      roughness: 0.65,
      flatShading: true
    });
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), blossomMat);
    crown.position.y = 2.1;
    crown.castShadow = true;
    miniTree.add(crown);

    islandWith101.add(miniTree);

    // 記錄島上櫻花樹碰撞半徑
    staticObstacles.push({
      x: islandCenterX + offsetX,
      z: islandCenterZ + 2.5,
      radius: 1.1,
      label: '櫻花樹'
    });
  });

  // 將島嶼與 101 大樓擺放在右後方遠景水面處
  islandWith101.position.set(islandCenterX, 0, islandCenterZ);
  scene.add(islandWith101);
}

// 在淡藍色水面上建立會緩慢巡航與晃動的小船
function createBoats() {
  // 清空小船陣列
  boats = [];

  // 定義兩艘小船的航行中心、半徑、速度與船帆顏色
  const boatConfigs = [
    { centerX: -2, centerZ: -2, radiusX: 6, radiusZ: 4, speed: 0.22, sailColor: 0xffffff },
    { centerX: 8,  centerZ: 5,  radiusX: 5, radiusZ: 3.5, speed: -0.18, sailColor: 0xfef08a }
  ];

  boatConfigs.forEach((cfg, idx) => {
    // 建立小船群組
    const boat = new THREE.Group();

    // 船身方塊（稍微拉長並收窄底部的視覺比例）
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.45, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
    );
    hull.position.y = 0.18;
    hull.castShadow = true;
    boat.add(hull);

    // 桅杆圓柱
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
    );
    mast.position.set(0, 1.1, 0);
    mast.castShadow = true;
    boat.add(mast);

    // 船帆方塊
    const sail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.25, 1.1),
      new THREE.MeshStandardMaterial({ color: cfg.sailColor, roughness: 0.5 })
    );
    sail.position.set(0, 1.25, 0.15);
    sail.castShadow = true;
    boat.add(sail);

    // 加入場景
    scene.add(boat);

    // 儲存小船動畫參數
    boats.push({
      mesh: boat,
      centerX: cfg.centerX,
      centerZ: cfg.centerZ,
      radiusX: cfg.radiusX,
      radiusZ: cfg.radiusZ,
      speed: cfg.speed,
      phase: idx * 2.1
    });
  });
}

// 更新水面上小船的繞行軌跡與波浪起伏晃動
function updateBoats(timeSec) {
  boats.forEach(b => {
    const angle = timeSec * b.speed + b.phase;
    const nextX = b.centerX + Math.cos(angle) * b.radiusX;
    const nextZ = b.centerZ + Math.sin(angle) * b.radiusZ;

    // 計算切線方向讓船頭朝向前進方向
    const dx = -Math.sin(angle) * b.radiusX * b.speed;
    const dz = Math.cos(angle) * b.radiusZ * b.speed;

    b.mesh.position.x = nextX;
    b.mesh.position.z = nextZ;
    b.mesh.position.y = Math.sin(timeSec * 2.5 + b.phase) * 0.05;
    b.mesh.rotation.y = Math.atan2(dx, dz);
    b.mesh.rotation.z = Math.sin(timeSec * 3.0 + b.phase) * 0.06;
  });
}

// 使用 HTML5 Canvas 動態繪製黃黑斜條紋貼圖
function createHazardTexture() {
  // 建立 128x128 畫布元素
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  // 取得 2D 繪圖上下文
  const ctx = canvas.getContext('2d');

  // 填滿亮黃色底色
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);

  // 設定深色填色繪製 45 度斜條紋
  ctx.fillStyle = '#1e293b';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 112, 128);
    ctx.lineTo(i - 128, 128);
    ctx.closePath();
    ctx.fill();
  }

  // 轉換為 Three.js 貼圖物件
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平與垂直方向重複平鋪
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // 設定水平重複次數
  texture.repeat.set(8, 1);
  // 回傳貼圖
  return texture;
}

// 建立 3 塊方形平台
function createPlatforms() {
  // 取得黃黑斜條紋貼圖
  const stripeTex = createHazardTexture();
  // 平台頂部與底部淺灰材質
  const topMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  // 平台側面黃黑斜條紋材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 });

  // BoxGeometry 面的順序：[右, 左, 上, 下, 前, 後]
  const materials = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];

  // 定義 3 塊平台的位置與大小
  const platformConfigs = [
    { x: -16, z: -12, w: 18, d: 18 }, // 平台 1（左後方）
    { x: 16,  z: -12, w: 18, d: 18 }, // 平台 2（右後方）
    { x: 0,   z: 16,  w: 20, d: 18 }  // 平台 3（前方中央）
  ];

  // 逐一建立 3 塊平台
  platformConfigs.forEach(cfg => {
    // 建立高度 1.5 的方形平台幾何體
    const geo = new THREE.BoxGeometry(cfg.w, 1.5, cfg.d);
    // 建立平台網格並套用材質
    const platform = new THREE.Mesh(geo, materials);
    // 設定位置，Y = 0.75 使底部貼齊水面 Y = 0
    platform.position.set(cfg.x, 0.75, cfg.z);
    // 開啟陰影投射與接收
    platform.receiveShadow = true;
    platform.castShadow = true;
    // 加入場景
    scene.add(platform);
  });
}

// 在 3 塊方形平台上建立草地層
function createGrass() {
  // 建立柔和的草綠色材質
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x86efac, // 清新草綠
    roughness: 0.85  // 較高粗糙度呈現草地質感
  });

  // 對應 3 塊平台的草地尺寸（略小於平台邊緣，讓黃黑條紋側邊清晰可見）
  const grassConfigs = [
    { x: -16, z: -12, w: 17.2, d: 17.2 }, // 平台 1 草地
    { x: 16,  z: -12, w: 17.2, d: 17.2 }, // 平台 2 草地
    { x: 0,   z: 16,  w: 19.2, d: 17.2 }  // 平台 3 草地
  ];

  // 逐一建立草地方塊並鋪設於平台表面（平台頂部在 Y = 1.5）
  grassConfigs.forEach(cfg => {
    // 草地厚度 0.16，中心高度設為 1.5 + 0.08 = 1.58，草地頂面在 Y = 1.66
    const grassGeo = new THREE.BoxGeometry(cfg.w, 0.16, cfg.d);
    const grassMesh = new THREE.Mesh(grassGeo, grassMat);
    grassMesh.position.set(cfg.x, 1.58, cfg.z);
    // 草地可接收陰影
    grassMesh.receiveShadow = true;
    grassMesh.userData = { walkY: 1.66, isWalkable: true };
    // 加入場景
    scene.add(grassMesh);
    walkableMeshes.push(grassMesh);
  });
}

// 建立單座帶有黃色欄杆的橋樑輔助函式
function buildBridge(startVec, endVec, width) {
  // 建立橋樑群組
  const bridgeGroup = new THREE.Group();
  // 計算橋長與中心點
  const length = startVec.distanceTo(endVec);
  const midPoint = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);

  // 建立橋面方塊
  const deckGeo = new THREE.BoxGeometry(width, 0.4, length);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  // 設定橋面高度（頂面約在 Y = 1.7）
  deck.position.y = 1.5;
  deck.receiveShadow = true;
  deck.castShadow = true;
  deck.userData = { walkY: 1.7, isWalkable: true };
  bridgeGroup.add(deck);

  // 建立黃色欄杆材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const sideOffset = width / 2 - 0.15;

  // 在橋樑左右兩側建立橫向扶手與垂直立柱
  [-sideOffset, sideOffset].forEach(xPos => {
    // 上方橫向扶手
    const topRailGeo = new THREE.BoxGeometry(0.15, 0.15, length);
    const topRail = new THREE.Mesh(topRailGeo, railMat);
    topRail.position.set(xPos, 2.6, 0);
    topRail.castShadow = true;
    bridgeGroup.add(topRail);

    // 沿著橋長均勻排列圓柱立柱（長橋自動增加立柱數量）
    const postCount = Math.max(2, Math.floor(length / 2.2));
    for (let i = 0; i <= postCount; i++) {
      const zPos = -length / 2 + (i * (length / postCount));
      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8);
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set(xPos, 2.1, zPos);
      post.castShadow = true;
      bridgeGroup.add(post);
    }
  });

  // 設定橋樑中心位置並面向終點
  bridgeGroup.position.copy(midPoint);
  bridgeGroup.lookAt(endVec);
  // 確保世界座標矩陣更新，方便點擊橋面時取得正確高度
  bridgeGroup.updateMatrixWorld(true);
  walkableMeshes.push(deck);
  // 加入場景
  scene.add(bridgeGroup);
}

// 建立連接 3 塊平台與通往 101 大樓島嶼的所有橋樑
function createBridges() {
  // 橋樑 1：連接平台 1 與平台 2
  buildBridge(new THREE.Vector3(-7, 0, -12), new THREE.Vector3(7, 0, -12), 3.6);
  // 橋樑 2：連接平台 1 與平台 3
  buildBridge(new THREE.Vector3(-12, 0, -3), new THREE.Vector3(-5, 0, 7), 3.6);
  // 橋樑 3：連接平台 2 與平台 3
  buildBridge(new THREE.Vector3(12, 0, -3), new THREE.Vector3(5, 0, 7), 3.6);
  // 橋樑 4：從平台 2 北側延伸搭橋連接到 101 大樓島嶼邊緣（島中心 x=28, z=-42，半徑 11.5）
  buildBridge(new THREE.Vector3(18, 0, -20), new THREE.Vector3(24, 0, -32), 3.6);
}

// 在陸地草地上建立山壁與沿著山壁壁緣表面流下的瀑布、動態水滴與底部水花
function createWaterfall() {
  // 清空水滴陣列
  waterfallDrops = [];

  // 草地表面高度為 Y = 1.66，將山壁建在平台 2 陸地草地右側區塊（x=21.2, z=-12）
  const groundY = 1.66;
  const cliffGroup = new THREE.Group();
  cliffGroup.position.set(21.2, groundY, -12);

  // 建立岩壁材質（使用平面著色突顯山壁稜角）
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x64748b, // 岩石灰
    roughness: 0.9,
    flatShading: true
  });
  const darkRockMat = new THREE.MeshStandardMaterial({
    color: 0x475569, // 深岩灰
    roughness: 0.92,
    flatShading: true
  });

  // 山壁主體岩塊立於草地上（高點在右側 X=+1.4，斜坡朝左側陸地草地 X=-1.6 傾斜）
  const mainCliff = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.6, 6.8), rockMat);
  mainCliff.position.set(0.1, 2.3, 0);
  mainCliff.rotation.z = -0.35; // 傾斜形成山壁坡度，讓瀑布沿山壁往左側陸地流下
  mainCliff.castShadow = true;
  mainCliff.receiveShadow = true;
  cliffGroup.add(mainCliff);

  // 在山壁兩側與後方堆疊多面體岩石塊增加山體立體感
  const sideRock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), darkRockMat);
  sideRock1.position.set(0.4, 1.5, -2.8);
  sideRock1.castShadow = true;
  sideRock1.receiveShadow = true;
  cliffGroup.add(sideRock1);

  const sideRock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), darkRockMat);
  sideRock2.position.set(0.4, 1.4, 2.8);
  sideRock2.castShadow = true;
  sideRock2.receiveShadow = true;
  cliffGroup.add(sideRock2);

  const backRock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5, 0), rockMat);
  backRock.position.set(1.6, 2.6, 0);
  backRock.castShadow = true;
  backRock.receiveShadow = true;
  cliffGroup.add(backRock);

  // 記錄山壁與瀑布範圍為靜態障礙，防止玩家穿過山壁或走進瀑布
  staticObstacles.push({
    x: 21.0,
    z: -12.0,
    radius: 3.8,
    label: '山壁與瀑布'
  });

  // 定義瀑布沿山壁壁緣流下的起點（山壁高處壁緣）與終點（山腳壁緣交界處）
  const flowStart = new THREE.Vector3(1.15, 4.05, 0);
  const flowEnd = new THREE.Vector3(-2.35, -groundY + 0.05, 0);
  const flowVec = new THREE.Vector3().subVectors(flowEnd, flowStart);
  const flowLen = flowVec.length();
  const flowMid = new THREE.Vector3().addVectors(flowStart, flowEnd).multiplyScalar(0.5);

  // 計算山壁斜坡傾角並設定向外推出偏移，讓主水簾浮出於山壁壁緣表面
  const slopeAngle = Math.atan2(flowEnd.x - flowStart.x, flowStart.y - flowEnd.y);
  const edgeOutOffset = -0.36;

  // 建立沿著山壁壁緣流下的半透明主水簾方塊
  const streamGeo = new THREE.BoxGeometry(0.28, flowLen, 2.6);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    roughness: 0.15
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.position.set(flowMid.x + edgeOutOffset, flowMid.y + 0.06, flowMid.z);
  stream.rotation.z = -slopeAngle;
  cliffGroup.add(stream);

  // 建立沿著山壁壁緣流下的動態水流方塊
  const dropGeo = new THREE.BoxGeometry(0.2, 0.38, 0.2);
  const dropMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });

  for (let i = 0; i < 28; i++) {
    // 建立單一水流方塊
    const drop = new THREE.Mesh(dropGeo, dropMat);
    const zOffset = (Math.random() - 0.5) * 2.2;
    const progress = Math.random();
    // 沿著山壁壁緣斜坡線性插值計算初始位置
    drop.position.lerpVectors(flowStart, flowEnd, progress);
    drop.position.x += edgeOutOffset - 0.12;
    drop.position.y += 0.06;
    drop.position.z += zOffset;
    drop.rotation.z = -slopeAngle;
    cliffGroup.add(drop);

    // 記錄沿山壁壁緣流動的水滴參數
    waterfallDrops.push({
      mesh: drop,
      start: flowStart.clone(),
      end: flowEnd.clone(),
      edgeOutOffset: edgeOutOffset,
      zOffset: zOffset,
      progress: progress,
      speed: 0.008 + Math.random() * 0.007
    });
  }

  // 在山壁壁緣底部水花交界處建立一圈白色水花球體
  const splashMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.88,
    roughness: 0.2
  });
  for (let i = 0; i < 12; i++) {
    const splash = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), splashMat);
    const angle = (i / 12) * Math.PI * 2;
    splash.position.set(
      flowEnd.x + edgeOutOffset - 0.15 + Math.cos(angle) * 0.65,
      flowEnd.y + 0.08,
      flowEnd.z + Math.sin(angle) * 1.45
    );
    splash.scale.y = 0.55;
    cliffGroup.add(splash);
  }

  // 將整座山壁與壁緣瀑布加入場景
  scene.add(cliffGroup);
}

// 更新瀑布沿著山壁壁緣往下流下的動畫
function updateWaterfall() {
  waterfallDrops.forEach(d => {
    // 沿著山壁壁緣路徑推進進度
    d.progress += d.speed;
    // 流到山腳壁緣後回到山壁頂部壁緣重新往下流
    if (d.progress > 1) {
      d.progress = 0;
    }
    // 依進度計算目前沿山壁壁緣斜坡的座標
    d.mesh.position.lerpVectors(d.start, d.end, d.progress);
    d.mesh.position.x += d.edgeOutOffset - 0.12;
    d.mesh.position.y += 0.06;
    d.mesh.position.z += d.zOffset;
  });
}

// 使用圓柱樹幹 ＋ 三顆大小不同的櫻花粉色多面體球拼出櫻花樹
function createSakuraTree(x, z, variantIndex) {
  // 建立櫻花樹群組
  const tree = new THREE.Group();

  // 建立圓柱體樹幹
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 2.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  // 樹幹底部站在草地表面（Y = 1.66）
  trunk.position.y = 1.66 + 1.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 選用兩種柔和櫻花粉色調
  const sakuraColor = variantIndex % 2 === 0 ? 0xf9a8d4 : 0xfbcfe8;
  const blossomMat = new THREE.MeshStandardMaterial({
    color: sakuraColor,
    roughness: 0.65,
    flatShading: true // 突顯多面體幾何稜角
  });

  // 第一顆多面體球（最大，位於樹幹上方）
  const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 0), blossomMat);
  crown1.position.set(0, 4.35, 0);
  crown1.castShadow = true;
  tree.add(crown1);

  // 第二顆多面體球（中等大小）
  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), blossomMat);
  crown2.position.set(0.85, 3.8, 0.4);
  crown2.castShadow = true;
  tree.add(crown2);

  // 第三顆多面體球（較小）
  const crown3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), blossomMat);
  crown3.position.set(-0.8, 4.0, -0.35);
  crown3.castShadow = true;
  tree.add(crown3);

  // 設定櫻花樹座標並加入場景
  tree.position.set(x, 0, z);
  scene.add(tree);

  // 記錄櫻花樹障礙物，防止玩家穿過樹
  staticObstacles.push({ x, z, radius: 1.05, label: '櫻花樹' });
}

// 使用方塊與圓柱拼出長椅
function createBench(x, z, rotY) {
  // 建立長椅群組
  const bench = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  // 椅座方塊
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 0.8), woodMat);
  seat.position.y = 1.66 + 0.55;
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);

  // 椅背方塊
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.15), woodMat);
  back.position.set(0, 1.66 + 0.95, -0.35);
  back.rotation.x = -0.15;
  back.castShadow = true;
  bench.add(back);

  // 左右兩側圓柱椅腳
  [-0.9, 0.9].forEach(lx => {
    const legFront = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), legMat);
    legFront.position.set(lx, 1.66 + 0.275, 0.25);
    legFront.castShadow = true;
    bench.add(legFront);

    const legBack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), legMat);
    legBack.position.set(lx, 1.66 + 0.275, -0.25);
    legBack.castShadow = true;
    bench.add(legBack);
  });

  // 設定位置與旋轉角度並加入場景
  bench.position.set(x, 0, z);
  bench.rotation.y = rotY;
  scene.add(bench);

  // 記錄長椅物品障礙物，防止玩家穿過長椅
  staticObstacles.push({ x, z, radius: 1.15, label: '長椅' });
}

// 使用圓柱與球體拼出路燈
function createStreetLamp(x, z) {
  // 建立路燈群組
  const lamp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.8
  });

  // 圓柱底座
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.4, 12), poleMat);
  base.position.y = 1.66 + 0.2;
  base.castShadow = true;
  lamp.add(base);

  // 圓柱燈桿
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 12), poleMat);
  pole.position.y = 1.66 + 2.1;
  pole.castShadow = true;
  lamp.add(pole);

  // 頂部球體燈罩
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), bulbMat);
  bulb.position.y = 1.66 + 4.3;
  lamp.add(bulb);

  // 設定座標並加入場景
  lamp.position.set(x, 0, z);
  scene.add(lamp);

  // 記錄路燈物品障礙物，防止玩家穿過路燈
  staticObstacles.push({ x, z, radius: 0.65, label: '路燈' });
}

// 在 3 塊方形平台上佈置櫻花樹、長椅與路燈
function populateDecorations() {
  // 平台 1（左後方）
  createSakuraTree(-21, -17, 0);
  createSakuraTree(-19, -7, 1);
  createBench(-15, -18, 0);
  createStreetLamp(-10, -17);

  // 平台 2（右後方，避開右側山壁瀑布區域）
  createSakuraTree(15, -17, 1);
  createSakuraTree(15, -7, 0);
  createBench(12, -18, 0);
  createStreetLamp(10, -17);

  // 平台 3（前方中央）
  createSakuraTree(-6, 21, 0);
  createSakuraTree(6, 21, 1);
  createSakuraTree(0, 22, 0);
  createBench(0, 19, Math.PI);
  createStreetLamp(-7, 11);
  createStreetLamp(7, 11);
}

// 使用方塊、圓柱與球體拼出小狗模型
function createDogMesh(furColor) {
  // 建立小狗群組
  const dog = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // 身體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.65), furMat);
  body.position.y = 1.66 + 0.34;
  body.castShadow = true;
  dog.add(body);

  // 頭部方塊
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.34), furMat);
  head.position.set(0, 1.66 + 0.56, 0.34);
  head.castShadow = true;
  dog.add(head);

  // 吻部方塊與鼻頭球體
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), furMat);
  snout.position.set(0, 1.66 + 0.51, 0.55);
  dog.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkMat);
  nose.position.set(0, 1.66 + 0.55, 0.63);
  dog.add(nose);

  // 左右垂耳方塊
  [-0.2, 0.2].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), darkMat);
    ear.position.set(ex, 1.66 + 0.54, 0.34);
    ear.rotation.z = ex > 0 ? -0.2 : 0.2;
    dog.add(ear);
  });

  // 四隻圓柱小腿
  const legGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.22, 8);
  const legPositions = [
    [-0.13, 0.22],
    [0.13, 0.22],
    [-0.13, -0.22],
    [0.13, -0.22]
  ];
  const legs = [];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 1.66 + 0.11, lz);
    leg.castShadow = true;
    dog.add(leg);
    legs.push(leg);
  });

  // 尾巴圓柱
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.32, 8), furMat);
  tail.position.set(0, 1.66 + 0.48, -0.42);
  tail.rotation.x = -0.6;
  tail.castShadow = true;
  dog.add(tail);

  // 儲存四肢與尾巴參考
  dog.userData = { legs, tail };
  return dog;
}

// 使用方塊、圓柱與球體拼出小貓模型
function createCatMesh(furColor) {
  // 建立小貓群組
  const cat = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.7 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });

  // 身體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.56), furMat);
  body.position.y = 1.66 + 0.28;
  body.castShadow = true;
  cat.add(body);

  // 頭部球體
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), furMat);
  head.position.set(0, 1.66 + 0.48, 0.28);
  head.castShadow = true;
  cat.add(head);

  // 左右尖耳方塊
  [-0.12, 0.12].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), furMat);
    ear.position.set(ex, 1.66 + 0.68, 0.28);
    ear.rotation.z = ex > 0 ? -0.25 : 0.25;
    cat.add(ear);
  });

  // 粉紅鼻頭球體
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), pinkMat);
  nose.position.set(0, 1.66 + 0.46, 0.47);
  cat.add(nose);

  // 四隻圓柱小腿
  const legGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8);
  const legPositions = [
    [-0.1, 0.18],
    [0.1, 0.18],
    [-0.1, -0.18],
    [0.1, -0.18]
  ];
  const legs = [];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 1.66 + 0.09, lz);
    leg.castShadow = true;
    cat.add(leg);
    legs.push(leg);
  });

  // 尾巴圓柱
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 8), furMat);
  tail.position.set(0, 1.66 + 0.5, -0.35);
  tail.rotation.x = -0.35;
  tail.castShadow = true;
  cat.add(tail);

  // 儲存四肢與尾巴參考
  cat.userData = { legs, tail };
  return cat;
}

// 建立行走的路人網格模型
function createWalkerMesh(shirtColor) {
  // 建立人物群組
  const person = new THREE.Group();
  // 身體方塊
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.8, 0.3),
    new THREE.MeshStandardMaterial({ color: shirtColor })
  );
  body.position.y = 1.66 + 0.9;
  body.castShadow = true;
  person.add(body);

  // 頭部球體
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffedd5 })
  );
  head.position.y = 1.66 + 1.55;
  head.castShadow = true;
  person.add(head);

  // 左腳與右腳圓柱
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), legMat);
  leftLeg.position.set(-0.13, 1.66 + 0.25, 0);
  person.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), legMat);
  rightLeg.position.set(0.13, 1.66 + 0.25, 0);
  person.add(rightLeg);

  // 儲存左右腳參考供走路動畫使用
  person.userData = { leftLeg, rightLeg };
  return person;
}

// 建立騎腳踏車的路人網格模型
function createCyclistMesh(shirtColor) {
  // 建立騎士群組
  const cyclist = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });

  // 前輪與後輪圓柱
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0, 1.66 + 0.35, 0.65);
  frontWheel.castShadow = true;
  cyclist.add(frontWheel);

  const backWheel = new THREE.Mesh(wheelGeo, wheelMat);
  backWheel.position.set(0, 1.66 + 0.35, -0.65);
  backWheel.castShadow = true;
  cyclist.add(backWheel);

  // 車架方塊
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 1.3), frameMat);
  frame.position.set(0, 1.66 + 0.55, 0);
  frame.castShadow = true;
  cyclist.add(frame);

  // 把手圓柱
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), frameMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 1.66 + 0.95, 0.55);
  cyclist.add(handle);

  // 騎士身體方塊
  const riderBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.75, 0.3),
    new THREE.MeshStandardMaterial({ color: shirtColor })
  );
  riderBody.position.set(0, 1.66 + 1.05, -0.1);
  riderBody.rotation.x = 0.25;
  riderBody.castShadow = true;
  cyclist.add(riderBody);

  // 騎士頭部球體
  const riderHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffedd5 })
  );
  riderHead.position.set(0, 1.66 + 1.6, 0.05);
  riderHead.castShadow = true;
  cyclist.add(riderHead);

  return cyclist;
}

// 建立多個可從起點移動到終點的行人、腳踏車騎士、小狗與小貓
function createMovers() {
  // 清空陣列
  movers = [];

  // 定義移動路徑資料（起點、終點、速度、類型、顏色）
  const routes = [
    // 騎士 1：橫向橋樑往返平台 1 與平台 2
    {
      start: new THREE.Vector3(-15, 0, -12),
      end: new THREE.Vector3(15, 0, -12),
      speed: 0.08,
      type: 'cyclist',
      color: 0x3b82f6
    },
    // 騎士 2：從平台 3 騎過左斜橋到平台 1
    {
      start: new THREE.Vector3(-2, 0, 13),
      end: new THREE.Vector3(-15, 0, -8),
      speed: 0.07,
      type: 'cyclist',
      color: 0xf97316
    },
    // 行人 1：從平台 2 走過右斜橋到平台 3
    {
      start: new THREE.Vector3(15, 0, -8),
      end: new THREE.Vector3(2, 0, 13),
      speed: 0.035,
      type: 'walker',
      color: 0xec4899
    },
    // 行人 2：在平台 3 上散步往返
    {
      start: new THREE.Vector3(-7, 0, 15),
      end: new THREE.Vector3(7, 0, 15),
      speed: 0.025,
      type: 'walker',
      color: 0x14b8a6
    },
    // 行人 3：走過 101 島橋往返平台 2 與 101 大樓島嶼
    {
      start: new THREE.Vector3(18, 0, -20),
      end: new THREE.Vector3(25, 0, -34),
      speed: 0.03,
      type: 'walker',
      color: 0x8b5cf6
    },
    // 小狗：在平台 1 上走動折返
    {
      start: new THREE.Vector3(-21, 0, -13),
      end: new THREE.Vector3(-12, 0, -10),
      speed: 0.04,
      type: 'dog',
      color: 0xd97706
    },
    // 小貓：在平台 3 上走動折返
    {
      start: new THREE.Vector3(-4, 0, 13),
      end: new THREE.Vector3(5, 0, 17),
      speed: 0.03,
      type: 'cat',
      color: 0xf8fafc
    }
  ];

  // 依設定建立物件並加入移動清單
  routes.forEach((r, idx) => {
    let mesh;
    if (r.type === 'cyclist') {
      mesh = createCyclistMesh(r.color);
    } else if (r.type === 'walker') {
      mesh = createWalkerMesh(r.color);
    } else if (r.type === 'dog') {
      mesh = createDogMesh(r.color);
    } else {
      mesh = createCatMesh(r.color);
    }

    // 設定起點位置並面向終點
    mesh.position.copy(r.start);
    mesh.lookAt(r.end);
    // 加入場景
    scene.add(mesh);

    // 記錄移動狀態
    movers.push({
      mesh: mesh,
      start: r.start.clone(),
      end: r.end.clone(),
      progress: idx * 0.15,
      direction: 1,
      speed: r.speed,
      type: r.type
    });
  });
}

// 在每一幀更新瀑布、小船與所有移動物件的位置與動畫
function updateMovers(timeSec) {
  // 更新瀑布沿山壁壁緣下落水滴
  updateWaterfall();
  // 更新水面上小船繞行與晃動
  updateBoats(timeSec);

  movers.forEach(m => {
    // 計算起點到終點距離
    const dist = m.start.distanceTo(m.end);
    // 計算每幀進度變化
    const step = (m.speed / dist);
    m.progress += step * m.direction;

    // 到達終點或起點時折返
    if (m.progress >= 1) {
      m.progress = 1;
      m.direction = -1;
    } else if (m.progress <= 0) {
      m.progress = 0;
      m.direction = 1;
    }

    // 線性插值更新位置
    m.mesh.position.lerpVectors(m.start, m.end, m.progress);

    // 讓物件朝向前進方向
    const targetPoint = m.direction === 1 ? m.end : m.start;
    m.mesh.lookAt(targetPoint);

    // 行人走路擺腳與微幅起伏
    if (m.type === 'walker') {
      const swing = Math.sin(timeSec * 10) * 0.4;
      m.mesh.userData.leftLeg.rotation.x = swing;
      m.mesh.userData.rightLeg.rotation.x = -swing;
      m.mesh.position.y = Math.abs(Math.sin(timeSec * 10)) * 0.05;
    } else if (m.type === 'dog' || m.type === 'cat') {
      // 小狗與小貓四肢與尾巴動態
      const petSwing = Math.sin(timeSec * 12) * 0.35;
      const { legs, tail } = m.mesh.userData;
      legs[0].rotation.x = petSwing;
      legs[1].rotation.x = -petSwing;
      legs[2].rotation.x = -petSwing;
      legs[3].rotation.x = petSwing;
      tail.rotation.z = Math.sin(timeSec * 14) * 0.3;
      m.mesh.position.y = Math.abs(Math.sin(timeSec * 12)) * 0.03;
    }
  });
}