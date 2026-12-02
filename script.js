const translations={en:{home:"Home",all:"All products",about:"About",hero:"Discover a carefully selected collection of intimate toys and pleasure essentials for couples. Explore together, find your favourites and enjoy a more connected experience.",view:"VIEW ALL PRODUCTS",note:"DISCOVER SECRETS TOGETHER",directory:"THE PRODUCT DIRECTORY",search:"Search products or categories…",essentials:"Essentials",prices:"PRICES DISPLAYED IN €",aboutEyebrow:"A MORE CONSIDERED EXPERIENCE",aboutTitle:"Made for your own kind of wellness.",aboutText:"SECRETS brings together personal wellness and intimate-care collections in one easy-to-browse catalogue. Explore discreetly, discover new favourites and take your time."},ar:{home:"الرئيسية",all:"كل المنتجات",about:"عن Secrets",hero:"اكتشفوا مجموعة مختارة بعناية من منتجات العناية والحميمية للأزواج. تصفّحوا معاً واختاروا ما يناسبكم.",view:"تصفّح المنتجات",note:"اكتشفوا Secrets معاً",directory:"دليل المنتجات",search:"ابحث عن منتج أو فئة…",essentials:"مستلزمات",prices:"الأسعار باليورو €",aboutEyebrow:"تجربة أكثر خصوصية",aboutTitle:"عناية ورفاهية بطريقتكم.",aboutText:"يجمع SECRETS منتجات العناية الشخصية والحميمية ضمن كتالوج سهل التصفح. اكتشفوا المنتجات بهدوء وخذوا وقتكم."}};
let currentLang="en";
function setLanguage(lang){currentLang=lang;const t=translations[lang];document.documentElement.lang=lang;document.body.dir=lang==="ar"?"rtl":"ltr";document.getElementById("language-toggle").textContent=lang==="en"?"العربية":"English";document.querySelector('#nav a[href="#home"]').textContent=t.home;document.querySelector('#nav a[href="#catalogue"]').textContent=t.all;document.querySelector('#nav a[href="#about"]').textContent=t.about;document.querySelector(".header-link").firstChild.textContent=t.all.toUpperCase()+" ";document.querySelector(".hero-intro").textContent=t.hero;document.querySelector(".primary-link").firstChild.textContent=t.view+" ";document.querySelector(".hero-note").lastChild.textContent=t.note;document.querySelector(".catalogue-heading .eyebrow").textContent=t.directory;document.getElementById("search").placeholder=t.search;document.querySelector('[data-category="Wellness Essentials"]').textContent=t.essentials;document.querySelector(".euro").textContent=t.prices;document.querySelector(".about-copy .eyebrow").textContent=t.aboutEyebrow;document.querySelector(".about-copy h2").textContent=t.aboutTitle;document.querySelector(".about-copy>p:not(.eyebrow)").textContent=t.aboutText;document.querySelector(".text-link").textContent=t.all.toUpperCase()+" ↗";document.querySelector(".announcement span").textContent=lang==="ar"?"منتجات حميمية للأزواج":"SEX TOYS FOR COUPLES";render();}
document.getElementById("language-toggle").addEventListener("click",()=>setLanguage(currentLang==="en"?"ar":"en"));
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
 title.textContent=activeCategory==="All"?(currentLang==="ar"?"كل المنتجات":"All products"):activeCategory;
 count.textContent=filtered.length+" products";
 grid.innerHTML=filtered.map(p=>'<article class="product-card"><div class="product-image">'+(p.image?'<button class="image-zoom" type="button" aria-label="Enlarge '+escapeHTML(p.name)+'"><img loading="lazy" src="'+escapeHTML(p.image)+'" alt="'+escapeHTML(p.name)+'"></button>':'<span class="product-monogram">S</span>')+'<span class="product-tag">'+escapeHTML(p.category)+'</span></div><div class="product-info"><h3>'+escapeHTML(p.name)+'</h3><p>'+escapeHTML(p.description)+'</p><strong class="product-price">'+euro.format(p.priceEUR)+'</strong></div></article>').join("")||'<p class="no-products">No products found. Try another search or category.</p>';
}
function chooseCategory(category){activeCategory=category;document.querySelectorAll("[data-category]").forEach(b=>b.classList.toggle("selected",b.dataset.category===category));search.value="";render();}
document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{chooseCategory(b.dataset.category);document.getElementById("catalogue").scrollIntoView({behavior:"smooth"});}));
search.addEventListener("input",render);
const menu=document.getElementById("menu");
menu.addEventListener("click",()=>{const nav=document.getElementById("nav");const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";});
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>{document.getElementById("nav").classList.remove("open");menu.setAttribute("aria-expanded","false");menu.textContent="☰";}));
document.getElementById("year").textContent=new Date().getFullYear();
fetch("/api/products").then(r=>r.json()).then(data=>{products=data;render();}).catch(()=>{count.textContent="Catalogue could not be loaded";});

const lightbox=document.createElement("div");
lightbox.className="image-lightbox";
lightbox.setAttribute("role","dialog");
lightbox.setAttribute("aria-modal","true");
lightbox.setAttribute("aria-label","Product image preview");
lightbox.innerHTML='<button class="lightbox-close" type="button" aria-label="Close image">×</button><img alt="">';
document.body.appendChild(lightbox);
const lightboxImage=lightbox.querySelector("img");
function closeLightbox(){lightbox.classList.remove("open");lightboxImage.removeAttribute("src");}
grid.addEventListener("click",event=>{const button=event.target.closest(".image-zoom");if(!button)return;const img=button.querySelector("img");lightboxImage.src=img.src;lightboxImage.alt=img.alt;lightbox.classList.add("open");});
lightbox.addEventListener("click",event=>{if(event.target===lightbox||event.target.closest(".lightbox-close"))closeLightbox();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeLightbox();});
