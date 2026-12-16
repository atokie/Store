/* DEMO ONLY: this password is visible in the site's source code. Use a real backend for production security. */
const ADMIN_PASSWORD = "CHANGE-ME-1234"; // Change this before publishing.
const PRODUCTS_KEY = "atokie_products_v3";
const ORDERS_KEY = "atokie_orders_v2";
const $ = id => document.getElementById(id);
let products = [];
let currentFilter = "all";
const money = n => `RM${Number(n).toFixed(2)}`;
const gameLabel = cat => (cat === "robux" ? "Roblox" : "MLBB");

function getOrders(){ try{return JSON.parse(localStorage.getItem(ORDERS_KEY)||"[]")}catch{return []} }
function saveOrders(orders){localStorage.setItem(ORDERS_KEY,JSON.stringify(orders));}
async function loadProducts(){
  try {
    const saved=localStorage.getItem(PRODUCTS_KEY);
    if(saved){products=JSON.parse(saved)}
    else {const r=await fetch(`products.json?v=${Date.now()}`);if(!r.ok)throw Error();products=await r.json()}
    products=products.map(p=>({...p,category:p.category==="robux"?"robux":"mlbb"}));
  }
  catch(e){products=[];}
  renderProducts();
}
function persistProducts(){localStorage.setItem(PRODUCTS_KEY,JSON.stringify(products));}
function renderProducts(){
  const body=$("productRows");body.replaceChildren();
  products.forEach(p=>{const tr=document.createElement("tr");
    const game=document.createElement("td");game.textContent=gameLabel(p.category);
    const name=document.createElement("td");name.textContent=`${p.icon||"💎"} ${p.name}`;
    const price=document.createElement("td");price.textContent=money(p.price);
    const popular=document.createElement("td");popular.textContent=p.popular?"Yes":"No";
    const actions=document.createElement("td");
    const edit=document.createElement("button");edit.className="admin-action edit";edit.textContent="Edit";edit.onclick=()=>editProduct(p.id);
    const del=document.createElement("button");del.className="admin-action delete";del.textContent="Delete";del.onclick=()=>deleteProduct(p.id);
    actions.append(edit,del);tr.append(game,name,price,popular,actions);body.append(tr);
  });
}
function resetProductForm(){ $("productForm").reset();$("editProductId").value="";$("productCategory").value="mlbb";$("productIcon").value="💎";$("saveProductBtn").textContent="ADD PRODUCT";$("cancelEditBtn").hidden=true; }
$("productCategory").addEventListener("change",()=>{
  if(!$("editProductId").value){
    $("productIcon").value=$("productCategory").value==="robux"?"🪙":"💎";
  }
});
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;$("editProductId").value=p.id;$("productCategory").value=p.category==="robux"?"robux":"mlbb";$("productName").value=p.name;$("productDescription").value=p.description||"";$("productPrice").value=p.price;$("productIcon").value=p.icon||"💎";$("productPopular").checked=!!p.popular;$("saveProductBtn").textContent="SAVE CHANGES";$("cancelEditBtn").hidden=false;$("productForm").scrollIntoView({behavior:"smooth"});}
function deleteProduct(id){if(!confirm("Padam produk ini?"))return;products=products.filter(p=>p.id!==id);persistProducts();renderProducts();}
$("productForm").addEventListener("submit",e=>{e.preventDefault();const id=$("editProductId").value||`product-${Date.now()}`;const category=$("productCategory").value==="robux"?"robux":"mlbb";const item={id,category,name:$("productName").value.trim(),description:$("productDescription").value.trim(),price:Number($("productPrice").value),icon:$("productIcon").value.trim()||(category==="robux"?"🪙":"💎"),popular:$("productPopular").checked};if(!item.name||!Number.isFinite(item.price)||item.price<0)return alert("Sila masukkan nama dan harga yang sah.");const i=products.findIndex(p=>p.id===id);if(i>=0)products[i]=item;else products.push(item);persistProducts();renderProducts();resetProductForm();alert("Produk disimpan dalam browser ini.");});
$("cancelEditBtn").onclick=resetProductForm;
function renderStats(){const orders=getOrders();const counts={pending:0,canceled:0,approved:0,successful:0};orders.forEach(o=>counts[o.status]=(counts[o.status]||0)+1);$("stats").innerHTML=[['ALL ORDERS',orders.length],['PENDING',counts.pending],['CANCELED',counts.canceled],['APPROVED',counts.approved],['SUCCESSFUL',counts.successful]].map(([label,num])=>`<div class="admin-stat"><strong>${num}</strong><span>${label}</span></div>`).join("");}
function renderOrders(){const list=$("ordersList");list.replaceChildren();const orders=getOrders().sort((a,b)=>b.createdAt-a.createdAt).filter(o=>currentFilter==="all"||o.status===currentFilter);if(!orders.length){const empty=document.createElement("div");empty.className="empty-orders";empty.textContent="Tiada pesanan untuk paparan ini.";list.append(empty);renderStats();return;}
  orders.forEach(o=>{const card=document.createElement("article");card.className="order-card";const head=document.createElement("div");head.className="order-card-head";const info=document.createElement("div");const title=document.createElement("h3");title.textContent=`${o.package} — ${money(o.price)}`;const meta=document.createElement("div");meta.className="order-meta";const playerInfo=o.category==="robux"||o.robloxUsername?`Roblox: @${o.robloxUsername}`:`Player ID: ${o.playerId} (${o.zoneId})`;meta.textContent=`Order: ${o.id} · ${new Date(o.createdAt).toLocaleString()} · ${o.name} · WhatsApp: ${o.phone} · ${playerInfo}`;info.append(title,meta);const badge=document.createElement("span");badge.className=`order-status ${o.status}`;badge.textContent=o.status.toUpperCase();head.append(info,badge);card.append(head);const actions=document.createElement("div");actions.className="status-actions";[['pending','Pending'],['canceled','Canceled'],['approved','Approved'],['successful','Successful']].forEach(([status,label])=>{const b=document.createElement("button");b.className=`status-btn${o.status===status?' active':''}`;b.dataset.status=status;b.textContent=label;b.onclick=()=>updateOrderStatus(o.id,status);actions.append(b)});card.append(actions);list.append(card);});renderStats();}
function updateOrderStatus(id,status){const orders=getOrders();const order=orders.find(o=>o.id===id);if(!order)return;order.status=status;order.updatedAt=Date.now();saveOrders(orders);renderOrders();}
document.querySelectorAll(".filter-btn").forEach(b=>b.addEventListener("click",()=>{currentFilter=b.dataset.filter;document.querySelectorAll(".filter-btn").forEach(x=>x.classList.toggle("active",x===b));renderOrders()}));
$("refreshOrdersBtn").onclick=renderOrders;
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if($("adminPassword").value!==ADMIN_PASSWORD){alert("Password tidak betul.");return;}sessionStorage.setItem("atokie_admin_session","1");await showDashboard();});
async function showDashboard(){$("loginPanel").hidden=true;$("dashboard").hidden=false;await loadProducts();renderOrders();}
$("logoutBtn").onclick=()=>{sessionStorage.removeItem("atokie_admin_session");$("dashboard").hidden=true;$("loginPanel").hidden=false;$("adminPassword").value="";};
if(sessionStorage.getItem("atokie_admin_session")==="1")showDashboard();
