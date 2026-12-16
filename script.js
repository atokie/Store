// TELEGRAM BOT CONFIGURATION (Static client-side mode)
// Replace with your Telegram Bot Token and Chat ID before publishing.
const TELEGRAM_BOT_TOKEN = "7595235813:AAHejxJAHqWp_1Z_omQs6CKpfC78tR86eac";
const TELEGRAM_CHAT_ID = "1567767754";

const CURRENCY = "RM";
const PRODUCTS_KEY = "atokie_products_v3";
const ORDERS_KEY = "atokie_orders_v2";

let products = [];
let currentCategory = "mlbb";
let selectedPackage = "";
let selectedPrice = 0;
let selectedCategory = "mlbb";

const $ = (id) => document.getElementById(id);
const money = (value) => `${CURRENCY}${Number(value).toFixed(2)}`;

// MOBILE MENU
const menuBtn = $("menuBtn");
const navMenu = $("navMenu");
if (menuBtn && navMenu) {
    menuBtn.addEventListener("click", () => {
        const isOpen = navMenu.classList.toggle("active");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
    document.querySelectorAll("#navMenu a").forEach(link => {
        link.addEventListener("click", () => navMenu.classList.remove("active"));
    });
}

// CATEGORY TABS
document.querySelectorAll(".category-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        currentCategory = tab.dataset.category || "mlbb";
        document.querySelectorAll(".category-tab").forEach(btn => {
            const active = btn === tab;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        });
        renderProducts();
    });
});

function renderProducts() {
    const grid = $("productGrid");
    const filtered = products.filter(p => (p.category || "mlbb") === currentCategory);
    if (!filtered.length) {
        grid.innerHTML = `<p class="products-loading">Tiada produk dalam kategori ini buat masa ini.</p>`;
        return;
    }

    grid.replaceChildren();
    filtered.forEach(product => {
        const card = document.createElement("article");
        card.className = `product-card${product.popular ? " popular" : ""}`;

        if (product.popular) {
            const label = document.createElement("div");
            label.className = "popular-label";
            label.textContent = "POPULAR";
            card.appendChild(label);
        }

        const icon = document.createElement("div");
        icon.className = "product-icon";
        icon.textContent = product.icon || (currentCategory === "robux" ? "🪙" : "💎");
        const title = document.createElement("h3");
        title.textContent = product.name;
        const description = document.createElement("p");
        description.textContent = product.description || "";
        const price = document.createElement("div");
        price.className = "price";
        price.textContent = money(product.price);
        const button = document.createElement("button");
        button.className = "buy-btn";
        button.type = "button";
        button.textContent = "BUY NOW";
        button.addEventListener("click", () => selectProduct(product));

        card.append(icon, title, description, price, button);
        grid.appendChild(card);
    });
}

// LOAD PRODUCTS FROM THE CUSTOMIZABLE products.json FILE
async function loadProducts() {
    const grid = $("productGrid");
    try {
        let data;
        const locallyManaged = localStorage.getItem(PRODUCTS_KEY);
        if (locallyManaged) {
            data = JSON.parse(locallyManaged);
        } else {
            const response = await fetch(`products.json?v=${Date.now()}`, { cache: "no-store" });
            if (!response.ok) throw new Error("products.json could not be loaded");
            data = await response.json();
        }
        if (!Array.isArray(data)) throw new Error("Product data must be a list");

        products = data
            .filter(item =>
                item && typeof item.name === "string" && item.name.trim() &&
                Number.isFinite(Number(item.price)) && Number(item.price) >= 0
            )
            .map(item => ({
                ...item,
                category: item.category === "robux" ? "robux" : "mlbb"
            }));
        if (!products.length) throw new Error("No valid products found");

        renderProducts();
    } catch (error) {
        grid.textContent = "Produk tidak dapat dimuatkan. Pastikan products.json berada dalam folder yang sama dan website dibuka melalui hosting (contohnya Netlify).";
        console.error(error);
    }
}

function updateOrderFieldsForCategory(category) {
    const isRobux = category === "robux";
    $("mlbbFields").hidden = isRobux;
    $("robuxFields").hidden = !isRobux;

    $("playerId").required = !isRobux;
    $("zoneId").required = !isRobux;
    $("robloxUsername").required = isRobux;

    $("selectedGameBadge").textContent = isRobux ? "PAKEJ ROBLOX DIPILIH" : "PAKEJ MLBB DIPILIH";
    $("orderNote").textContent = isRobux
        ? "⚠️ Pastikan Roblox Username betul. AtokieStore tidak bertanggungjawab atas kesilapan maklumat yang diberikan pelanggan."
        : "⚠️ Pastikan Player ID dan Zone ID betul. AtokieStore tidak bertanggungjawab atas kesilapan maklumat yang diberikan pelanggan.";
}

function selectProduct(product) {
    selectedPackage = product.name.trim();
    selectedPrice = Number(product.price);
    selectedCategory = product.category === "robux" ? "robux" : "mlbb";

    $("orderForm").hidden = false;
    $("orderConfirmation").hidden = true;
    $("selectedPackage").textContent = selectedPackage;
    $("selectedPrice").textContent = money(selectedPrice);
    updateOrderFieldsForCategory(selectedCategory);
    $("paymentPanel").hidden = true;
    $("paymentStartBtn").hidden = false;
    $("order").scrollIntoView({ behavior: "smooth" });
}

function getOrderDetails() {
    return {
        category: selectedCategory,
        playerId: $("playerId").value.trim(),
        zoneId: $("zoneId").value.trim(),
        robloxUsername: $("robloxUsername").value.trim().replace(/^@+/, ""),
        name: $("customerName").value.trim(),
        phone: $("customerPhone").value.trim()
    };
}

function validateOrder() {
    if (!selectedPackage) {
        alert("Sila pilih pakej terlebih dahulu.");
        return false;
    }
    const details = getOrderDetails();
    if (details.category === "robux") {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(details.robloxUsername)) {
            alert("Sila masukkan Roblox Username yang sah (3–20 aksara: huruf, nombor atau _).");
            return false;
        }
    } else {
        if (!/^\d+$/.test(details.playerId) || !/^\d+$/.test(details.zoneId)) {
            alert("Player ID dan Zone ID mestilah nombor sahaja.");
            return false;
        }
    }
    if (!details.name || details.name.length > 80) {
        alert("Sila masukkan nama yang sah.");
        return false;
    }
    if (!/^[0-9+\-\s()]{8,20}$/.test(details.phone)) {
        alert("Sila masukkan nombor WhatsApp yang sah.");
        return false;
    }
    return true;
}

// CONTINUE TO PAYMENT
$("orderForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!validateOrder()) return;
    $("paymentAmount").textContent = money(selectedPrice);
    $("paymentPanel").hidden = false;
    $("paymentStartBtn").hidden = true;
    $("paymentPanel").scrollIntoView({ behavior: "smooth", block: "start" });
});

// PAYMENT PROOF PREVIEW
const paymentProof = $("paymentProof");
const proofPreview = $("proofPreview");
let proofObjectUrl = null;
paymentProof.addEventListener("change", function () {
    const file = this.files[0];
    if (proofObjectUrl) URL.revokeObjectURL(proofObjectUrl);
    proofObjectUrl = null;
    if (!file) {
        proofPreview.hidden = true;
        proofPreview.removeAttribute("src");
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        alert("Saiz gambar mestilah tidak melebihi 5MB.");
        this.value = "";
        proofPreview.hidden = true;
        return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        alert("Sila pilih gambar JPG, PNG atau WEBP.");
        this.value = "";
        proofPreview.hidden = true;
        return;
    }
    proofObjectUrl = URL.createObjectURL(file);
    proofPreview.src = proofObjectUrl;
    proofPreview.hidden = false;
});

async function sendTelegramNotification(order, proofFile) {
    if (
        !TELEGRAM_BOT_TOKEN ||
        !TELEGRAM_CHAT_ID ||
        TELEGRAM_BOT_TOKEN === "YOUR_TELEGRAM_BOT_TOKEN" ||
        TELEGRAM_CHAT_ID === "YOUR_TELEGRAM_CHAT_ID"
    ) {
        return { sent: false, reason: "not_configured" };
    }

    const gameInfo = order.category === "robux"
        ? `🎮 Roblox Username: @${order.robloxUsername}`
        : `🎮 Player ID: ${order.playerId} (Zone: ${order.zoneId})`;

    const caption = [
        "🟠 ATOKIESTORE - NEW ORDER",
        `🆔 Order ID: ${order.id}`,
        `📦 Package: ${order.package}`,
        `💰 Amount: ${money(order.price)}`,
        gameInfo,
        `👤 Customer: ${order.name}`,
        `📱 WhatsApp: ${order.phone}`,
        `📌 Status: PENDING`
    ].join("\n");

    try {
        const formData = new FormData();
        formData.append("chat_id", TELEGRAM_CHAT_ID);
        formData.append("photo", proofFile);
        formData.append("caption", caption);

        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
            method: "POST",
            body: formData
        });
        if (!response.ok) throw new Error(`Telegram HTTP ${response.status}`);
        return { sent: true };
    } catch (error) {
        console.error("Telegram notification error:", error);
        return { sent: false, reason: "network_error" };
    }
}

// SUBMIT ORDER (NO WHATSAPP REDIRECT; SHOW ORDER ID + TELEGRAM BOT NOTIFICATION)
$("sendOrderBtn").addEventListener("click", async () => {
    if (!validateOrder()) return;
    const proofFile = paymentProof.files[0];
    if (!proofFile) {
        alert("Sila pilih bukti pembayaran dahulu.");
        return;
    }

    const btn = $("sendOrderBtn");
    btn.disabled = true;
    btn.textContent = "SENDING ORDER...";

    try {
        const details = getOrderDetails();
        const orderId = `ATK-${Date.now().toString().slice(-8)}`;
        const order = {
            id: orderId,
            category: details.category,
            package: selectedPackage,
            price: selectedPrice,
            playerId: details.category === "mlbb" ? details.playerId : "",
            zoneId: details.category === "mlbb" ? details.zoneId : "",
            robloxUsername: details.category === "robux" ? details.robloxUsername : "",
            name: details.name,
            phone: details.phone,
            status: "pending",
            createdAt: Date.now()
        };

        const savedOrders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
        savedOrders.push(order);
        localStorage.setItem(ORDERS_KEY, JSON.stringify(savedOrders));

        const tgResult = await sendTelegramNotification(order, proofFile);

        $("confirmedOrderId").textContent = orderId;
        $("telegramNotice").textContent = tgResult.sent
            ? "📩 Notifikasi & bukti pembayaran telah dihantar kepada admin."
            : "ℹ️ Pesanan disimpan. (Telegram bot belum dikonfigurasi dalam script.js)";

        $("orderForm").hidden = true;
        $("orderConfirmation").hidden = false;
        $("orderConfirmation").scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
        btn.disabled = false;
        btn.textContent = "SUBMIT ORDER →";
    }
});

// COPY ORDER ID
$("copyOrderIdBtn").addEventListener("click", async () => {
    const idText = $("confirmedOrderId").textContent;
    try {
        await navigator.clipboard.writeText(idText);
        $("copyOrderIdBtn").textContent = "COPIED!";
        setTimeout(() => {
            $("copyOrderIdBtn").textContent = "COPY ID";
        }, 1800);
    } catch {
        alert(`Order ID anda: ${idText}`);
    }
});

// NEW ORDER RESET
$("newOrderBtn").addEventListener("click", () => {
    $("orderForm").reset();
    if (proofObjectUrl) URL.revokeObjectURL(proofObjectUrl);
    proofObjectUrl = null;
    proofPreview.hidden = true;
    proofPreview.removeAttribute("src");
    $("paymentPanel").hidden = true;
    $("paymentStartBtn").hidden = false;
    $("orderConfirmation").hidden = true;
    $("orderForm").hidden = false;
    $("selectedPackage").textContent = "Belum dipilih";
    $("selectedPrice").textContent = "RM0.00";
    selectedPackage = "";
    selectedPrice = 0;
});

// CHECK ORDER STATUS BY ORDER ID
const statusLabels = {
    pending: "PENDING — Menunggu pengesahan bayaran.",
    canceled: "CANCELED — Pesanan dibatalkan.",
    approved: "APPROVED — Bayaran disahkan, sedang diproses.",
    successful: "SUCCESSFUL — Topup selesai dihantar!"
};

$("trackForm").addEventListener("submit", event => {
    event.preventDefault();
    const query = $("trackOrderId").value.trim().toUpperCase();
    const resultBox = $("trackResult");
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    const order = orders.find(o => String(o.id).toUpperCase() === query);

    resultBox.hidden = false;
    if (!order) {
        resultBox.innerHTML = `<p class="track-empty">Order ID <strong>${query.replace(/[<>&"]/g, "")}</strong> tidak dijumpai dalam browser/peranti ini.</p>`;
        return;
    }

    const status = (order.status || "pending").toLowerCase();
    const gameLine = order.category === "robux" || order.robloxUsername
        ? `Roblox Username: @${order.robloxUsername}`
        : `Player ID: ${order.playerId} (Zone: ${order.zoneId})`;

    resultBox.replaceChildren();
    const head = document.createElement("div");
    head.className = "track-result-head";
    const title = document.createElement("h3");
    title.textContent = `${order.id} — ${order.package}`;
    const badge = document.createElement("span");
    badge.className = `track-status-badge ${status}`;
    badge.textContent = status.toUpperCase();
    head.append(title, badge);

    const meta = document.createElement("div");
    meta.className = "track-meta";
    meta.innerHTML = [
        `<strong>Jumlah:</strong> ${money(order.price)}`,
        `<strong>Akaun:</strong> ${gameLine}`,
        `<strong>Tarikh:</strong> ${new Date(order.createdAt).toLocaleString()}`,
        `<strong>Status:</strong> ${statusLabels[status] || status.toUpperCase()}`
    ].join("<br>");

    resultBox.append(head, meta);
});

loadProducts();
