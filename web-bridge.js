/* 知隙 Web 桥：把 Android 原生桥在浏览器里实现一遍
 * 加载顺序必须在 index.html 的脚本之前
 */
(function(){
  var hasNativeTTS = !!(window.NativeTTS && window.NativeTTS.speak);

  // ── 朗读：Web Speech API ──
  if(!hasNativeTTS && "speechSynthesis" in window){
    var synth = window.speechSynthesis;
    var pending = null;
    function pickVoice(lang){
      var vs = synth.getVoices() || [];
      for(var i=0;i<vs.length;i++){
        if(vs[i].lang && vs[i].lang.replace("_","-").toLowerCase().indexOf(lang)===0) return vs[i];
      }
      return null;
    }
    function say(text, rate){
      text = String(text||"").trim();
      if(!text) return false;
      try{
        synth.cancel();
        var u = new SpeechSynthesisUtterance(text);
        var cn = /[\u4e00-\u9fa5]/.test(text);
        u.lang = cn ? "zh-CN" : "en-US";
        u.rate = rate || (cn ? 0.92 : 0.98);
        u.pitch = 1;
        var v = pickVoice(cn?"zh":"en");
        if(v) u.voice = v;
        synth.speak(u);
        pending = u;
        return true;
      }catch(e){ return false; }
    }
    window.NativeTTS = {
      speak: function(t){ return say(t, 0); },
      speakSlow: function(t){ return say(t, 0.62); },
      stop: function(){ try{ synth.cancel(); }catch(e){} },
      ready: function(){ return true; },
      langs: function(){
        var out = [];
        (synth.getVoices()||[]).forEach(function(v){
          if(v.lang && v.lang.indexOf("zh")===0) out.push("zh");
          if(v.lang && v.lang.indexOf("en")===0) out.push("en");
        });
        return out.join(",");
      }
    };
    // 语音列表异步加载，触发一次
    try{ synth.getVoices(); synth.onvoiceschanged = function(){}; }catch(e){}
  }

  // ── 录音：MediaRecorder ──
  if(!window.NativeRec || !window.NativeRec.start){
    var mr = null, chunks = [], stream = null, lastUrl = "";
    window.NativeRec = {
      hasPerm: function(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); },
      start: function(){
        if(!navigator.mediaDevices) return false;
        chunks = [];
        var started = false;
        navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
          stream = s;
          mr = new MediaRecorder(s);
          mr.ondataavailable = function(e){ if(e.data && e.data.size) chunks.push(e.data); };
          mr.onstop = function(){
            var blob = new Blob(chunks, {type:"audio/webm"});
            lastUrl = URL.createObjectURL(blob);
            if(stream){ stream.getTracks().forEach(function(t){ t.stop(); }); stream = null; }
          };
          mr.start();
          started = true;
        }).catch(function(){ started = false; });
        return true;   // 权限异步，先返回 true，stop 时再拿结果
      },
      stop: function(){
        try{ if(mr && mr.state!=="inactive") mr.stop(); }catch(e){}
        return lastUrl || "";
      }
    };
  }

  // ── 网络：fetch（DeepSeek / MiniMax 都支持 CORS）──
  if(!window.NativeHTTP || !window.NativeHTTP.post){
    window.NativeHTTP = {
      post: function(url, body, cb, token){
        fetch(url, {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body: body
        }).then(function(r){ return r.text(); })
          .then(function(t){
            try{ window[cb] && window[cb](t, token); }catch(e){}
          })
          .catch(function(e){
            try{ window[cb] && window[cb]('{"error":"'+String(e).slice(0,120)+'"}', token); }catch(_){}
          });
        return true;
      },
      post2: function(url, body, cb, token){ return window.NativeHTTP.post(url, body, cb, token); }
    };
  }

  // ── 文件：Blob 下载 ──
  if(!window.NativeFS || !window.NativeFS.writeText){
    window.NativeFS = {
      writeText: function(name, text){
        try{
          var blob = new Blob([text], {type:"application/json"});
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = name || "zhixi-backup.json";
          document.body.appendChild(a);
          a.click();
          setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
          return true;
        }catch(e){ return false; }
      }
    };
  }

  // ── 界面：深色直接改 body ──
  if(!window.NativeUI || !window.NativeUI.setDark){
    window.NativeUI = {
      setScreen: function(){},
      setDark: function(on){ document.body.classList.toggle("dark", !!on); },
      exit: function(){ toastWeb("网页版没有「退出」，直接关标签页就行"); }
    };
  }

  // ── 声音克隆：浏览器里走同一个 API ──
  if(!window.VoiceClone || !window.VoiceClone.say){
    window.VoiceClone = {
      say: function(provider, key, groupId, voiceId, text, speed, emotion){
        if(!key) return false;
        var url, body;
        if(provider==="minimax"){
          if(!groupId) return false;
          url = "https://api.minimax.chat/v1/t2a_v2?GroupId="+encodeURIComponent(groupId);
          body = JSON.stringify({
            model:"speech-01-turbo", text:text,
            voice_setting:{voice_id:voiceId, speed:Number(speed)||1, vol:1, emotion:emotion||"neutral"},
            audio_setting:{sample_rate:32000, format:"mp3"}
          });
        } else {
          url = "https://api.elevenlabs.io/v1/text-to-speech/"+encodeURIComponent(voiceId);
          body = JSON.stringify({text:text, model_id:"eleven_multilingual_v2",
            voice_settings:{stability:0.5, similarity_boost:0.75}});
        }
        fetch(url, {
          method:"POST",
          headers: provider==="minimax"
            ? {"Content-Type":"application/json","Authorization":"Bearer "+key}
            : {"Content-Type":"application/json","xi-api-key":key},
          body: body
        }).then(function(r){
          if(provider==="minimax") return r.json();
          return r.blob();
        }).then(function(d){
          var blob;
          if(provider==="minimax"){
            var hex = (d.data||{}).audio || "";
            if(!hex) return;
            var bytes = new Uint8Array(hex.length/2);
            for(var i=0;i<bytes.length;i++) bytes[i]=parseInt(hex.substr(i*2,2),16);
            blob = new Blob([bytes], {type:"audio/mpeg"});
          } else {
            blob = d;
          }
          var a = new Audio(URL.createObjectURL(blob));
          a.play().catch(function(){});
        }).catch(function(){});
        return true;
      }
    };
  }

  // ── 视频：网页版不支持本地文件 ──
  if(!window.NativeVideo){
    window.NativeVideo = {
      list: function(){ try{ window.NativeVideo._list && NativeVideo._list("[]"); }catch(e){} },
      dir: function(){ try{ window.NativeVideo._dir && NativeVideo._dir("网页版不支持本地视频"); }catch(e){} }
    };
  }

  // ── 插件：localStorage ──
  if(!window.NativePlugin){
    window.NativePlugin = {
      list: function(){
        var all = [];
        try{
          for(var i=0;i<localStorage.length;i++){
            var k = localStorage.key(i);
            if(k && k.indexOf("zx_plug_")===0){
              try{ all.push(JSON.parse(localStorage.getItem(k))); }catch(e){}
            }
          }
        }catch(e){}
        var s = JSON.stringify(all);
        try{ window.NativePlugin._list && NativePlugin._list(s); }catch(e){}
      },
      save: function(json){
        try{
          var o = JSON.parse(json);
          if(!o.name) return false;
          localStorage.setItem("zx_plug_"+o.name, json);
          window.NativePlugin._saved && NativePlugin._saved(true);
          return true;
        }catch(e){ return false; }
      },
      "delete": function(file){ localStorage.removeItem("zx_plug_"+file); }
    };
  }

  // ── 小工具 ──
  function toastWeb(msg){
    try{
      var t = document.createElement("div");
      t.textContent = msg;
      t.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);"+
        "background:#3D3A38;color:#fff;padding:10px 18px;border-radius:12px;font-size:14px;"+
        "z-index:9999;font-family:inherit";
      document.body.appendChild(t);
      setTimeout(function(){ t.remove(); }, 2200);
    }catch(e){}
  }
  window.__webToast = toastWeb;

  // ── 备份提醒（iOS 会清 localStorage）──
  setTimeout(function(){
    try{
      var last = +(localStorage.getItem("zx_last_backup")||0);
      var days = last ? Math.floor((Date.now()-last)/86400000) : 999;
      if(days>=5){
        toastWeb(last ? ("上次备份是 "+days+" 天前，建议导出一次") : "还没备份过，建议先导出一次");
      }
    }catch(e){}
  }, 6000);

  window.__IS_WEB = true;
})();
