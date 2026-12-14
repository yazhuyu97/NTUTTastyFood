/* 店家照片設定
 *
 * 把照片放進 assets/images/ 的對應資料夾，檔名照下面的規則取，重新整理頁面就會自動顯示。
 * 沒有放照片的店家，會維持原本的色塊，不會出現破圖。
 *
 *   assets/images/food/R01.jpg          餐點照：美食滑卡、列表縮圖、推薦頁
 *   assets/images/store/R01.jpg         店面照：店家詳情頁頂端、總覽列表縮圖
 *   assets/images/menu/R01/1.jpg        菜單照：依序 1、2、3…（最多 12 張，要連號）
 *
 * 副檔名可用 jpg、jpeg、png、webp（請用小寫）。
 * 店家編號（R01、R02…）和店名的對照，請看 assets/照片對照表.txt。
 * 建議餐點照用橫式 4:3、寬度 800 px 以上；檔案太大會讓載入變慢，單張建議小於 500 KB。
 */
const PHOTO_DIR = 'assets/images';
const PHOTO_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const MENU_MAX = 12;
const menuCache = {};

/* 測試圖片檔存不存在（存在才會被使用） */
function probeImg(u) {
  return new Promise(r => {const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = u});
}

/* 同一個檔名依副檔名順序找，回傳第一個找到的網址，找不到回傳 null */
async function findPhoto(base) {
  const hits = await Promise.all(PHOTO_EXT.map(e => probeImg(`${base}.${e}`).then(ok => ok ? `${base}.${e}` : null)));
  return hits.find(Boolean) || null;
}

/* 菜單照：assets/images/menu/店家編號/1.jpg、2.jpg…，遇到缺號就停止 */
async function findMenu(id) {
  if (menuCache[id]) return menuCache[id];
  const out = [];
  if (!/^U/.test(id)) {
    for (let n = 1; n <= MENU_MAX; n++) {
      const u = await findPhoto(`${PHOTO_DIR}/menu/${id}/${n}`);
      if (!u) break;
      out.push(u);
    }
  }
  return menuCache[id] = out;
}

/* 載入內建店家的餐點照（fp）與店面照（bp）；使用者自己新增的店家不受影響。回傳有幾間店的照片有變動 */
async function loadStorePhotos() {
  let changed = 0;
  await Promise.all(S.filter(s => !s.user && /^R\d+$/.test(s.id)).map(async s => {
    const [food, biz] = await Promise.all([findPhoto(`${PHOTO_DIR}/food/${s.id}`), findPhoto(`${PHOTO_DIR}/store/${s.id}`)]);
    if (food !== (s.fp || null) || biz !== (s.bp || null)) changed++;
    s.fp = food;
    s.bp = biz;
  }));
  return changed;
}
