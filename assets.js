/* ============================================================
   ASSETS.JS
   Danh sách toàn bộ ảnh pixel art (PNG thật) + bộ tải trước
   (preloader) hiển thị % lên màn hình Loading trước khi vào game.
   ============================================================ */

const ASSET_MANIFEST = {
  // ---- Nhân vật Ponie (9 frame animation) ----
  ponieIdle: "assets/ponie_idle.png",
  ponieWalk0: "assets/ponie_walk0.png",
  ponieWalk1: "assets/ponie_walk1.png",
  ponieWalk2: "assets/ponie_walk2.png",
  ponieWalk3: "assets/ponie_walk3.png",
  ponieJump: "assets/ponie_jump.png",
  ponieFall: "assets/ponie_fall.png",
  ponieWave0: "assets/ponie_wave0.png",
  ponieWave1: "assets/ponie_wave1.png",

  // ---- 10 vật phẩm (đúng thứ tự ITEM_LIST trong inventory.js) ----
  itemCap: "assets/item_cap.png",
  itemDiploma: "assets/item_diploma.png",
  itemGlasses: "assets/item_glasses.png",
  itemPen: "assets/item_pen.png",
  itemLaptop: "assets/item_laptop.png",
  itemBook: "assets/item_book.png",
  itemFolder: "assets/item_folder.png",
  itemCamera: "assets/item_camera.png",
  itemCoffee: "assets/item_coffee.png",
  itemFlowers: "assets/item_flowers.png",

  // ---- Địa hình / chướng ngại vật ----
  tileGround: "assets/tile_ground.png",
  tilePlatform: "assets/tile_platform.png",
  rock: "assets/obstacle_rock.png",
  plantClosed: "assets/obstacle_plant_closed.png",
  plantOpen: "assets/obstacle_plant_open.png",
  chestClosed: "assets/chest_closed.png",
  chestOpen: "assets/chest_open.png",

  // ---- Cảnh vật trang trí theo chủ đề "hành trình đại học" ----
  scTree: "assets/scenery_tree.png",
  scBush: "assets/scenery_bush.png",
  scLamp: "assets/scenery_lamp.png",
  scBench: "assets/scenery_bench.png",
  scGate: "assets/scenery_gate.png",
  scLibrary: "assets/scenery_library.png",
  scClocktower: "assets/scenery_clocktower.png",
  scFountain: "assets/scenery_fountain.png",
  scFlag: "assets/scenery_flag.png",
  scCloud: "assets/scenery_cloud.png",

  // ---- Thiệp mời (2 trang, bạn có thể thay thế 2 file PNG này) ----
  cardPage1: "assets/card_page1.png",
  cardPage2: "assets/card_page2.png",
};

// Danh sách vật phẩm theo thứ tự id 0-9, dùng để tra cứu nhanh ảnh vật phẩm
const ITEM_IMAGE_KEYS = [
  "itemCap", "itemDiploma", "itemGlasses", "itemPen", "itemLaptop",
  "itemBook", "itemFolder", "itemCamera", "itemCoffee", "itemFlowers",
];

// Danh sách frame đi bộ / các pose của Ponie
const PONIE_FRAME_KEYS = {
  idle: "ponieIdle",
  walk: ["ponieWalk0", "ponieWalk1", "ponieWalk2", "ponieWalk3"],
  jump: "ponieJump",
  fall: "ponieFall",
  wave: ["ponieWave0", "ponieWave1"],
};

const IMAGES = {};

const AssetLoader = {
  /**
   * Tải trước toàn bộ ảnh trong ASSET_MANIFEST.
   * onProgress(loadedCount, totalCount) được gọi mỗi khi 1 ảnh tải xong.
   * Trả về Promise, resolve khi tải xong toàn bộ (kể cả khi có lỗi 1 vài ảnh).
   */
  loadAll(onProgress) {
    const keys = Object.keys(ASSET_MANIFEST);
    let loaded = 0;
    const bump = () => {
      loaded++;
      onProgress && onProgress(loaded, keys.length);
    };
    return Promise.all(
      keys.map(
        (key) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              bump();
              resolve();
            };
            img.onerror = () => {
              console.warn("[AssetLoader] Không tải được:", ASSET_MANIFEST[key]);
              bump();
              resolve();
            };
            img.src = ASSET_MANIFEST[key];
            IMAGES[key] = img;
          })
      )
    );
  },
};
