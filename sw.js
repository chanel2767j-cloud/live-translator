/* 실시간 대화 통역 — 오프라인 셸 캐시 (앱 화면만 저장, 번역/음성은 항상 네트워크)
   v9 — 히브리어(עברית, he-IL) 추가 · 히브리어/아랍어 RTL(dir="rtl"·오른쪽 정렬) ·
        he/iw 호환 · 목소리 없는 기기는 안내만 하고 글자로 표시.
        v8 — 처음 열 때부터 🔁 번갈아 듣기 활성화 · 첫 차례는 🗣️ 상대방 말 듣기(other)부터
        자동 시작(브라우저가 막으면 한 번 탭 대기). v7 핑퐁 자동 교대 · v6의
        #colOther(왼쪽)·#colMe(오른쪽) 독립 2컬럼 스택 · v5 첫 화면 설명 제거 ·
        좌우 반반 헤더/세로선 · 번역 글자 30% 축소 · 작은 글씨/설정 모달 20% 확대 ·
        v3 AI 모델 캐시(약 76MB) 정리 로직 유지. */
var CACHE = 'live-translator-v9-20261230';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

function isAiModelCache(k){
  return /^transformers-cache/i.test(k) || /^ort-/i.test(k) || /whisper/i.test(k);
}

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(ASSETS.map(function(u){
        return c.add(new Request(u, {cache: 'reload'})).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        /* v5 — v3 자동 통역이 받아 둔 76MB AI 모델 캐시(transformers-cache · ort-* · whisper) 정리 */
        if(isAiModelCache(k)) return caches.delete(k);
        if(k !== CACHE && k.indexOf('live-translator') === 0) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;   // 번역 API 등 외부 요청은 그대로 통과

  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(function(hit){
      var net = fetch(req).then(function(res){
        if(res && res.status === 200 && res.type === 'basic'){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        return hit || caches.match('./index.html');
      });
      return hit || net;
    })
  );
});
