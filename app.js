// =====================================================
// 兩版課文比對器
// 流程：讀兩個版本 →（可選）去掉標點 → 逐字比對 → 左右兩邊各自上色
// =====================================================

// ----- 1. 範例 -----
// 下拉選單裡的範例。想加範例，就照格式在這裡加一組。
const EXAMPLES = [
  // 測試 1～3：從我的作文挑句子，每組只做一種改動
  {
    title: '測試 1：只改一個字',
    nameA: '原句', nameB: '改一個字',
    a: '畢業那天，我走向約好的地方，遠遠就看見了她的身影。',
    b: '畢業那天，我走向約好的地方，遠遠就望見了她的身影。',
  },
  {
    title: '測試 2：整句刪除',
    nameA: '原句', nameB: '刪掉一句',
    a: '我邀了中文老師。她有些歉然：每年邀她的學生太多，時間總撞在一起。我說我懂。',
    b: '我邀了中文老師。她有些歉然：每年邀她的學生太多，時間總撞在一起。',
  },
  {
    title: '測試 3：調換句子順序',
    nameA: '原句', nameB: '前後對調',
    a: '全體住校的四年裡，宿舍是屋簷，師長與同學是家人。',
    b: '全體住校的四年裡，師長與同學是家人，宿舍是屋簷。',
  },
  {
    title: '我的作文：修改前 vs 修改後',
    nameA: '修改前',
    nameB: '修改後',
    a: '我們學校流行一句話：「養育一個孩子需要一個村莊」，意思是讓大家學會感恩，看到身邊對自己有幫助的人，時常表達感謝，又不斷感念回報養育自己的村寨，也為了他們有不斷成長努力的動力。一路上幫助塑造自己的人就像家人一樣；因為我們學校又是全體住校式，宿舍和校園好像真的是我們的家。我們學校有一個傳統，全體畢業典禮結束後，每個人都會在學校的各個角落選一塊對自己大學四年最有意義的地方，與養育自己的村莊，即這些老師、家長、同學、朋友，舉行自己的小型村莊畢業典禮。大學和這位中文老師上了兩年一對二的課程，老師會在我看起來很睏時給我拿冰冰的甜橘子吃，也時常關心我學習之外的生活。我邀請老師來我的村莊典禮，她果然說每年很多人找她去村莊典禮，時間相撞，她最後總是只好一個都不去，以一碗水端平；我表示理解，卻在畢業當天走向我的村莊典禮地點時，遠遠的看見了她的身影。她送給我一本《臺灣漫遊錄》，寄語「祝鵬程萬里，海闊天空」，那天我才明白，家也可以是一群把你養大的人。即將來台灣開始兩年碩士生活的我，在暑假讀了這本書，生出了滿滿的期待。書中從日治時期的視角講台灣的飲食文化和歷史，以及殖民者與被殖民者之間微妙的關係，還有主角漫遊台灣時對美食的追尋與品鑑；其中令我印象最深的，是麻薏湯；於是我來到台灣後的第一次出行，便是南下台中找一碗湯。',
    b: '我的大學有一句話：養大一個孩子，需要一整個村莊。全體住校的四年裡，宿舍是屋簷，師長與同學是家人。畢業典禮後，每個人會在校園裡挑一個有意義的角落，和自己的「村莊」辦一場小小的典禮。我邀了中文老師。她有些歉然：每年邀她的學生太多，時間總撞在一起，為了一碗水端平，她向來一個都不去。我說我懂。畢業那天，我走向約好的地方，遠遠就看見了她的身影。她遞給我一本楊双子的《臺灣漫遊錄》，寄語是「祝鵬程萬里，海闊天空」。那個夏天，我在收拾行囊的間隙讀完了它：日治時期，一位日本女作家在台灣一路走、一路吃，在一道道菜裡，嚐出殖民者與被殖民者之間說不出口的距離。其中一碗麻薏湯，讓我記了很久。於是抵台後第一次出遠門，我便南下台中，去找一碗湯。',
  },
];

// ----- 2. 標點符號清單 -----
// 勾選「忽略標點符號」時，這些字元會先被拿掉再比對。
const PUNCTUATION = /[，。、；：？！「」『』（）《》〈〉…—,.;:?!()"'\s]/g;

// ----- 3. 逐字比對 -----
// diff-match-patch 會把兩段文字切成一連串片段，每段標記為：
//   0 = 兩邊相同、-1 = 只在 A（刪除）、1 = 只在 B（新增）
// 它本來就是一個字一個字比，所以中文沒有空格也沒問題。
function diffChars(a, b) {
  const dmp = new diff_match_patch();
  dmp.Diff_Timeout = 0;            // 不限時間，長文也比到完
  // 不做「整理」（cleanup）：整理會把零碎的相同字併進刪除段，
  // 例如把結尾「為齊→爲齊」誤併成一大段修改。保持最原始的逐字結果。
  return dmp.diff_main(a, b);
}

// ----- 4. 把比對結果變成兩邊的 HTML -----
// 規則：
//   相同 → 兩邊都照常顯示
//   刪除後面緊接著新增，而且兩段都很短 → 視為「修改」，兩邊都標黃
//   單純刪除 → 只出現在左邊，標紅
//   單純新增 → 只出現在右邊，標藍
// 「很短」的上限：超過這個字數就不算修改，而是分開算刪除和新增，
// 免得一大段刪除被說成「修改」。
const MOD_MAX_CHARS = 10;
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ----- 4-1. 移動偵測 -----
// 逐字比對只懂「刪除」和「新增」，不懂「搬位置」。
// 所以比完之後再檢查一次：如果左邊刪掉的一段，和右邊新增的某一段
// 文字相同（不管標點），就當作是「移動」，兩邊都標紫。
// 太短的不算，例如單一個「的」到處都有，很容易巧合相同。
const MOVE_MIN_CHARS = 4;

function findMoves(diffs) {
  const key = text => text.replace(PUNCTUATION, '');  // 比較時忽略標點
  const moved = new Set();                            // 被判定為移動的片段編號

  // 先把夠長的「新增」片段依內容記下來
  const inserts = {};
  diffs.forEach(([op, text], i) => {
    const k = key(text);
    if (op === 1 && [...k].length >= MOVE_MIN_CHARS) (inserts[k] = inserts[k] || []).push(i);
  });

  // 再看每個夠長的「刪除」片段，在新增裡找不找得到一樣的
  diffs.forEach(([op, text], i) => {
    const list = inserts[key(text)];
    if (op === -1 && list && list.length) {
      moved.add(i);
      moved.add(list.shift());   // 配對過的新增片段就不再重複使用
    }
  });
  return moved;
}

function buildSides(diffs) {
  let left = '', right = '';
  const stats = { del: 0, ins: 0, mod: 0, move: 0 };
  const moved = findMoves(diffs);

  for (let i = 0; i < diffs.length; i++) {
    const [op, text] = diffs[i];
    const t = escapeHtml(text);

    if (op === 0) {
      left += t;
      right += t;
    } else if (moved.has(i)) {
      // 移動：左邊是原來的位置，右邊是搬過去的位置
      if (op === -1) { left += `<span class="move">${t}</span>`; stats.move++; }
      else           { right += `<span class="move">${t}</span>`; }
    } else if (op === -1 && diffs[i + 1] && diffs[i + 1][0] === 1 && !moved.has(i + 1) &&
               [...text].length <= MOD_MAX_CHARS && [...diffs[i + 1][1]].length <= MOD_MAX_CHARS) {
      // 修改：A 的這段被換成 B 的下一段
      left  += `<span class="mod-a">${t}</span>`;
      right += `<span class="mod-b">${escapeHtml(diffs[i + 1][1])}</span>`;
      stats.mod++;
      i++;  // 下一段已經處理過了，跳過
    } else if (op === -1) {
      left += `<span class="del">${t}</span>`;
      stats.del += [...text].length;
    } else {
      right += `<span class="ins">${t}</span>`;
      stats.ins += [...text].length;
    }
  }
  return { left, right, stats };
}

// ----- 5. 按下「比對」 -----
function compare() {
  let a = document.getElementById('text-a').value;
  let b = document.getElementById('text-b').value;

  if (document.getElementById('ignore-punct').checked) {
    a = a.replace(PUNCTUATION, '');
    b = b.replace(PUNCTUATION, '');
  }

  const { left, right, stats } = buildSides(diffChars(a, b));

  document.getElementById('title-a').textContent = document.getElementById('name-a').value;
  document.getElementById('title-b').textContent = document.getElementById('name-b').value;
  document.getElementById('result-a').innerHTML = left;
  document.getElementById('result-b').innerHTML = right;
  document.getElementById('stats').textContent =
    `刪除 ${stats.del} 字，新增 ${stats.ins} 字，修改 ${stats.mod} 處，移動 ${stats.move} 處`;
}

// ----- 6. 範例選單 -----
function setupExamples() {
  const select = document.getElementById('example');
  EXAMPLES.forEach((ex, i) => select.add(new Option(ex.title, i)));

  select.addEventListener('change', () => {
    const ex = EXAMPLES[select.value];
    if (!ex) return;
    document.getElementById('name-a').value = ex.nameA;
    document.getElementById('name-b').value = ex.nameB;
    document.getElementById('text-a').value = ex.a;
    document.getElementById('text-b').value = ex.b;
    compare();
  });
}

// ----- 7. 開始 -----
setupExamples();
document.getElementById('compare').addEventListener('click', compare);
document.getElementById('ignore-punct').addEventListener('change', compare);
