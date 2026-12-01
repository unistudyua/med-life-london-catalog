const categories=["All","Vibrators","For Him","Bondage & BDSM","Lingerie","Lubricants","Wellness Essentials"];
let activeCategory="All";
let products=[];
const grid=document.getElementById("product-grid");
const search=document.getElementById("search");
const title=document.getElementById("catalogue-title");
const count=document.getElementById("count");
const euro=new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"});
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const q=search.value.trim().toLowerCase();
 const filtered=products.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&(!q||(p.name+" "+p.category+" "+p.description).toLowerCase().includes(q)));
 title.textContent=activeCategory==="All"?"All products":activeCategory;
 count.textContent=filtered.length+" products";
 grid.innerHTML=filtered.map(p=>'<article class="product-card"><div class="product-image">'+(p.image?'<img loading="lazy" src="'+escapeHTML(p.image)+'" alt="'+escapeHTML(p.name)+'">':'<span class="product-monogram">S</span>')+'<span class="product-tag">'+escapeHTML(p.category)+'</span></div><div class="product-info"><h3>'+escapeHTML(p.name)+'</h3><p>'+escapeHTML(p.description)+'</p><strong class="product-price">'+euro.format(p.priceEUR)+'</strong></div></article>').join("")||'<p class="no-products">No products found. Try another search or category.</p>';
}
function chooseCategory(category){activeCategory=category;document.querySelectorAll("[data-category]").forEach(b=>b.classList.toggle("selected",b.dataset.category===category));search.value="";render();}
document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{chooseCategory(b.dataset.category);document.getElementById("catalogue").scrollIntoView({behavior:"smooth"});}));
search.addEventListener("input",render);
const menu=document.getElementById("menu");
menu.addEventListener("click",()=>{const nav=document.getElementById("nav");const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";});
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>{document.getElementById("nav").classList.remove("open");menu.setAttribute("aria-expanded","false");menu.textContent="☰";}));
document.getElementById("year").textContent=new Date().getFullYear();
fetch("products.json").then(r=>r.json()).then(data=>{products=data;render();}).catch(()=>{count.textContent="Catalogue could not be loaded";});
