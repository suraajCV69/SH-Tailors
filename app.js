const $ = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:0}).format(Number(value)||0);
const escapeHTML = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
let activeFilter = "all", currentFabric = null, selections = [];
let catalogue = [...FABRICS];
const cfg = window.SH_CONFIG || {};
const hasSupabase = () => window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey && !cfg.supabaseUrl.includes("YOUR_") && !cfg.supabaseAnonKey.includes("YOUR_");
const db = hasSupabase() ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
function fromRemote(row) { return { id:row.id, name:row.name, category:row.category, pricePerMeter:Number(row.price_per_meter), stitching:Number(row.stitching), image:row.fabric_image_url, garmentImage:row.garment_image_url, description:row.description||"", styles:row.styles||[] }; }
async function loadCatalogue() {
  if (db) {
    const {data,error}=await db.from("fabrics").select("*").eq("active",true).order("created_at",{ascending:false});
    if (!error && data) catalogue=data.map(fromRemote);
    else console.warn("Could not load online catalogue; showing demo items.",error);
  }
  renderFabrics();
}
function renderFabrics() {
  const term = $("searchInput").value.trim().toLowerCase();
  const visible = catalogue.filter(f => (activeFilter === "all" || f.category === activeFilter) && (f.name.toLowerCase().includes(term) || f.id.toLowerCase().includes(term)));
  $("fabricGrid").innerHTML = visible.length ? visible.map(f => `
    <article class="fabric-card">
      <div class="fabric-photo fabric-photo-pair">
        <div><img src="${escapeHTML(f.image)}" alt="${escapeHTML(f.name)} fabric sample" loading="lazy"><small>FABRIC</small></div>
        <div><img src="${escapeHTML(f.garmentImage || f.image)}" alt="${escapeHTML(f.name)} finished garment example" loading="lazy"><small>FINISHED LOOK</small></div>
        <span class="fabric-tag">${escapeHTML(f.category)}</span>
      </div>
      <div class="fabric-info"><div><h3>${escapeHTML(f.name)}</h3><p>Fabric code · ${escapeHTML(f.id)}</p></div><div class="fabric-price">${money(f.pricePerMeter)}<small>per metre</small></div></div>
      <div class="fabric-actions"><span>${f.category === "suiting" ? "SUITING COLLECTION" : "SHIRTING COLLECTION"}</span><button data-open="${escapeHTML(f.id)}">View details ↗</button></div>
    </article>`).join("") : `<p class="empty-selection">No fabrics match your search. Try another name or code.</p>`;
}
function openProduct(id) {
  currentFabric = catalogue.find(f => f.id === id); if (!currentFabric) return;
  $("modalImage").src=currentFabric.image; $("modalImage").alt=currentFabric.name+" fabric";
  $("modalGarmentImage").src=currentFabric.garmentImage||currentFabric.image; $("modalGarmentImage").alt=currentFabric.name+" finished garment";
  $("modalCategory").textContent=currentFabric.category.toUpperCase()+" · FABRIC DETAILS";
  $("modalTitle").textContent=currentFabric.name; $("modalCode").textContent="FABRIC CODE "+currentFabric.id;
  $("modalDescription").textContent=currentFabric.description; $("fabricPrice").textContent=money(currentFabric.pricePerMeter)+" / metre";
  $("styleSelect").innerHTML=(currentFabric.styles||[]).map(s=>`<option>${escapeHTML(s)}</option>`).join(""); updatePrice();
  $("productModal").classList.add("open"); $("productModal").setAttribute("aria-hidden","false"); document.body.style.overflow="hidden";
}
function closeProduct(){ $("productModal").classList.remove("open"); $("productModal").setAttribute("aria-hidden","true"); document.body.style.overflow=""; }
function getEstimate(){ if(!currentFabric)return null; const metres=currentFabric.category==="suiting"?3:1.6; const fabricCost=Math.round(currentFabric.pricePerMeter*metres); const stitching=currentFabric.stitching; return {fabricCost,stitching,total:fabricCost+stitching,metres}; }
function updatePrice(){const e=getEstimate();if(!e)return;$("fabricCost").textContent=money(e.fabricCost);$("stitchCost").textContent=money(e.stitching);$("totalCost").textContent=money(e.total);$("priceDisclaimer").textContent=`Estimate uses approximately ${e.metres} metres. Final consumption and price will be confirmed at the shop.`;}
function showToast(message){$("toast").textContent=message;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600);}
function addSelection(){const e=getEstimate();const measurement=document.querySelector('input[name="measurement"]:checked').value;selections.push({fabric:currentFabric,style:$("styleSelect").value,size:$("sizeSelect").value,measurement,...e});renderSelections();closeProduct();showToast("Added to your selection.");}
function renderSelections(){$("selectionCount").textContent=selections.length;$("drawerTotal").textContent=money(selections.reduce((sum,s)=>sum+s.total,0));$("selectionItems").innerHTML=selections.length?selections.map((s,i)=>`<div class="selection-row"><img src="${escapeHTML(s.fabric.image)}" alt="${escapeHTML(s.fabric.name)}"><div><h4>${escapeHTML(s.fabric.name)}</h4><p>${escapeHTML(s.fabric.id)} · ${escapeHTML(s.style)}</p><p>${s.measurement==="shop"?"Shop measurements":"Size "+escapeHTML(s.size)}</p><b>${money(s.total)}</b></div><button class="remove-item" data-remove="${i}">Remove</button></div>`).join(""):`<p class="empty-selection">Your selected fabrics will appear here. Browse the collection and add a fabric to get started.</p>`;}
function openDrawer(){$("selectionDrawer").classList.add("open");$("selectionDrawer").setAttribute("aria-hidden","false");}
function closeDrawer(){$("selectionDrawer").classList.remove("open");$("selectionDrawer").setAttribute("aria-hidden","true");}
function sendWhatsApp(){if(!selections.length){showToast("Please add a fabric first.");return;}const lines=selections.map((s,i)=>`${i+1}. ${s.fabric.name} (${s.fabric.id})\n   Category: ${s.fabric.category}\n   Style: ${s.style}\n   Size: ${s.measurement==="shop"?"Measurements at shop":s.size}\n   Estimated: ${money(s.total)}`);const total=selections.reduce((sum,s)=>sum+s.total,0);const message=`Hello SH Tailors! I would like to enquire about my fabric selection:\n\n${lines.join("\n\n")}\n\nEstimated total: ${money(total)}\nPlease confirm availability and final pricing.`;const n=(cfg.whatsappNumber||"").replace(/\D/g,"");if(!n||n.includes("XXXXXXXXXX")){navigator.clipboard?.writeText(message);showToast("Set your WhatsApp number in site-config.js first.");return;}window.open(`https://wa.me/${n}?text=${encodeURIComponent(message)}`,"_blank","noopener");}
function setupSocialLinks(){const links=[["instagramLink",cfg.socialLinks?.instagram],["facebookLink",cfg.socialLinks?.facebook],["youtubeLink",cfg.socialLinks?.youtube],["mapsLink",cfg.socialLinks?.googleMaps]];for(const [id,url] of links){const a=$(id);if(url){a.href=url;a.hidden=false;}}const wa=(cfg.whatsappNumber||"").replace(/\D/g,"");if(wa&&!wa.includes("XXXXXXXXXX"))$("footerWhatsapp").href=`https://wa.me/${wa}`;else $("footerWhatsapp").hidden=true;}
document.addEventListener("click",e=>{const o=e.target.closest("[data-open]");if(o)openProduct(o.dataset.open);const r=e.target.closest("[data-remove]");if(r){selections.splice(Number(r.dataset.remove),1);renderSelections();}});
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{activeFilter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderFabrics();}));
$("searchInput").addEventListener("input",renderFabrics);$("modalClose").addEventListener("click",closeProduct);$("productModal").addEventListener("click",e=>{if(e.target===$("productModal"))closeProduct();});$("styleSelect").addEventListener("change",updatePrice);$("sizeSelect").addEventListener("change",updatePrice);$("addSelection").addEventListener("click",addSelection);$("openDrawer").addEventListener("click",openDrawer);$("drawerClose").addEventListener("click",closeDrawer);$("whatsappButton").addEventListener("click",sendWhatsApp);$("clearSelection").addEventListener("click",()=>{selections=[];renderSelections();showToast("Selection cleared.");});$("menuToggle").addEventListener("click",()=>$("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("mainNav").classList.remove("open")));$("year").textContent=new Date().getFullYear();setupSocialLinks();renderSelections();loadCatalogue();
