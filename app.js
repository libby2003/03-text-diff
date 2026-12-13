// =====================================================
// 兩版課文比對器
// 流程：讀兩個版本 →（可選）去掉標點 → 逐字比對 → 左右兩邊各自上色
// =====================================================

// ----- 1. 範例 -----
// 下拉選單裡的範例。想加範例，就照格式在這裡加一組。
const EXAMPLES = [
  // （之後放 Libby 自己編的測試例子）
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
//   單純新增 → 只出現在右邊，標綠
// 「很短」的上限：超過這個字數就不算修改，而是分開算刪除和新增，
// 免得一大段刪除被說成「修改」。
const MOD_MAX_CHARS = 10;
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildSides(diffs) {
  let left = '', right = '';
  const stats = { del: 0, ins: 0, mod: 0 };

  for (let i = 0; i < diffs.length; i++) {
    const [op, text] = diffs[i];
    const t = escapeHtml(text);

    if (op === 0) {
      left += t;
      right += t;
    } else if (op === -1 && diffs[i + 1] && diffs[i + 1][0] === 1 &&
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
    `刪除 ${stats.del} 字，新增 ${stats.ins} 字，修改 ${stats.mod} 處`;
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
