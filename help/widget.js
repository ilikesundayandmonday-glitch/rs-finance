/* 홈페이지에 한 줄만 넣으면 오른쪽 아래에 고객센터 버튼이 생깁니다. */
(function(){
  if(window.__clHelp) return; window.__clHelp = 1;
  var base = document.currentScript.src.replace(/widget\.js.*$/, "");
  function init(){
    var b = document.createElement("button"), f = null;
    b.type = "button"; b.textContent = "고객센터"; b.setAttribute("aria-expanded","false");
    b.style.cssText = "position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:2147483001;border:0;border-radius:12px;padding:14px 20px;background:#dcbd72;color:#1a1608;font:700 16px/1.2 sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.35);cursor:pointer";
    b.onclick = function(){
      if(!f){ f = document.createElement("iframe"); f.src = base + "index.html"; f.title = "차트의 품격 고객센터";
        f.style.cssText = "position:fixed;right:18px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:2147483000;width:min(400px,calc(100vw - 36px));height:min(660px,calc(100dvh - 110px));border:1px solid #33415f;border-radius:16px;background:#0f172a;box-shadow:0 14px 44px rgba(0,0,0,.5);display:none";
        document.body.appendChild(f); }
      var open = f.style.display === "none"; f.style.display = open ? "block" : "none";
      b.textContent = open ? "닫기" : "고객센터"; b.setAttribute("aria-expanded", String(open));
    };
    document.body.appendChild(b);
  }
  document.body ? init() : document.addEventListener("DOMContentLoaded", init);
})();
