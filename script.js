const categories=["Vibrators","For Him","Bondage & BDSM","Lingerie","Lubricants","Wellness Essentials"];
let activeCategory="All";
const grid=document.getElementById("product-grid");
const search=document.getElementById("search");
const title=document.getElementById("catalogue-title");
const count=document.getElementById("count");
const symbols={"Vibrators":"✦","For Him":"◈","Bondage & BDSM":"◇","Lingerie":"✧","Lubricants":"◌","Wellness Essentials":"＋"};
function render(){
 const query=search.value.trim().toLowerCase();
 const shown=activeCategory==="All"?categories:categories.filter(c=>c===activeCategory);
 const matching=shown.filter(c=>!query||c.toLowerCase().includes(query));
 title.textContent=activeCategory==="All"?"All products":activeCategory;
 count.textContent=matching.length?matching.length+" collections":"No matching collections";
 grid.innerHTML=matching.map(c=>'<article class="empty-card"><div class="empty-art" aria-hidden="true">'+symbols[c]+'</div><div><small>MED LIFE LONDON COLLECTION</small><h3>'+c+'</h3><p>Product gallery ready — product photos and details will be added to this collection.</p></div></article>').join("")||'<p>No matching categories. Try another search.</p>';
}
function chooseCategory(category){
 activeCategory=category;
 document.querySelectorAll("[data-category]").forEach(button=>button.classList.toggle("selected",button.dataset.category===category));
 document.querySelectorAll(".category-card").forEach(button=>button.classList.toggle("chosen",button.dataset.category===category));
 search.value="";
 render();
}
document.querySelectorAll("[data-category]").forEach(button=>button.addEventListener("click",()=>{chooseCategory(button.dataset.category);document.getElementById("catalogue").scrollIntoView({behavior:"smooth"});}));
search.addEventListener("input",render);
const menu=document.getElementById("menu");
menu.addEventListener("click",()=>{const nav=document.getElementById("nav");const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";});
document.querySelectorAll("#nav a").forEach(link=>link.addEventListener("click",()=>{document.getElementById("nav").classList.remove("open");menu.setAttribute("aria-expanded","false");menu.textContent="☰";}));
document.getElementById("year").textContent=new Date().getFullYear();
render();