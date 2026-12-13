/* 교회이음 홈페이지 — 의견 보내기
   목양수첩(/app/)과 같은 로그인을 그대로 씁니다(같은 주소라 로그인 정보가 공유됨).
   누가 무엇을 볼 수 있는지는 화면이 아니라 서버 보호 규칙(feedback 표)이 지킵니다:
   쓴 사람은 자기 글만, 교회이음 운영자(is_app_owner)는 전체를 봅니다. */
(function(){
  "use strict";
  var URL_ = "https://phrouczwgefjshqtrzom.supabase.co";
  var KEY_ = "sb_publishable_j-H0uwFOIx7x8y8zapJfAQ_RK_llEpj";
  var CAT = {fix:"고쳐 주세요", feature:"이런 기능이 있으면", wish:"운영자에게 바라는 점"};
  var STATUS = {"new":"보냄", seen:"운영자가 읽음", done:"반영함"};
  var OWNER_STATUS = {"new":"새 의견", seen:"확인함", done:"반영함"};

  var $ = function(id){ return document.getElementById(id); };
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(text != null) e.textContent = text;   /* 글은 언제나 글자로만 넣습니다 */
    return e;
  }
  function when(s){
    try{ return new Date(s).toLocaleString("ko-KR", {year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit"}); }
    catch(e){ return ""; }
  }
  function show(id, on){ $(id).hidden = !on; }

  var sb, me = null, isOwner = false, allRows = [], filter = "all";

  function fail(where){
    show("fb-wait", true);
    $("fb-wait").textContent = "";
    $("fb-wait").appendChild(el("p", "fb-msg err", where + " 잠시 뒤 다시 열어 주세요. 계속 안 되면 romoo2@hanmail.net으로 알려 주세요."));
  }

  async function start(){
    if(!window.supabase){ fail("서버에 연결하지 못했습니다."); return; }
    sb = window.supabase.createClient(URL_, KEY_);
    var s;
    try{ s = await sb.auth.getSession(); }catch(e){ fail("로그인 상태를 확인하지 못했습니다."); return; }
    var user = s && s.data && s.data.session && s.data.session.user;
    show("fb-wait", false);
    if(!user){ show("fb-guest", true); return; }
    me = user;
    $("fb-who").textContent = (user.email || "") + " 계정으로 보냅니다.";
    show("fb-form", true);
    show("fb-mine-box", true);
    try{ var ow = await sb.rpc("is_app_owner"); isOwner = !ow.error && ow.data === true; }catch(e){ isOwner = false; }
    if(isOwner) show("fb-all-box", true);
    load();
  }

  async function load(){
    var q = sb.from("feedback").select("*").order("created_at", {ascending:false}).limit(500);
    var r = await q;
    if(r.error){ $("fb-mine").textContent = "의견을 불러오지 못했습니다."; return; }
    var rows = r.data || [];
    var mine = rows.filter(function(x){ return x.user_id === me.id; });
    drawMine(mine);
    if(isOwner){ allRows = rows; drawAll(); }
  }

  function card(x){
    var c = el("article", "fb-item");
    var top = el("div", "fb-top");
    top.appendChild(el("span", "fb-cat c-" + x.category, CAT[x.category] || x.category));
    top.appendChild(el("span", "fb-date", when(x.created_at)));
    c.appendChild(top);
    c.appendChild(el("p", "fb-text", x.body));
    return c;
  }

  function drawMine(list){
    var box = $("fb-mine"); box.textContent = "";
    if(!list.length){ box.appendChild(el("p", "fb-muted", "아직 보낸 의견이 없습니다.")); return; }
    list.forEach(function(x){
      var c = card(x);
      var st = el("span", "fb-st s-" + x.status, STATUS[x.status] || x.status);
      c.querySelector(".fb-top").appendChild(st);
      if(x.reply){
        var rp = el("div", "fb-reply");
        rp.appendChild(el("b", null, "교회이음 답변"));
        rp.appendChild(el("p", null, x.reply));
        if(x.replied_at) rp.appendChild(el("span", "fb-date", when(x.replied_at)));
        c.appendChild(rp);
      }
      var del = el("button", "fb-link", "지우기"); del.type = "button";
      del.onclick = function(){ remove(x, "이 의견을 지울까요?\n지우면 운영자도 더 이상 볼 수 없습니다."); };
      var bar = el("div", "fb-bar"); bar.appendChild(del); c.appendChild(bar);
      box.appendChild(c);
    });
  }

  function drawAll(){
    var box = $("fb-all"); box.textContent = "";
    var list = allRows.filter(function(x){ return filter === "all" || x.status === filter; });
    var counts = {all: allRows.length, "new":0, seen:0, done:0};
    allRows.forEach(function(x){ if(counts[x.status] != null) counts[x.status]++; });
    Array.prototype.forEach.call($("fb-filter").children, function(b){
      var f = b.getAttribute("data-f");
      b.textContent = (f === "all" ? "전체" : OWNER_STATUS[f]) + " " + counts[f];
      b.setAttribute("aria-pressed", String(f === filter));
    });
    if(!list.length){ box.appendChild(el("p", "fb-muted", "해당하는 의견이 없습니다.")); return; }
    list.forEach(function(x){
      var c = card(x);
      var who = [x.writer_name, x.church_names, x.email].filter(Boolean).join(" · ");
      c.insertBefore(el("p", "fb-from", who || "(이름 없음)"), c.querySelector(".fb-text"));
      var stRow = el("div", "fb-status");
      ["new","seen","done"].forEach(function(s){
        var b = el("button", null, OWNER_STATUS[s]); b.type = "button";
        b.setAttribute("aria-pressed", String(x.status === s));
        b.onclick = function(){ save(x, {status:s}); };
        stRow.appendChild(b);
      });
      c.appendChild(stRow);
      var ta = el("textarea", "fb-reply-in"); ta.maxLength = 2000; ta.rows = 3;
      ta.placeholder = "쓴 분에게 보일 답변 (쓰지 않아도 됩니다)"; ta.value = x.reply || "";
      ta.setAttribute("aria-label", "답변");
      c.appendChild(ta);
      var bar = el("div", "fb-bar");
      var sv = el("button", "btn btn-gold btn-sm", "답변 저장"); sv.type = "button";
      sv.onclick = function(){
        var patch = {reply: ta.value.trim() || null};
        if(patch.reply && x.status === "new") patch.status = "seen";
        save(x, patch);
      };
      var del = el("button", "fb-link", "지우기"); del.type = "button";
      del.onclick = function(){ remove(x, "이 의견을 지울까요? 쓴 분도 더 이상 볼 수 없습니다."); };
      bar.appendChild(sv); bar.appendChild(del);
      c.appendChild(bar);
      box.appendChild(c);
    });
  }

  async function save(x, patch){
    var r = await sb.from("feedback").update(patch).eq("id", x.id).select("id");
    if(r.error || !r.data || !r.data.length){ alert("저장하지 못했습니다. 잠시 뒤 다시 해 주세요."); return; }
    load();
  }

  async function remove(x, msg){
    if(!confirm(msg)) return;
    var r = await sb.from("feedback").delete().eq("id", x.id).select("id");
    if(r.error || !r.data || !r.data.length){ alert("지우지 못했습니다."); return; }
    load();
  }

  $("fb-body").addEventListener("input", function(){
    $("fb-count").textContent = this.value.length + " / 4000";
  });
  $("fb-filter").addEventListener("click", function(e){
    var f = e.target && e.target.getAttribute && e.target.getAttribute("data-f");
    if(f){ filter = f; drawAll(); }
  });
  $("fb-form").addEventListener("submit", async function(e){
    e.preventDefault();
    var body = $("fb-body").value.trim();
    var msg = $("fb-msg");
    msg.className = "fb-msg";
    if(!body){ msg.textContent = "내용을 적어 주세요."; msg.className = "fb-msg err"; return; }
    var cat = (document.querySelector('input[name="cat"]:checked') || {}).value || "fix";
    $("fb-send").disabled = true; msg.textContent = "보내는 중…";
    var r = await sb.from("feedback").insert({category:cat, body:body});
    $("fb-send").disabled = false;
    if(r.error){
      var limit = /하루에/.test(r.error.message || "");
      msg.textContent = limit ? "오늘은 더 보낼 수 없습니다. 내일 다시 보내 주세요." : "보내지 못했습니다. 잠시 뒤 다시 해 주세요.";
      msg.className = "fb-msg err"; return;
    }
    $("fb-body").value = ""; $("fb-count").textContent = "0 / 4000";
    msg.textContent = "보냈습니다. 소중한 의견 감사합니다.";
    load();
  });

  start();
})();
