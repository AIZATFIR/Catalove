(() => {
  const STORAGE_KEY = "catalove.launch-gate.v1";
  const SNAPSHOT_DATE = "2026-11-29";
  const migrations = [
    ["202610290001_catalove_core.sql", "Schema inti, RLS, dan order RPC"],
    ["202611250001_catalog_image_limits.sql", "Batas jumlah dan ukuran gambar"],
    ["202611260001_store_tenants.sql", "Tenant, membership, dan isolasi store"],
    ["202611260002_seed_catalove_demo_catalog.sql", "Seed katalog demo Catalove"],
    ["202611270001_unbranded_demo_fragrance.sql", "Copy showcase tanpa brand pihak lain"],
    ["202611280001_external_checkout_links.sql", "Link checkout eksternal HTTPS"],
  ];
  const statusLabels = {verified:"Terverifikasi", claimed:"Diklaim", blocked:"Blocker", unverified:"Belum dicek"};
  const statusTags = {verified:"tag-green", claimed:"tag-amber", blocked:"tag-red", unverified:"tag-grey"};
  const groups = [
    ["source", "PR dan source"],
    ["database", "Supabase dan data"],
    ["runtime", "Cloud Run dan health"],
    ["recovery", "Backup dan pemulihan"],
    ["delivery", "Vercel production"],
  ];
  const defaultChecks = [
    {id:"pr_snapshot",group:"source",title:"PR #1, base, dan head SHA cocok",status:"verified",priority:"normal",gate:"read",evidence:"GitHub fetch PR, 29 Nov 2026. Open, draft, mergeable; head c4e28b89e027095a13eceb1a1ec51a139b0b691c, base main.",verificationEvidence:"GitHub fetch PR, 29 Nov 2026. Open, draft, mergeable; head c4e28b89e027095a13eceb1a1ec51a139b0b691c, base main.",risk:"Status bisa berubah setelah snapshot.",blocker:false},
    {id:"pr_checks",group:"source",title:"CI pada head PR terbaru",status:"unverified",priority:"high",gate:"read",evidence:"Commit status API hanya menampilkan Vercel success; status GitHub Actions tidak tampak pada respons.",risk:"Tes yang disebut di deskripsi PR mungkin tidak lagi merepresentasikan head saat launch.",blocker:true},
    {id:"pr_reviews",group:"source",title:"Review manusia dan thread terselesaikan",status:"verified",priority:"normal",gate:"read",evidence:"GitHub review API: 0 review submission dan 0 inline thread pada snapshot 29 Nov 2026.",verificationEvidence:"GitHub review API: 0 review submission dan 0 inline thread pada snapshot 29 Nov 2026.",risk:"Review baru dapat masuk setelah snapshot ini.",blocker:false},
    {id:"supabase_connection",group:"database",title:"Project ref Supabase cocok dengan target Catalove",status:"unverified",priority:"critical",gate:"read",evidence:"PR menyebut ref vrugrxcajlkhsvmnayfc. Belum ada koneksi CLI/dashboard live dalam sesi ini.",risk:"Salah project ref berisiko menulis ke database bisnis lain.",blocker:true},
    ...migrations.map(([name,description],i)=>({id:`migration_${i+1}`,group:"database",title:`Migration ${i+1} · ${description}`,status:"claimed",priority:"critical",gate:"read",evidence:`README pada head PR mengklaim history remote cocok. Nama file: ${name}. Belum dibaca dari Supabase live.`,risk:"History yang berbeda dapat membuat deploy schema gagal atau tidak lengkap.",blocker:true,migration:name})),
    {id:"owner_membership",group:"database",title:"Owner Auth terverifikasi dan punya membership yang tepat",status:"claimed",priority:"critical",gate:"write",evidence:"README PR menyatakan belum ada store_memberships. Belum diverifikasi independen.",risk:"Tanpa owner, toko tidak dapat dikelola; membership ke store salah memberi akses lintas tenant.",blocker:true},
    {id:"cloud_run",group:"runtime",title:"Cloud Run melayani image dari commit yang ditinjau",status:"claimed",priority:"critical",gate:"deploy",evidence:"README PR menyatakan belum ada Cloud Run deployment. URL, revision, dan image digest belum dicatat.",risk:"Image atau environment produksi bisa berbeda dari branch yang direview.",blocker:true},
    {id:"health_api",group:"runtime",title:"Production health endpoint dan konfigurasi environment",status:"unverified",priority:"critical",gate:"read",evidence:"Belum ada log health check dari URL production Catalove.",risk:"Service dapat gagal start atau terhubung ke project/secret yang salah.",blocker:true},
    {id:"health_store",group:"runtime",title:"Store onboarding dan batas tenant terisolasi",status:"unverified",priority:"critical",gate:"write",evidence:"Belum ada smoke test owner login, dua store, dan penolakan akses silang pada deployment.",risk:"Data produk atau pesanan dapat terlihat oleh tenant lain.",blocker:true},
    {id:"health_upload",group:"runtime",title:"Upload, kuota, dan penghapusan foto",status:"unverified",priority:"high",gate:"write",evidence:"Belum diuji terhadap bucket production dengan akun seller.",risk:"Foto dapat hilang, over-quota, atau tertinggal setelah produk dihapus.",blocker:true},
    {id:"health_order",group:"runtime",title:"Order request tersimpan dan WhatsApp mengarah ke merchant",status:"unverified",priority:"high",gate:"write",evidence:"Belum ada round-trip test dan verifikasi data setelah refresh.",risk:"Order dapat hilang atau terkirim ke nomor yang salah.",blocker:true},
    {id:"backup_plan",group:"recovery",title:"Plan, backup policy, dan recovery point diketahui",status:"claimed",priority:"critical",gate:"read",evidence:"README menyebut project Supabase Free; backup otomatis tidak tersedia pada konfigurasi yang dideskripsikan. Cek plan live.",risk:"Perubahan atau kegagalan database dapat menghilangkan data katalog dan order.",blocker:true},
    {id:"restore_drill",group:"recovery",title:"Restore drill berhasil di lingkungan terisolasi",status:"unverified",priority:"critical",gate:"write",evidence:"Tidak ada bukti restore drill pada PR atau status checks.",risk:"Backup yang belum pernah dipulihkan belum terbukti dapat digunakan.",blocker:true},
    {id:"vercel_preview",group:"delivery",title:"Preview Vercel dibangun dari head PR",status:"verified",priority:"normal",gate:"read",evidence:"GitHub commit status context Vercel success; deployment preview Ready untuk SHA c4e28b89e027095a13eceb1a1ec51a139b0b691c.",verificationEvidence:"GitHub commit status context Vercel success; deployment preview Ready untuk SHA c4e28b89e027095a13eceb1a1ec51a139b0b691c.",risk:"Preview tidak membuktikan konfigurasi production.",blocker:false},
    {id:"vercel_production",group:"delivery",title:"Production URL melayani branch dan commit yang disetujui",status:"claimed",priority:"critical",gate:"read",evidence:"README PR menyatakan URL production belum melayani branch ini. URL default catalove.vercel.app; deployed SHA belum dibaca.",risk:"User dapat melihat versi lama atau source yang belum lolos gate.",blocker:true},
  ];
  const defaultState = () => ({
    version:1,
    snapshotDate:SNAPSHOT_DATE,
    settings:{repo:"AIZATFIR/Catalove",prNumber:"1",branch:"catalove/hosted-catalog",baseBranch:"main",headSha:"c4e28b89e027095a13eceb1a1ec51a139b0b691c",prUrl:"https://github.com/AIZATFIR/Catalove/pull/1",supabaseRef:"vrugrxcajlkhsvmnayfc",supabaseUrl:"https://vrugrxcajlkhsvmnayfc.supabase.co",cloudRunUrl:"",cloudRunRegion:"asia-southeast2",vercelProdUrl:"https://catalove.vercel.app/",vercelPreviewUrl:"https://catalove-git-catalove-hosted-ca-bd987b-zafirs-projects-5b3c6ef2.vercel.app",expectedProductionBranch:"main",paidPlan:"free",environmentName:"Production Catalove",ownerEmail:""},
    checks:defaultChecks,
    findings:[],
    approvals:[],
    updatedAt:new Date().toISOString(),
  });
  let state = loadState();
  let activeFilter = "all";
  let toastTimer;
  const $ = (sel,root=document)=>root.querySelector(sel);
  const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));
  const escapeHtml = (v="") => String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeHostname = (value) => { try { return new URL(value).hostname; } catch { return "URL tidak valid — periksa parameter"; } };
  const shortSha = (v="") => v.length>12 ? `${v.slice(0,7)}…${v.slice(-4)}` : (v || "—");
  const check = id => state.checks.find(c=>c.id===id);
  function loadState(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return defaultState();const parsed=JSON.parse(raw);if(parsed?.version!==1||!Array.isArray(parsed.checks)||!parsed.settings)return defaultState();const baseline=defaultState();const byId=new Map(parsed.checks.map(c=>[c.id,c]));baseline.checks=baseline.checks.map(c=>({...c,...byId.get(c.id)}));baseline.settings={...baseline.settings,...parsed.settings};baseline.findings=Array.isArray(parsed.findings)?parsed.findings:[];baseline.approvals=Array.isArray(parsed.approvals)?parsed.approvals:[];baseline.snapshotDate=parsed.snapshotDate||SNAPSHOT_DATE;baseline.updatedAt=parsed.updatedAt||baseline.updatedAt;return baseline}catch{return defaultState()}}
  function persist(){state.updatedAt=new Date().toISOString();try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));$("#save-indicator").textContent="Tersimpan otomatis";$("#save-indicator").parentElement.classList.remove("save-error")}catch{$("#save-indicator").textContent="Gagal simpan — ekspor JSON";$("#save-indicator").parentElement.classList.add("save-error")}}
  function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2400)}
  const badge=(status)=>`<span class="tag ${statusTags[status]||"tag-grey"}">${statusLabels[status]||status}</span>`;
  function getAggregate(ids){const rows=ids.map(check).filter(Boolean);if(rows.some(c=>c.status==="blocked"))return"blocked";if(rows.length&&rows.every(c=>c.status==="verified"))return"verified";if(rows.some(c=>c.status==="claimed"))return"claimed";return"unverified"}
  const matrixRows=[
    ["PR #1 · branch & SHA",["pr_snapshot"]],
    ["CI & review",["pr_checks","pr_reviews"]],
    ["Supabase project",["supabase_connection"]],
    ["6 migration",migrations.map((_,i)=>`migration_${i+1}`)],
    ["Owner membership",["owner_membership"]],
    ["Cloud Run & health",["cloud_run","health_api","health_store","health_upload","health_order"]],
    ["Backup & restore",["backup_plan","restore_drill"]],
    ["Vercel preview",["vercel_preview"]],
    ["Vercel production",["vercel_production"]],
  ];
  function matrixEvidence(ids){const rows=ids.map(check).filter(Boolean);return rows.find(c=>c.status!=="verified")?.evidence||rows[0]?.evidence||"—"}
  const steps=[
    {title:"Pastikan PR dan head terbaru",copy:"Baca branch, SHA, merge base, status checks, review, dan perubahan file pada PR yang benar.",type:"READ-ONLY",ids:["pr_snapshot","pr_checks","pr_reviews"],page:"pr"},
    {title:"Cocokkan Supabase project",copy:"Pastikan ref dan URL tepat untuk Catalove, lalu baca migration history serta tabel/RLS/bucket tanpa menulis.",type:"READ-ONLY",ids:["supabase_connection",...migrations.map((_,i)=>`migration_${i+1}`)],page:"infra"},
    {title:"Verifikasi owner dan backup",copy:"Konfirmasi akun Auth terverifikasi, membership dan store target; cek plan, retention, dan opsi pemulihan.",type:"READ-ONLY",ids:["owner_membership","backup_plan"],page:"infra"},
    {title:"Latih restore di project terisolasi",copy:"Pulihkan snapshot ke lingkungan non-production dan catat hasil, waktu, serta data yang berhasil dipulihkan.",type:"WRITE · APPROVAL",ids:["restore_drill"],page:"checks"},
    {title:"Deploy image dari SHA yang disetujui",copy:"Pastikan image digest dibangun dari head yang sama; deploy Cloud Run hanya setelah ada approval eksplisit.",type:"DEPLOY · APPROVAL",ids:["cloud_run"],page:"checks"},
    {title:"Jalankan production smoke test",copy:"Tes health, tenant isolation, upload dan order dengan data uji yang disepakati; bersihkan sesuai prosedur.",type:"MIXED · APPROVAL",ids:["health_api","health_store","health_upload","health_order"],page:"checks"},
    {title:"Bandingkan Vercel production URL",copy:"Baca URL production aktif, deployed commit, branch dan environment; preview Ready bukan bukti production.",type:"READ-ONLY",ids:["vercel_production"],page:"infra"},
    {title:"Tinjau keputusan launch",copy:"Pastikan blocker kritis tertutup, hasil dapat direproduksi, dan approval merge/deploy tercatat untuk scope yang tepat.",type:"APPROVAL",ids:["pr_checks","owner_membership","cloud_run","restore_drill","vercel_production"],page:"journal"},
  ];
  function stepComplete(s){return s.ids.every(id=>check(id)?.status==="verified")}
  function nextStep(){return steps.find(s=>!stepComplete(s))||null}
  function renderOverview(){
    const verified=state.checks.filter(c=>c.status==="verified").length;
    const critical=state.checks.filter(c=>c.blocker&&c.status!=="verified");
    const gates=state.checks.filter(c=>["write","deploy"].includes(c.gate)&&c.status!=="verified");
    $("#verified-count").textContent=verified;$("#check-count").textContent=state.checks.length;$("#overall-progress").style.width=`${Math.round(verified/state.checks.length*100)}%`;
    $("#blocker-count").textContent=critical.length;$("#blocker-caption").textContent=critical.length?`${critical.length} kontrol launch kritis belum terverifikasi.`:"Semua kontrol prioritas sudah diverifikasi.";$("#approval-count").textContent=gates.length;
    $("#head-short").textContent=shortSha(state.settings.headSha);$("#pr-branch-head").textContent=`${state.settings.branch} · ${shortSha(state.settings.headSha)}`;$("#snapshot-date").textContent=new Date(`${state.snapshotDate}T00:00:00`).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
    $("#pr-link").href=state.settings.prUrl;$("#pr-url-short").href=state.settings.prUrl;
    $("#matrix-body").innerHTML=matrixRows.map(([label,ids])=>{const status=getAggregate(ids);return `<tr><td>${escapeHtml(label)}</td><td>${badge(status)}</td><td>${escapeHtml(matrixEvidence(ids))}</td><td class="arrow-cell">›</td></tr>`}).join("");
    const next=nextStep();const title=$("#next-title"),copy=$("#next-copy"),type=$("#next-type"),area=$("#next-area"),action=$("#next-action");
    if(next){title.textContent=next.title;copy.textContent=next.copy;type.textContent=next.type;area.textContent=next.ids.map(id=>check(id)?.title.split(" ").slice(0,3).join(" ")).filter(Boolean).slice(0,2).join(" · ");action.textContent=next.type.includes("APPROVAL")?"Catat approval / bukti":"Buka pemeriksaan";action.onclick=()=>showPage(next.page)}else{title.textContent="Semua pemeriksaan terverifikasi";copy.textContent="Tinjau keputusan launch dan ulangi pemeriksaan jika branch, image, atau konfigurasi berubah.";type.textContent="REVIEW";area.textContent="Semua gate";action.textContent="Buka alur PR";action.onclick=()=>showPage("pr")}
    $("#sequence-list").innerHTML=steps.map((s,i)=>`<article class="sequence-card ${next===s?"current":""}"><div class="sequence-number"><span>0${i+1}</span>${stepComplete(s)?"✓":""}</div><h3>${escapeHtml(s.title)}</h3><p>${escapeHtml(s.copy)}</p><span class="tag ${s.type.includes("APPROVAL")?"tag-amber":"tag-grey"}">${escapeHtml(s.type)}</span></article>`).join("");
    $("#blocker-list").innerHTML=critical.length?critical.slice(0,5).map(c=>`<div class="blocker-row"><i class="severity"></i><div><strong>${escapeHtml(c.title)}</strong><small>${escapeHtml(c.evidence)}</small></div><button class="text-button" data-open-check="${c.id}">Periksa</button></div>`).join(""):"<div class=\"empty-state\">Tidak ada blocker aktif pada checklist.</div>";
    $$("[data-open-check]").forEach(btn=>btn.onclick=()=>{showPage("checks");document.querySelector(`[data-check-id=\"${CSS.escape(btn.dataset.openCheck)}\"]`)?.scrollIntoView({behavior:"smooth",block:"center"})});
  }
  function renderInfra(){
    const s=state.settings;$("#infra-project-ref").textContent=s.supabaseRef||"Belum dicatat";$("#infra-run-url").textContent=s.cloudRunUrl||"URL belum dicatat";$("#infra-vercel-url").textContent=s.vercelProdUrl?safeHostname(s.vercelProdUrl):"Belum dicatat";
    const supa=check("supabase_connection");$("#infra-supabase-status").className=`tag ${statusTags[supa.status]}`;$("#infra-supabase-status").textContent=statusLabels[supa.status];
    $("#migration-list").innerHTML=migrations.map(([file,desc],i)=>{const c=check(`migration_${i+1}`);return `<div class="migration-row"><span class="migration-index">${String(i+1).padStart(2,"0")}</span><code>${escapeHtml(file)}</code><small>${escapeHtml(desc)}</small><select aria-label="Status ${escapeHtml(file)}" data-status-id="${c.id}">${statusOptions(c.status)}</select></div>`}).join("");
    $("#backup-list").innerHTML=["backup_plan","restore_drill"].map(id=>miniCheck(check(id))).join("");
    $("#health-list").innerHTML=["health_api","health_store","health_upload","health_order"].map(id=>miniCheck(check(id))).join("");
    bindStatusSelects();
  }
  function miniCheck(c){return `<div class="mini-check"><div><strong>${escapeHtml(c.title)}</strong><small>${escapeHtml(c.evidence)}</small></div><select aria-label="Status ${escapeHtml(c.title)}" data-status-id="${c.id}">${statusOptions(c.status)}</select></div>`}
  function statusOptions(current){return Object.entries(statusLabels).map(([v,l])=>`<option value="${v}" ${v===current?"selected":""}>${l}</option>`).join("")}
  function bindStatusSelects(){ $$('[data-status-id]').forEach(sel=>sel.onchange=()=>setCheckStatus(sel.dataset.statusId,sel.value)); }
  function invalidateChecks(ids,reason){for(const id of ids){const c=check(id);if(!c)continue;const previous=c.evidence;c.status="unverified";c.verificationEvidence="";c.evidence=`Target berubah — perlu pemeriksaan ulang. Bukti sebelumnya: ${previous}`;c.invalidationReason=reason}}
  function invalidateForTargetChanges(previous,next){
    const changed=keys=>keys.some(k=>previous[k]!==next[k]);
    if(changed(["repo","prNumber","branch","baseBranch","headSha"])){
      invalidateChecks(state.checks.map(c=>c.id),"Identitas source/PR berubah");
      return "Source atau PR berubah; semua verifikasi perlu diulang.";
    }
    if(changed(["supabaseRef","supabaseUrl"])){
      invalidateChecks(["supabase_connection",...migrations.map((_,i)=>`migration_${i+1}`),"owner_membership","backup_plan","restore_drill","cloud_run","health_api","health_store","health_upload","health_order"],"Project Supabase berubah");
      return "Project Supabase berubah; status DB, runtime, dan recovery direset.";
    }
    if(changed(["cloudRunUrl","cloudRunRegion"])){
      invalidateChecks(["cloud_run","health_api","health_store","health_upload","health_order"],"Target Cloud Run berubah");
      return "Target Cloud Run berubah; deployment dan smoke test perlu diulang.";
    }
    if(changed(["vercelProdUrl","expectedProductionBranch"])){
      invalidateChecks(["vercel_production"],"Target Vercel production berubah");
      return "Target Vercel production berubah; verifikasi URL dan commit lagi.";
    }
    return "Parameter tersimpan.";
  }
  function renderChecklist(){
    const root=$("#checklist-groups");let html="",visible=0;
    groups.forEach(([groupId,label])=>{const rows=state.checks.filter(c=>c.group===groupId).filter(c=>activeFilter==="all"||(activeFilter==="blocker"&&c.blocker&&c.status!=="verified")||(activeFilter==="approval"&&["write","deploy"].includes(c.gate)&&c.status!=="verified")||(activeFilter==="unverified"&&c.status==="unverified"));if(!rows.length)return;visible+=rows.length;html+=`<section class="check-group"><div class="check-group-heading"><h2>${escapeHtml(label)}</h2><small>${rows.filter(c=>c.status==="verified").length}/${rows.length} verified di filter ini</small></div><div class="check-list">${rows.map(c=>`<div class="check-row" data-check-id="${c.id}"><div class="check-title"><strong>${escapeHtml(c.title)}</strong><small>${c.blocker?"P0 · launch blocker":"Kontrol standar"}${c.gate!=="read"?" · approval saat tindakan":" · read-only"}</small></div><select aria-label="Status ${escapeHtml(c.title)}" data-status-id="${c.id}">${statusOptions(c.status)}</select><div class="check-evidence">${escapeHtml(c.evidence)}</div><div class="check-priority ${c.blocker?"":"normal"}">${c.gate==="read"?"Read-only":c.gate==="deploy"?"Deploy gate":"Write gate"}</div><button class="row-edit" title="Catat hasil pemeriksaan" data-log-id="${c.id}">＋</button></div>`).join("")}</div></section>`});
    root.innerHTML=html||`<div class="panel empty-state">Tidak ada checklist pada filter ini.</div>`;$("#filter-count").textContent=`${visible} langkah`;
    bindStatusSelects();$$('[data-log-id]').forEach(btn=>btn.onclick=()=>{showPage("journal");$("#finding-check").value=btn.dataset.logId;$("#finding-branch").value=state.settings.branch;$("#finding-commit").value=state.settings.headSha;$("#finding-form [name=evidence]").focus()});
  }
  function setCheckStatus(id,status){const c=check(id);if(!c)return;if(status==="verified"&&!c.verificationEvidence){toast("Simpan hasil dan bukti terbaru di Catatan pemeriksaan sebelum verifikasi.");renderAll();showPage("journal");$("#finding-check").value=id;$("#finding-branch").value=state.settings.branch;$("#finding-commit").value=state.settings.headSha;return}c.status=status;if(status!=="verified")c.verificationEvidence="";persist();renderAll();toast(`${c.title}: ${statusLabels[status]}`)}
  function recommendation(){
    const priority=["pr_checks","supabase_connection",...migrations.map((_,i)=>`migration_${i+1}`),"owner_membership","backup_plan","restore_drill","cloud_run","health_api","health_store","health_upload","health_order","vercel_production"];
    const c=priority.map(check).find(item=>item&&item.status!=="verified");
    if(!c)return{title:"Tinjau ulang setiap gate sebelum launch",copy:"Semua kontrol wajib sudah ditandai verified. Pastikan commit, image digest, target, dan scope approval masih sama saat tindakan dilakukan.",type:"REVIEW + APPROVAL",area:"Launch gate"};
    const details={
      pr_checks:["Ambil status CI head PR terbaru","Status API hanya menunjukkan Vercel preview. Buka checks pada SHA head, pastikan lint, test, tenant DB, build, dan smoke lulus.","READ-ONLY"],
      supabase_connection:["Verifikasi identitas project Supabase","Gunakan project ref Catalove yang tercatat, pastikan URL/ref cocok dan jangan menjalankan migration selama tahap baca.","READ-ONLY"],
      owner_membership:["Pastikan Auth owner dan membership","Cek bahwa akun terverifikasi dan terhubung hanya ke store Catalove yang tepat. Jika membership perlu dibuat, minta approval terpisah.","READ-ONLY → WRITE PERLU APPROVAL"],
      backup_plan:["Pastikan backup dan retention tersedia","Periksa plan aktif, jadwal snapshot, retention, dan recovery point langsung pada project target.","READ-ONLY"],
      restore_drill:["Lakukan restore drill terisolasi","Setelah ada persetujuan atas sumber backup dan target non-production, pulihkan snapshot lalu catat hasil dan waktu.","WRITE PERLU APPROVAL"],
      cloud_run:["Siapkan deployment Cloud Run yang dapat ditelusuri","Pastikan region, service account, Secret Manager, image digest dan source SHA; deploy hanya setelah approval.","DEPLOY PERLU APPROVAL"],
      health_api:["Catat health check production","Baca health endpoint dan cocokkan konfigurasi runtime dengan project ref, revision, serta image yang disetujui.","READ-ONLY"],
      health_store:["Uji batas tenant dengan persetujuan","Pakai akun/store uji dan buktikan akses silang ditolak. Buat data uji hanya setelah scope ditinjau.","WRITE PERLU APPROVAL"],
      health_upload:["Verifikasi alur upload dan kuota","Tes file valid, batas quota, dan penghapusan di store uji; pastikan bucket bukan tempat menyimpan data privat.","WRITE PERLU APPROVAL"],
      health_order:["Verifikasi round-trip order","Submit order uji yang disetujui, pastikan masuk untuk merchant tepat, lalu ikuti prosedur cleanup.","WRITE PERLU APPROVAL"],
      vercel_production:["Bandingkan Vercel production dengan head PR","Buka deployment production, catat domain, branch, commit SHA, dan environment; jangan deploy dari pemeriksaan ini.","READ-ONLY"],
    };
    for(let i=1;i<=6;i++)details[`migration_${i}`]=[`Verifikasi migration ${i} di Supabase`,`Cocokkan file lokal ${migrations[i-1][0]} dengan history project ref yang benar. Jangan apply migration pada pemeriksaan read-only.`,"READ-ONLY"];
    const [title,copy,type]=details[c.id]||[c.title,c.evidence,"READ-ONLY"];
    return{title,copy,type,area:c.title,checkId:c.id};
  }
  function renderRecommendation(){const r=recommendation();$("#journal-next-title").textContent=r.title;$("#journal-next-copy").textContent=r.copy;$("#journal-next-type").textContent=r.type;$("#journal-next-area").textContent=r.area;}
  function renderJournal(){
    const opts=state.checks.map(c=>`<option value="${c.id}">${escapeHtml(c.title)}</option>`).join("");$("#finding-check").innerHTML=opts;
    const recent=state.findings.slice(0,3);$("#recent-activity").innerHTML=recent.length?recent.map(f=>`<div class="activity-item"><strong>${escapeHtml(f.title)}</strong><small>${formatDate(f.createdAt)} · ${statusLabels[f.status]}</small></div>`).join(""):"<div class=\"empty-state\">Belum ada hasil pemeriksaan tersimpan.</div>";
    $("#journal-list").innerHTML=state.findings.length?state.findings.map(f=>`<article class="journal-entry"><div class="journal-entry-head"><div><h3>${escapeHtml(f.title)}</h3><span class="stamp">${formatDate(f.createdAt)} · ${escapeHtml(f.checkTitle)}</span></div>${badge(f.status)}</div>${f.evidence?`<p>${escapeHtml(f.evidence)}</p>`:""}${f.risk?`<p class="risk"><strong>Risiko:</strong> ${escapeHtml(f.risk)}</p>`:""}${f.decision?`<p class="decision"><strong>Keputusan:</strong> ${escapeHtml(f.decision)}</p>`:""}<div class="meta">${f.branch?`<span>${escapeHtml(f.branch)}</span>`:""}${f.commit?`<span>${escapeHtml(shortSha(f.commit))}</span>`:""}${f.approvalScope?`<span>Approval dicatat · ${escapeHtml(f.approver||"pemberi tidak dicatat")} · ${escapeHtml(f.approvalScope)}</span>`:""}</div><div class="entry-actions"><button data-delete-finding="${f.id}">Hapus catatan ini</button></div></article>`).join(""):"<div class=\"panel empty-state\">Belum ada catatan. Hasil baru akan tersimpan di browser ini.</div>";
    $$('[data-delete-finding]').forEach(btn=>btn.onclick=()=>{state.findings=state.findings.filter(f=>f.id!==btn.dataset.deleteFinding);persist();renderAll();toast("Catatan dihapus")});renderRecommendation();
  }
  function formatDate(date){try{return new Date(date).toLocaleString("id-ID",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}catch{return date||""}}
  const pageNames={overview:"Ringkasan",pr:"PR & review",infra:"Infrastruktur",checks:"Checklist launch",journal:"Catatan pemeriksaan",settings:"Parameter"};
  function showPage(page){if(!pageNames[page])return;$$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#page-crumb").textContent=pageNames[page];history.replaceState(null,"",`#${page}`);window.scrollTo({top:0,behavior:"smooth"});if(page==="infra")renderInfra();if(page==="checks")renderChecklist();if(page==="journal")renderJournal();}
  function renderSettings(){const form=$("#settings-form");Object.entries(state.settings).forEach(([k,v])=>{const input=form.elements.namedItem(k);if(input)input.value=v??""})}
  function renderAll(){renderOverview();renderInfra();renderChecklist();renderJournal();renderSettings()}
  function exportState(){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`catalove-launch-gate-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);toast("File progres diunduh")}
  function importState(file){const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(String(reader.result));if(parsed.version!==1||!parsed.settings||!Array.isArray(parsed.checks)||!Array.isArray(parsed.findings))throw new Error("format");const fresh=defaultState(),map=new Map(parsed.checks.map(c=>[c.id,c]));fresh.checks=fresh.checks.map(c=>({...c,...map.get(c.id)}));fresh.settings={...fresh.settings,...parsed.settings};fresh.findings=parsed.findings;fresh.approvals=Array.isArray(parsed.approvals)?parsed.approvals:[];fresh.snapshotDate=parsed.snapshotDate||SNAPSHOT_DATE;state=fresh;persist();renderAll();toast("Progres berhasil dipulihkan") }catch{toast("File JSON tidak cocok dengan format Launch Gate")}};reader.readAsText(file)}
  function bind(){
    $$(".nav-item").forEach(b=>b.onclick=()=>showPage(b.dataset.page));$$('[data-nav]').forEach(b=>b.onclick=()=>showPage(b.dataset.nav));
    $("#next-action").onclick=()=>{const r=recommendation();if(r.checkId){showPage("journal");$("#finding-check").value=r.checkId;$("#finding-branch").value=state.settings.branch;$("#finding-commit").value=state.settings.headSha}else showPage("checks")};
    $$(".filter").forEach(b=>b.onclick=()=>{$$(".filter").forEach(x=>x.classList.toggle("active",x===b));activeFilter=b.dataset.filter;renderChecklist()});
    $("#copy-head").onclick=async()=>{try{await navigator.clipboard.writeText(state.settings.headSha);toast("SHA disalin")}catch{toast("Clipboard tidak tersedia di browser ini")}};
    $("#finding-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),id=String(fd.get("checkId")),c=check(id),status=String(fd.get("status")),evidence=String(fd.get("evidence")||"").trim();if(status==="verified"&&!evidence){toast("Bukti wajib untuk status terverifikasi");return}const approved=fd.get("approved")==="on",scope=String(fd.get("approvalScope")||"").trim();if(approved&&(!scope||!String(fd.get("approver")||"").trim())){toast("Isi scope dan pemberi approval yang tercatat");return}const entry={id:crypto.randomUUID(),checkId:id,checkTitle:c.title,title:statusLabels[status]+" · "+c.title,status,evidence,risk:String(fd.get("risk")||"").trim(),decision:String(fd.get("decision")||"").trim(),branch:String(fd.get("branch")||"").trim(),commit:String(fd.get("commit")||"").trim(),createdAt:new Date().toISOString(),approvalScope:approved?scope:"",approver:approved?String(fd.get("approver")||"").trim():""};const old={...state.settings};if(entry.branch)state.settings.branch=entry.branch;if(entry.commit&&entry.commit.length>=7)state.settings.headSha=entry.commit;const changed=state.settings.branch!==old.branch||state.settings.headSha!==old.headSha;if(changed)invalidateForTargetChanges(old,state.settings);c.status=status;c.evidence=evidence;c.verificationEvidence=status==="verified"?evidence:"";c.risk=entry.risk||c.risk;if(approved)state.approvals.push({id:entry.id,checkId:id,scope,approver:entry.approver,createdAt:entry.createdAt,commit:entry.commit,branch:entry.branch});state.findings.unshift(entry);if(id==="pr_snapshot"&&status==="verified")state.snapshotDate=new Date().toISOString().slice(0,10);persist();e.currentTarget.reset();$("#finding-branch").value=state.settings.branch;$("#finding-commit").value=state.settings.headSha;renderAll();toast(changed?"Target source berubah; hasil lama direset":"Hasil pemeriksaan tersimpan di browser ini")};
    $("#settings-form").onsubmit=e=>{e.preventDefault();const old={...state.settings};for(const k of Object.keys(state.settings)){const input=e.currentTarget.elements.namedItem(k);if(input)state.settings[k]=String(input.value||"").trim()}const message=invalidateForTargetChanges(old,state.settings);persist();renderAll();toast(message)};
    $("#export-btn").onclick=exportState;$("#export-btn-2").onclick=exportState;$("#import-btn").onclick=()=>$("#import-file").click();$("#import-btn-2").onclick=()=>$("#import-file").click();$("#import-file").onchange=e=>{if(e.target.files?.[0])importState(e.target.files[0]);e.target.value=""};
    $("#restore-defaults").onclick=()=>{if(!confirm("Pulihkan parameter ke snapshot awal PR? Temuan dan checklist tersimpan tetap dipertahankan."))return;const fresh=defaultState();state.settings=fresh.settings;state.snapshotDate=fresh.snapshotDate;persist();renderAll();toast("Parameter awal dipulihkan")};
    $("#clear-log").onclick=()=>{if(!confirm("Hapus seluruh catatan pemeriksaan? Status checklist akan tetap ada."))return;state.findings=[];persist();renderJournal();toast("Riwayat log dihapus")};
    const hash=location.hash.slice(1);if(pageNames[hash])showPage(hash);
  }
  bind();renderAll();
})();
