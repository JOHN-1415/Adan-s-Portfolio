/* ============================================================
   JOHN ADAN J R — DOOMSDAY EDITION APPLICATION LOGIC
   - Pure obsidian, deep cloak green & antique gold theme
   - Bulletproof Admin Console (.is-open class + safe localStorage)
   - Clean Skills (no percentages)
   - Working AJAX contact mail (FormSubmit / Web3Forms + fallback)
   ============================================================ */

(() => {
    "use strict";

    const STORAGE_KEY = "adan_portfolio_data_v1";
    const PIN_KEY = "adan_portfolio_admin_pin_v1";
    const DEFAULT_PIN = "DOOM2026";

    const ICON_PRESETS = [
        { label: "Lock / Security", cls: "fas fa-lock" },
        { label: "Vote / Civic", cls: "fas fa-vote-yea" },
        { label: "Code / App", cls: "fas fa-code" },
        { label: "Robot / AI", cls: "fas fa-robot" },
        { label: "Database", cls: "fas fa-database" },
        { label: "Globe / Web", cls: "fas fa-globe" },
        { label: "Mobile App", cls: "fas fa-mobile-screen-button" },
        { label: "Cloud / Server", cls: "fas fa-cloud" },
        { label: "Chart / Analytics", cls: "fas fa-chart-line" },
        { label: "Bolt / Engine", cls: "fas fa-bolt" },
        { label: "Terminal", cls: "fas fa-terminal" },
        { label: "Cube / System", cls: "fas fa-cube" }
    ];

    /* ------------------------------------------------------------
       SAFE STORAGE HELPERS
       ------------------------------------------------------------ */

    function safeStorageGet(key) {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function safeStorageSet(key, value) {
        try {
            window.localStorage.setItem(key, value);
            return true;
        } catch {
            return false;
        }
    }

    function safeStorageRemove(key) {
        try {
            window.localStorage.removeItem(key);
        } catch {
            // ignore
        }
    }

    let state = loadState();
    let activeSkillCategory = "All";
    let adminUnlocked = false;
    let activeAdminTab = "skills";
    let editingId = null;
    let pendingCertDataUrl = "";

    /* ------------------------------------------------------------
       UTILITIES
       ------------------------------------------------------------ */

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function sanitizeUrl(url) {
        const val = String(url ?? "").trim();
        if (!val) return "";
        if (/^(https?:\/\/|mailto:|tel:|#|\.?\/)/i.test(val)) return val;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(val)) return val;
        return "";
    }

    function uid(prefix) {
        return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    }

    function showToast(message, variant = "gold") {
        const container = document.getElementById("toastContainer");
        if (!container) return;
        const el = document.createElement("div");
        el.className = `toast ${variant}`;
        const icon = variant === "error" ? "fa-circle-exclamation" : "fa-circle-check";
        el.innerHTML = `<i class="fa-solid ${icon}" style="color: ${variant === "error" ? "#e69e9e" : "var(--gold)"};"></i><span>${escapeHtml(message)}</span>`;
        container.appendChild(el);
        setTimeout(() => {
            el.style.opacity = "0";
            el.style.transform = "translateY(10px)";
            el.style.transition = "all 0.25s ease";
            setTimeout(() => el.remove(), 260);
        }, 3200);
    }

    function simpleHash(input) {
        let h1 = 0xdeadbeef ^ input.length;
        let h2 = 0x41c6ce57 ^ input.length;
        for (let i = 0; i < input.length; i++) {
            const ch = input.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
    }

    function verifyPin(candidate) {
        const stored = safeStorageGet(PIN_KEY);
        if (stored) {
            return simpleHash(candidate) === stored;
        }
        return candidate === DEFAULT_PIN;
    }

    function setNewPin(newPin) {
        return safeStorageSet(PIN_KEY, simpleHash(newPin));
    }

    function loadState() {
        const base = clone(window.DEFAULT_PORTFOLIO_DATA || {
            meta: {},
            skills: [],
            internships: [],
            projects: [],
            certifications: []
        });
        try {
            const raw = safeStorageGet(STORAGE_KEY);
            if (!raw) return base;
            const saved = JSON.parse(raw);
            return {
                meta: { ...base.meta, ...(saved.meta || {}) },
                skills: Array.isArray(saved.skills) ? saved.skills : base.skills,
                internships: Array.isArray(saved.internships) ? saved.internships : base.internships,
                projects: Array.isArray(saved.projects) ? saved.projects : base.projects,
                certifications: Array.isArray(saved.certifications) ? saved.certifications : base.certifications
            };
        } catch {
            return base;
        }
    }

    function saveState() {
        const ok = safeStorageSet(STORAGE_KEY, JSON.stringify(state));
        renderAll();
        if (!ok) {
            showToast("Saved for this session (browser storage full/blocked). Export data.js to keep.", "error");
        }
        return ok;
    }

    function getStorageUsageKB() {
        const raw = safeStorageGet(STORAGE_KEY) || "";
        return ((raw.length * 2) / 1024).toFixed(1);
    }

    /* ------------------------------------------------------------
       RENDERING
       ------------------------------------------------------------ */

    function renderAll() {
        renderMeta();
        renderSkillFilters();
        renderSkills();
        renderInternships();
        renderProjects();
        renderCertifications();
        updateFallbackLinks();
    }

    function renderMeta() {
        const m = state.meta;
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        document.title = `${m.name || "Portfolio"} | Portfolio`;
        setText("navBrandName", m.name);
        setText("heroName", m.name);
        setText("heroRoleLine", m.roleLine);
        setText("aboutText", m.about);
        setText("footerName", m.name);
        setText("footerCopy", `© ${m.year || new Date().getFullYear()} ${m.name}. All rights reserved.`);

        const heroPic = document.getElementById("heroProfilePic");
        if (heroPic && m.profileImage) heroPic.src = m.profileImage;

        const resumeBtn = document.getElementById("heroResumeBtn");
        if (resumeBtn && m.resumePath) resumeBtn.href = sanitizeUrl(m.resumePath) || "#";

        const emailLink = document.getElementById("contactEmailLink");
        if (emailLink) {
            emailLink.textContent = m.email;
            emailLink.href = `mailto:${m.email}`;
        }

        const phoneLink = document.getElementById("contactPhoneLink");
        if (phoneLink) {
            phoneLink.textContent = m.phone;
            phoneLink.href = `tel:${String(m.phone || "").replace(/\s+/g, "")}`;
        }

        const li = document.getElementById("contactLinkedinLink");
        if (li) li.href = sanitizeUrl(m.linkedin) || "#";

        const gh = document.getElementById("contactGithubLink");
        if (gh) gh.href = sanitizeUrl(m.github) || "#";

        setText("statSkills", String(state.skills.length));
        setText("statInternships", String(state.internships.length));
        setText("statProjects", String(state.projects.length));
        setText("statCerts", String(state.certifications.length));
    }

    function renderSkillFilters() {
        const container = document.getElementById("skillFilters");
        if (!container) return;

        const categories = ["All", ...new Set(state.skills.map(s => s.category || "Other"))];
        if (!categories.includes(activeSkillCategory)) activeSkillCategory = "All";

        container.innerHTML = categories.map(cat => `
            <button type="button" class="filter-btn ${cat === activeSkillCategory ? "active" : ""}"
                    role="tab" aria-selected="${cat === activeSkillCategory}" data-cat="${escapeHtml(cat)}">
                ${escapeHtml(cat)}
            </button>
        `).join("");

        container.querySelectorAll(".filter-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                activeSkillCategory = btn.dataset.cat;
                renderSkillFilters();
                renderSkills();
            });
        });
    }

    function renderSkills() {
        const container = document.getElementById("skillsContainer");
        if (!container) return;

        const list = activeSkillCategory === "All"
            ? state.skills
            : state.skills.filter(s => (s.category || "Other") === activeSkillCategory);

        if (!list.length) {
            container.innerHTML = `<div class="empty-state">No skills in this category yet. Add some from the Admin Console.</div>`;
            return;
        }

        container.innerHTML = list.map(skill => `
            <article class="skill-card">
                <span class="skill-cat">${escapeHtml(skill.category || "General")}</span>
                <h3 class="skill-name">${escapeHtml(skill.name)}</h3>
            </article>
        `).join("");
    }

    function renderInternships() {
        const container = document.getElementById("internshipsContainer");
        if (!container) return;

        if (!state.internships.length) {
            container.innerHTML = `<div class="empty-state">No internships added yet. Add experience via the Admin Console.</div>`;
            return;
        }

        container.innerHTML = state.internships.map(item => `
            <article class="timeline-item">
                <span class="timeline-node" aria-hidden="true"></span>
                <div class="timeline-card">
                    <div class="timeline-meta">
                        <span class="timeline-date"><i class="fa-regular fa-calendar"></i> ${escapeHtml(item.date)}</span>
                        ${item.badge ? `<span class="timeline-badge">${escapeHtml(item.badge)}</span>` : ""}
                    </div>
                    <h3 class="timeline-role">${escapeHtml(item.role)}</h3>
                    <p class="timeline-company"><i class="fa-solid fa-building"></i> ${escapeHtml(item.company)}</p>
                    <p class="timeline-desc">${escapeHtml(item.description)}</p>
                </div>
            </article>
        `).join("");
    }

    function renderProjects() {
        const container = document.getElementById("projectsContainer");
        if (!container) return;

        if (!state.projects.length) {
            container.innerHTML = `<div class="empty-state">No projects listed yet. Add builds via the Admin Console.</div>`;
            return;
        }

        container.innerHTML = state.projects.map(proj => {
            const safeLink = sanitizeUrl(proj.link);
            const tags = Array.isArray(proj.tags) ? proj.tags : [];
            const iconCls = proj.icon || "fas fa-code";
            return `
                <article class="project-card">
                    <div class="project-icon-wrap">
                        <i class="${escapeHtml(iconCls)}"></i>
                    </div>
                    <h3 class="project-title">${escapeHtml(proj.title)}</h3>
                    <p class="project-desc">${escapeHtml(proj.description)}</p>
                    ${tags.length ? `<div class="project-tags">${tags.map(t => `<span>${escapeHtml(t)}</span>`).join("")}</div>` : ""}
                    <div class="project-footer">
                        ${safeLink
                            ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener" class="project-link">
                                    <span>View Project</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                               </a>`
                            : `<span class="project-private"><i class="fa-solid fa-cube"></i> Academic Build</span>`
                        }
                    </div>
                </article>
            `;
        }).join("");
    }

    function renderCertifications() {
        const container = document.getElementById("certsContainer");
        if (!container) return;

        if (!state.certifications.length) {
            container.innerHTML = `<div class="empty-state">No certifications added yet. Upload new credentials in the Admin Console.</div>`;
            return;
        }

        container.innerHTML = state.certifications.map((cert, index) => `
            <article class="cert-card" tabindex="0" role="button" data-cert-index="${index}" aria-label="Preview ${escapeHtml(cert.title)}">
                <div class="cert-img-wrap">
                    <img src="${escapeHtml(cert.image || "")}" alt="${escapeHtml(cert.title)}" loading="lazy">
                    <div class="cert-zoom-overlay" aria-hidden="true">
                        <i class="fa-solid fa-magnifying-glass-plus"></i>
                    </div>
                </div>
                <div class="cert-body">
                    <h3 class="cert-title">${escapeHtml(cert.title)}</h3>
                    <div class="cert-meta">
                        <span>${escapeHtml(cert.issuer)}</span>
                        <span class="cert-year">${escapeHtml(cert.year)}</span>
                    </div>
                </div>
            </article>
        `).join("");

        container.querySelectorAll(".cert-card").forEach(card => {
            const open = () => openLightbox(state.certifications[Number(card.dataset.certIndex)]);
            card.addEventListener("click", open);
            card.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open();
                }
            });
        });
    }

    /* ------------------------------------------------------------
       LIGHTBOX
       ------------------------------------------------------------ */

    function openLightbox(cert) {
        if (!cert) return;
        const modal = document.getElementById("lightboxModal");
        const img = document.getElementById("lightboxImg");
        const title = document.getElementById("lightboxTitle");
        const sub = document.getElementById("lightboxSubtitle");
        const link = document.getElementById("lightboxLink");

        img.src = cert.image || "";
        img.alt = cert.title || "Certificate";
        title.textContent = cert.title || "";
        sub.textContent = `${cert.issuer || ""} • ${cert.year || ""}`;

        const safeUrl = sanitizeUrl(cert.link);
        if (safeUrl) {
            link.href = safeUrl;
            link.hidden = false;
        } else {
            link.hidden = true;
        }

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
        const modal = document.getElementById("lightboxModal");
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    /* ------------------------------------------------------------
       CONTACT MAIL FUNCTIONALITY
       ------------------------------------------------------------ */

    function updateFallbackLinks() {
        const name = (document.getElementById("contactName")?.value || "").trim();
        const email = (document.getElementById("contactEmail")?.value || "").trim();
        const subject = (document.getElementById("contactSubject")?.value || "").trim() || `Portfolio message${name ? " from " + name : ""}`;
        const message = (document.getElementById("contactMessage")?.value || "").trim();
        const body = message ? `From: ${name || "Visitor"} (${email || "no email"})\n\n${message}` : "";

        const to = state.meta.email || "johnadan0606@gmail.com";
        const mailto = document.getElementById("fallbackMailto");
        const gmail = document.getElementById("fallbackGmail");
        if (mailto) {
            mailto.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
        if (gmail) {
            gmail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
    }

    function showContactStatus(message, type) {
        const box = document.getElementById("contactStatus");
        if (!box) return;
        box.textContent = message;
        box.className = `form-status ${type}`;
        box.hidden = false;
    }

    function initContactForm() {
        const form = document.getElementById("contactForm");
        const submitBtn = document.getElementById("contactSubmitBtn");
        const copyBtn = document.getElementById("copyEmailBtn");

        ["contactName", "contactEmail", "contactSubject", "contactMessage"].forEach(id => {
            document.getElementById(id)?.addEventListener("input", updateFallbackLinks);
        });

        copyBtn?.addEventListener("click", async () => {
            const email = state.meta.email || "johnadan0606@gmail.com";
            try {
                await navigator.clipboard.writeText(email);
                showToast("Email copied to clipboard!");
            } catch {
                showToast(`Email: ${email}`);
            }
        });

        form?.addEventListener("submit", async e => {
            e.preventDefault();
            updateFallbackLinks();

            if (document.getElementById("contactHoney")?.value) return;

            const name = document.getElementById("contactName").value.trim();
            const email = document.getElementById("contactEmail").value.trim();
            const subject = document.getElementById("contactSubject").value.trim();
            const message = document.getElementById("contactMessage").value.trim();

            if (!name || !email || !subject || !message) {
                showContactStatus("Please fill in your name, email, subject, and message.", "error");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showContactStatus("Please enter a valid email address so I can reply to you.", "error");
                return;
            }

            if (window.location.protocol === "file:") {
                showContactStatus(
                    "Direct background mail requires hosting the site on HTTPS (e.g., GitHub Pages). For local preview, please use the Mail App or Gmail Web links below.",
                    "info"
                );
                return;
            }

            submitBtn.disabled = true;
            const originalHtml = submitBtn.innerHTML;
            submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Transmitting...</span>`;
            document.getElementById("contactStatus").hidden = true;

            try {
                const web3Key = (state.meta.web3formsKey || "").trim();
                let res, data;

                if (web3Key) {
                    res = await fetch("https://api.web3forms.com/submit", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Accept": "application/json"
                        },
                        body: JSON.stringify({
                            access_key: web3Key,
                            name,
                            email,
                            subject: `[Portfolio] ${subject}`,
                            message
                        })
                    });
                    data = await res.json();
                    if (!res.ok || !data.success) {
                        throw new Error(data.message || "Delivery failed.");
                    }
                } else {
                    const endpoint = (state.meta.mailEndpoint || `https://formsubmit.co/ajax/${state.meta.email}`).trim();
                    res = await fetch(endpoint, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Accept": "application/json"
                        },
                        body: JSON.stringify({
                            name,
                            email,
                            _replyto: email,
                            _subject: `[Portfolio] ${subject} — ${name}`,
                            _template: "table",
                            _captcha: "false",
                            message
                        })
                    });
                    data = await res.json();

                    if (data && typeof data.message === "string" && data.message.toLowerCase().includes("activation")) {
                        showContactStatus(
                            `Almost ready! FormSubmit sent a one-time activation email to ${state.meta.email}. Once activated, messages deliver straight to your inbox.`,
                            "info"
                        );
                        showToast("Check inbox to activate form");
                        return;
                    }

                    if (!res.ok || String(data.success).toLowerCase() === "false") {
                        throw new Error(data.message || "Delivery failed.");
                    }
                }

                form.reset();
                updateFallbackLinks();
                showContactStatus("Message sent successfully! Thank you for reaching out — I will respond soon.", "success");
                showToast("Message transmitted!");
            } catch (err) {
                showContactStatus(
                    `Could not send automatically right now (${err.message || "network error"}). Please click "Mail App" or "Gmail Web" below to send your pre-filled message.`,
                    "error"
                );
                showToast("Transmission interrupted — use fallback", "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalHtml;
            }
        });
    }

    /* ------------------------------------------------------------
       ADMIN CONSOLE
       ------------------------------------------------------------ */

    function openAdmin() {
        const modal = document.getElementById("adminModal");
        if (!modal) return;

        // Close mobile menu if open
        document.getElementById("navLinks")?.classList.remove("open");
        const navToggle = document.getElementById("navToggle");
        if (navToggle) {
            navToggle.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
        }

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        syncAdminView();
    }

    function closeAdmin() {
        const modal = document.getElementById("adminModal");
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        editingId = null;
        pendingCertDataUrl = "";
    }

    function syncAdminView() {
        const authView = document.getElementById("adminAuthView");
        const workView = document.getElementById("adminWorkspaceView");
        const lockBtn = document.getElementById("adminLockBtn");
        const err = document.getElementById("adminAuthError");

        if (err) err.style.display = "none";

        if (adminUnlocked) {
            if (authView) authView.style.display = "none";
            if (workView) workView.style.display = "flex";
            if (lockBtn) lockBtn.style.display = "inline-flex";
            renderAdminTab();
        } else {
            if (authView) authView.style.display = "flex";
            if (workView) workView.style.display = "none";
            if (lockBtn) lockBtn.style.display = "none";
            setTimeout(() => document.getElementById("adminPinInput")?.focus(), 80);
        }
    }

    function initAdmin() {
        // Delegated click listener so Admin buttons always respond reliably
        document.addEventListener("click", e => {
            if (e.target.closest("#openAdminBtn") || e.target.closest("#footerAdminBtn")) {
                e.preventDefault();
                openAdmin();
            } else if (e.target.closest("#adminCloseBtn")) {
                closeAdmin();
            } else if (e.target.id === "adminModal") {
                closeAdmin();
            }
        });

        document.getElementById("adminLockBtn")?.addEventListener("click", () => {
            adminUnlocked = false;
            editingId = null;
            pendingCertDataUrl = "";
            syncAdminView();
            showToast("Admin console locked");
        });

        document.getElementById("adminAuthForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const input = document.getElementById("adminPinInput");
            const err = document.getElementById("adminAuthError");
            if (verifyPin(input.value.trim())) {
                adminUnlocked = true;
                input.value = "";
                syncAdminView();
                showToast("Welcome to the Admin Console");
            } else {
                if (err) err.style.display = "block";
                input.select();
            }
        });

        document.querySelectorAll(".admin-tab").forEach(tab => {
            tab.addEventListener("click", () => {
                document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
                tab.classList.add("active");
                activeAdminTab = tab.dataset.tab;
                editingId = null;
                pendingCertDataUrl = "";
                renderAdminTab();
            });
        });

        // Alt+A opens Admin (avoids Chrome's Ctrl+Shift+A tab search conflict)
        window.addEventListener("keydown", e => {
            if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "a") {
                e.preventDefault();
                openAdmin();
            }
            if (e.key === "Escape") {
                if (document.getElementById("lightboxModal")?.classList.contains("is-open")) {
                    closeLightbox();
                } else if (document.getElementById("adminModal")?.classList.contains("is-open")) {
                    closeAdmin();
                }
            }
        });

        window.addEventListener("hashchange", () => {
            if (window.location.hash === "#admin") openAdmin();
        });

        if (window.location.hash === "#admin") openAdmin();
    }

    function renderAdminTab() {
        const body = document.getElementById("adminTabContent");
        if (!body) return;

        switch (activeAdminTab) {
            case "skills":
                renderSkillsAdmin(body);
                break;
            case "internships":
                renderInternshipsAdmin(body);
                break;
            case "projects":
                renderProjectsAdmin(body);
                break;
            case "certifications":
                renderCertificationsAdmin(body);
                break;
            case "settings":
                renderSettingsAdmin(body);
                break;
            case "sync":
                renderSyncAdmin(body);
                break;
        }
    }

    /* ---- Skills CRUD (no percentages) ---- */
    function renderSkillsAdmin(body) {
        const editing = editingId ? state.skills.find(s => s.id === editingId) : null;
        body.innerHTML = `
            <div class="admin-split">
                <div class="admin-box">
                    <h3>${editing ? "Edit Skill" : "Add New Skill"}</h3>
                    <form id="adminSkillForm">
                        <div class="field-group">
                            <label for="skName">Skill Name</label>
                            <input id="skName" type="text" required placeholder="e.g., Spring Boot" value="${escapeHtml(editing?.name || "")}">
                        </div>
                        <div class="field-group">
                            <label for="skCategory">Category</label>
                            <input id="skCategory" type="text" list="skCatList" required placeholder="Languages, Web, AI..." value="${escapeHtml(editing?.category || "Languages")}">
                            <datalist id="skCatList">
                                <option value="Languages"><option value="Web"><option value="Database">
                                <option value="Frameworks"><option value="Tools"><option value="AI & ML"><option value="Concepts">
                            </datalist>
                        </div>
                        <div class="admin-btn-row">
                            <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-plus"></i> ${editing ? "Save Changes" : "Add Skill"}</button>
                            ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>` : ""}
                        </div>
                    </form>
                </div>

                <div class="admin-box">
                    <h3>Existing Skills (${state.skills.length})</h3>
                    <div class="admin-list">
                        ${state.skills.length ? state.skills.map(sk => `
                            <div class="admin-item">
                                <div class="admin-item-info">
                                    <div>
                                        <strong>${escapeHtml(sk.name)}</strong>
                                        <span>${escapeHtml(sk.category)}</span>
                                    </div>
                                </div>
                                <div class="admin-item-actions">
                                    <button type="button" class="mini-btn edit" data-id="${escapeHtml(sk.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="mini-btn del" data-id="${escapeHtml(sk.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        `).join("") : `<div class="empty-state">No skills yet.</div>`}
                    </div>
                </div>
            </div>
        `;

        document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
            editingId = null;
            renderSkillsAdmin(body);
        });

        document.getElementById("adminSkillForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const payload = {
                id: editing ? editing.id : uid("sk"),
                name: document.getElementById("skName").value.trim(),
                category: document.getElementById("skCategory").value.trim() || "General"
            };
            if (editing) {
                state.skills = state.skills.map(s => s.id === editing.id ? payload : s);
                showToast(`Updated "${payload.name}"`);
            } else {
                state.skills.push(payload);
                showToast(`Added skill "${payload.name}"`);
            }
            editingId = null;
            saveState();
            renderSkillsAdmin(body);
        });

        body.querySelectorAll(".mini-btn.edit").forEach(btn => {
            btn.addEventListener("click", () => {
                editingId = btn.dataset.id;
                renderSkillsAdmin(body);
            });
        });

        body.querySelectorAll(".mini-btn.del").forEach(btn => {
            btn.addEventListener("click", () => {
                const target = state.skills.find(s => s.id === btn.dataset.id);
                if (!target) return;
                state.skills = state.skills.filter(s => s.id !== btn.dataset.id);
                if (editingId === btn.dataset.id) editingId = null;
                saveState();
                renderSkillsAdmin(body);
                showToast(`Removed "${target.name}"`);
            });
        });
    }

    /* ---- Internships CRUD ---- */
    function renderInternshipsAdmin(body) {
        const editing = editingId ? state.internships.find(i => i.id === editingId) : null;
        body.innerHTML = `
            <div class="admin-split">
                <div class="admin-box">
                    <h3>${editing ? "Edit Internship" : "Add Internship"}</h3>
                    <form id="adminInternForm">
                        <div class="field-group">
                            <label for="inRole">Role / Title</label>
                            <input id="inRole" type="text" required placeholder="e.g., Software Developer Intern" value="${escapeHtml(editing?.role || "")}">
                        </div>
                        <div class="field-group">
                            <label for="inCompany">Company</label>
                            <input id="inCompany" type="text" required placeholder="e.g., Zoho Corporation" value="${escapeHtml(editing?.company || "")}">
                        </div>
                        <div class="field-group">
                            <label for="inDate">Duration / Date</label>
                            <input id="inDate" type="text" required placeholder="e.g., June 2027 (2 months)" value="${escapeHtml(editing?.date || "")}">
                        </div>
                        <div class="field-group">
                            <label for="inBadge">Badge (optional)</label>
                            <input id="inBadge" type="text" placeholder="e.g., Backend Dev" value="${escapeHtml(editing?.badge || "")}">
                        </div>
                        <div class="field-group">
                            <label for="inDesc">Description</label>
                            <textarea id="inDesc" required placeholder="What did you build or learn?">${escapeHtml(editing?.description || "")}</textarea>
                        </div>
                        <div class="admin-btn-row">
                            <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-plus"></i> ${editing ? "Save Changes" : "Add Internship"}</button>
                            ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>` : ""}
                        </div>
                    </form>
                </div>

                <div class="admin-box">
                    <h3>Experience Entries (${state.internships.length})</h3>
                    <div class="admin-list">
                        ${state.internships.length ? state.internships.map(item => `
                            <div class="admin-item">
                                <div class="admin-item-info">
                                    <div>
                                        <strong>${escapeHtml(item.role)}</strong>
                                        <span>${escapeHtml(item.company)} &bull; ${escapeHtml(item.date)}</span>
                                    </div>
                                </div>
                                <div class="admin-item-actions">
                                    <button type="button" class="mini-btn edit" data-id="${escapeHtml(item.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="mini-btn del" data-id="${escapeHtml(item.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        `).join("") : `<div class="empty-state">No internships yet.</div>`}
                    </div>
                </div>
            </div>
        `;

        document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
            editingId = null;
            renderInternshipsAdmin(body);
        });

        document.getElementById("adminInternForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const payload = {
                id: editing ? editing.id : uid("in"),
                role: document.getElementById("inRole").value.trim(),
                company: document.getElementById("inCompany").value.trim(),
                date: document.getElementById("inDate").value.trim(),
                badge: document.getElementById("inBadge").value.trim(),
                description: document.getElementById("inDesc").value.trim()
            };
            if (editing) {
                state.internships = state.internships.map(i => i.id === editing.id ? payload : i);
                showToast(`Updated "${payload.company}"`);
            } else {
                state.internships.unshift(payload);
                showToast(`Added internship at "${payload.company}"`);
            }
            editingId = null;
            saveState();
            renderInternshipsAdmin(body);
        });

        body.querySelectorAll(".mini-btn.edit").forEach(btn => {
            btn.addEventListener("click", () => {
                editingId = btn.dataset.id;
                renderInternshipsAdmin(body);
            });
        });

        body.querySelectorAll(".mini-btn.del").forEach(btn => {
            btn.addEventListener("click", () => {
                state.internships = state.internships.filter(i => i.id !== btn.dataset.id);
                if (editingId === btn.dataset.id) editingId = null;
                saveState();
                renderInternshipsAdmin(body);
                showToast("Internship removed");
            });
        });
    }

    /* ---- Projects CRUD ---- */
    function renderProjectsAdmin(body) {
        const editing = editingId ? state.projects.find(p => p.id === editingId) : null;
        const selectedIcon = editing?.icon || "fas fa-code";

        body.innerHTML = `
            <div class="admin-split">
                <div class="admin-box">
                    <h3>${editing ? "Edit Project" : "Add New Project"}</h3>
                    <form id="adminProjectForm">
                        <div class="field-group">
                            <label for="prTitle">Project Title</label>
                            <input id="prTitle" type="text" required placeholder="e.g., AI Study Assistant" value="${escapeHtml(editing?.title || "")}">
                        </div>
                        <div class="field-group">
                            <label for="prIcon">Icon Preset</label>
                            <select id="prIcon">
                                ${ICON_PRESETS.map(p => `<option value="${p.cls}" ${p.cls === selectedIcon ? "selected" : ""}>${p.label}</option>`).join("")}
                            </select>
                        </div>
                        <div class="field-group">
                            <label for="prTags">Tech Tags (comma-separated)</label>
                            <input id="prTags" type="text" placeholder="Java, Spring Boot, MySQL" value="${escapeHtml((editing?.tags || []).join(", "))}">
                        </div>
                        <div class="field-group">
                            <label for="prLink">GitHub / Live URL (optional)</label>
                            <input id="prLink" type="url" placeholder="https://github.com/..." value="${escapeHtml(editing?.link || "")}">
                        </div>
                        <div class="field-group">
                            <label for="prDesc">Description</label>
                            <textarea id="prDesc" required placeholder="Brief summary of the project">${escapeHtml(editing?.description || "")}</textarea>
                        </div>
                        <div class="admin-btn-row">
                            <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-plus"></i> ${editing ? "Save Changes" : "Add Project"}</button>
                            ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>` : ""}
                        </div>
                    </form>
                </div>

                <div class="admin-box">
                    <h3>Existing Projects (${state.projects.length})</h3>
                    <div class="admin-list">
                        ${state.projects.length ? state.projects.map(p => `
                            <div class="admin-item">
                                <div class="admin-item-info">
                                    <i class="${escapeHtml(p.icon || "fas fa-code")}" style="color: var(--gold);"></i>
                                    <div>
                                        <strong>${escapeHtml(p.title)}</strong>
                                        <span>${escapeHtml((p.tags || []).join(" · ") || "No tags")}</span>
                                    </div>
                                </div>
                                <div class="admin-item-actions">
                                    <button type="button" class="mini-btn edit" data-id="${escapeHtml(p.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="mini-btn del" data-id="${escapeHtml(p.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        `).join("") : `<div class="empty-state">No projects yet.</div>`}
                    </div>
                </div>
            </div>
        `;

        document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
            editingId = null;
            renderProjectsAdmin(body);
        });

        document.getElementById("adminProjectForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const tags = document.getElementById("prTags").value
                .split(",")
                .map(t => t.trim())
                .filter(Boolean);
            const payload = {
                id: editing ? editing.id : uid("pr"),
                title: document.getElementById("prTitle").value.trim(),
                icon: document.getElementById("prIcon").value,
                tags,
                link: document.getElementById("prLink").value.trim(),
                description: document.getElementById("prDesc").value.trim()
            };
            if (editing) {
                state.projects = state.projects.map(p => p.id === editing.id ? payload : p);
                showToast(`Updated "${payload.title}"`);
            } else {
                state.projects.unshift(payload);
                showToast(`Added project "${payload.title}"`);
            }
            editingId = null;
            saveState();
            renderProjectsAdmin(body);
        });

        body.querySelectorAll(".mini-btn.edit").forEach(btn => {
            btn.addEventListener("click", () => {
                editingId = btn.dataset.id;
                renderProjectsAdmin(body);
            });
        });

        body.querySelectorAll(".mini-btn.del").forEach(btn => {
            btn.addEventListener("click", () => {
                state.projects = state.projects.filter(p => p.id !== btn.dataset.id);
                if (editingId === btn.dataset.id) editingId = null;
                saveState();
                renderProjectsAdmin(body);
                showToast("Project removed");
            });
        });
    }

    /* ---- Certifications CRUD ---- */
    function compressImageToDataUrl(file, maxW = 1000, quality = 0.78) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => {
                    const scale = Math.min(1, maxW / img.width);
                    const canvas = document.createElement("canvas");
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL("image/jpeg", quality));
                };
                img.onerror = reject;
                img.src = ev.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function renderCertificationsAdmin(body) {
        const editing = editingId ? state.certifications.find(c => c.id === editingId) : null;
        const previewSrc = pendingCertDataUrl || editing?.image || "";

        body.innerHTML = `
            <div class="admin-split">
                <div class="admin-box">
                    <h3>${editing ? "Edit Certification" : "Add Certification"}</h3>
                    <form id="adminCertForm">
                        <div class="field-group">
                            <label for="ctTitle">Certificate Title</label>
                            <input id="ctTitle" type="text" required placeholder="e.g., AWS Cloud Practitioner" value="${escapeHtml(editing?.title || "")}">
                        </div>
                        <div class="form-row">
                            <div class="field-group">
                                <label for="ctIssuer">Issuer</label>
                                <input id="ctIssuer" type="text" required placeholder="e.g., NPTEL / Coursera" value="${escapeHtml(editing?.issuer || "")}">
                            </div>
                            <div class="field-group">
                                <label for="ctYear">Year</label>
                                <input id="ctYear" type="text" required placeholder="2026" value="${escapeHtml(editing?.year || new Date().getFullYear())}">
                            </div>
                        </div>
                        <div class="field-group">
                            <label for="ctImageUrl">Image Path or URL</label>
                            <input id="ctImageUrl" type="text" placeholder="my-cert.png or https://..." value="${escapeHtml(editing && !String(editing.image || "").startsWith("data:") ? editing.image : "")}">
                        </div>
                        <div class="field-group">
                            <label>Or Upload Image (auto-compressed)</label>
                            <label class="btn btn-secondary btn-sm file-input-label">
                                <i class="fa-solid fa-upload"></i> Choose Certificate Image
                                <input id="ctFile" type="file" accept="image/*" hidden>
                            </label>
                            ${previewSrc ? `<img src="${escapeHtml(previewSrc)}" alt="Preview" class="upload-preview" id="ctPreview">` : `<img src="" alt="" class="upload-preview" id="ctPreview" hidden>`}
                        </div>
                        <div class="field-group">
                            <label for="ctLink">Verification Link (optional)</label>
                            <input id="ctLink" type="url" placeholder="https://verify..." value="${escapeHtml(editing?.link || "")}">
                        </div>
                        <div class="admin-btn-row">
                            <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-plus"></i> ${editing ? "Save Changes" : "Add Certificate"}</button>
                            ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>` : ""}
                        </div>
                    </form>
                </div>

                <div class="admin-box">
                    <h3>Certifications (${state.certifications.length})</h3>
                    <div class="admin-list">
                        ${state.certifications.length ? state.certifications.map(c => `
                            <div class="admin-item">
                                <div class="admin-item-info">
                                    <img src="${escapeHtml(c.image || "")}" alt="" class="admin-thumb">
                                    <div>
                                        <strong>${escapeHtml(c.title)}</strong>
                                        <span>${escapeHtml(c.issuer)} &bull; ${escapeHtml(c.year)}</span>
                                    </div>
                                </div>
                                <div class="admin-item-actions">
                                    <button type="button" class="mini-btn edit" data-id="${escapeHtml(c.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="mini-btn del" data-id="${escapeHtml(c.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        `).join("") : `<div class="empty-state">No certifications yet.</div>`}
                    </div>
                </div>
            </div>
        `;

        document.getElementById("ctFile")?.addEventListener("change", async e => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                pendingCertDataUrl = await compressImageToDataUrl(file);
                const prev = document.getElementById("ctPreview");
                prev.src = pendingCertDataUrl;
                prev.hidden = false;
                showToast("Image ready & compressed!");
            } catch {
                showToast("Could not read image file", "error");
            }
        });

        document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
            editingId = null;
            pendingCertDataUrl = "";
            renderCertificationsAdmin(body);
        });

        document.getElementById("adminCertForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const typedUrl = document.getElementById("ctImageUrl").value.trim();
            const finalImg = pendingCertDataUrl || typedUrl || editing?.image || "";
            if (!finalImg) {
                showToast("Please provide an image path/URL or upload a file.", "error");
                return;
            }
            const payload = {
                id: editing ? editing.id : uid("ct"),
                title: document.getElementById("ctTitle").value.trim(),
                issuer: document.getElementById("ctIssuer").value.trim(),
                year: document.getElementById("ctYear").value.trim(),
                image: finalImg,
                link: document.getElementById("ctLink").value.trim()
            };
            if (editing) {
                state.certifications = state.certifications.map(c => c.id === editing.id ? payload : c);
                showToast(`Updated "${payload.title}"`);
            } else {
                state.certifications.unshift(payload);
                showToast(`Added "${payload.title}"`);
            }
            editingId = null;
            pendingCertDataUrl = "";
            saveState();
            renderCertificationsAdmin(body);
        });

        body.querySelectorAll(".mini-btn.edit").forEach(btn => {
            btn.addEventListener("click", () => {
                editingId = btn.dataset.id;
                pendingCertDataUrl = "";
                renderCertificationsAdmin(body);
            });
        });

        body.querySelectorAll(".mini-btn.del").forEach(btn => {
            btn.addEventListener("click", () => {
                state.certifications = state.certifications.filter(c => c.id !== btn.dataset.id);
                if (editingId === btn.dataset.id) editingId = null;
                saveState();
                renderCertificationsAdmin(body);
                showToast("Certification removed");
            });
        });
    }

    /* ---- Mail & Profile Settings ---- */
    function renderSettingsAdmin(body) {
        const m = state.meta;
        body.innerHTML = `
            <div class="admin-split">
                <div class="admin-box">
                    <h3>Profile &amp; Contact Settings</h3>
                    <form id="adminMetaForm">
                        <div class="field-group">
                            <label for="metaName">Display Name</label>
                            <input id="metaName" type="text" required value="${escapeHtml(m.name || "")}">
                        </div>
                        <div class="field-group">
                            <label for="metaRole">Headline / Role Line</label>
                            <input id="metaRole" type="text" required value="${escapeHtml(m.roleLine || "")}">
                        </div>
                        <div class="field-group">
                            <label for="metaAbout">About Bio</label>
                            <textarea id="metaAbout" rows="4" required>${escapeHtml(m.about || "")}</textarea>
                        </div>
                        <div class="form-row">
                            <div class="field-group">
                                <label for="metaEmail">Email</label>
                                <input id="metaEmail" type="email" required value="${escapeHtml(m.email || "")}">
                            </div>
                            <div class="field-group">
                                <label for="metaPhone">Phone</label>
                                <input id="metaPhone" type="text" value="${escapeHtml(m.phone || "")}">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="field-group">
                                <label for="metaLinkedin">LinkedIn URL</label>
                                <input id="metaLinkedin" type="url" value="${escapeHtml(m.linkedin || "")}">
                            </div>
                            <div class="field-group">
                                <label for="metaGithub">GitHub URL</label>
                                <input id="metaGithub" type="url" value="${escapeHtml(m.github || "")}">
                            </div>
                        </div>
                        <div class="field-group">
                            <label for="metaResume">Resume File / URL</label>
                            <input id="metaResume" type="text" value="${escapeHtml(m.resumePath || "")}">
                        </div>
                        <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-floppy-disk"></i> Save Profile</button>
                    </form>
                </div>

                <div style="display:flex; flex-direction:column; gap:18px;">
                    <div class="admin-box">
                        <h3>Mail Delivery Engine</h3>
                        <form id="adminMailForm">
                            <div class="field-group">
                                <label for="metaMailEndpoint">FormSubmit AJAX Endpoint (Default)</label>
                                <input id="metaMailEndpoint" type="url" value="${escapeHtml(m.mailEndpoint || "")}">
                            </div>
                            <div class="field-group">
                                <label for="metaWeb3Key">Optional Web3Forms Access Key</label>
                                <input id="metaWeb3Key" type="text" placeholder="Leave blank to use FormSubmit" value="${escapeHtml(m.web3formsKey || "")}">
                            </div>
                            <button type="submit" class="btn btn-secondary btn-sm"><i class="fa-solid fa-envelope-circle-check"></i> Update Mail Config</button>
                        </form>
                    </div>

                    <div class="admin-box">
                        <h3>Change Console Passcode</h3>
                        <form id="adminPinChangeForm">
                            <div class="field-group">
                                <label for="newPinInput">New Passcode (min 4 characters)</label>
                                <input id="newPinInput" type="password" minlength="4" required placeholder="Enter new passcode">
                            </div>
                            <button type="submit" class="btn btn-secondary btn-sm"><i class="fa-solid fa-key"></i> Update Passcode</button>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.getElementById("adminMetaForm")?.addEventListener("submit", e => {
            e.preventDefault();
            state.meta = {
                ...state.meta,
                name: document.getElementById("metaName").value.trim(),
                roleLine: document.getElementById("metaRole").value.trim(),
                about: document.getElementById("metaAbout").value.trim(),
                email: document.getElementById("metaEmail").value.trim(),
                phone: document.getElementById("metaPhone").value.trim(),
                linkedin: document.getElementById("metaLinkedin").value.trim(),
                github: document.getElementById("metaGithub").value.trim(),
                resumePath: document.getElementById("metaResume").value.trim()
            };
            saveState();
            showToast("Profile & contact info saved!");
        });

        document.getElementById("adminMailForm")?.addEventListener("submit", e => {
            e.preventDefault();
            state.meta.mailEndpoint = document.getElementById("metaMailEndpoint").value.trim();
            state.meta.web3formsKey = document.getElementById("metaWeb3Key").value.trim();
            saveState();
            showToast("Mail engine configuration updated!");
        });

        document.getElementById("adminPinChangeForm")?.addEventListener("submit", e => {
            e.preventDefault();
            const val = document.getElementById("newPinInput").value;
            if (val.length < 4) return;
            setNewPin(val);
            e.target.reset();
            showToast("Passcode updated for this browser!");
        });
    }

    /* ---- Publish / Sync Tab ---- */
    function buildDataJsSource() {
        return `/**
 * Default Portfolio Data Store
 * Exported from the Admin Console on ${new Date().toISOString().slice(0, 10)}.
 * Replace data.js in your repository and push to publish updates for everyone.
 */
window.DEFAULT_PORTFOLIO_DATA = ${JSON.stringify(state, null, 4)};
`;
    }

    function downloadTextFile(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 500);
    }

    function renderSyncAdmin(body) {
        const kb = getStorageUsageKB();
        body.innerHTML = `
            <div class="sync-grid">
                <div class="sync-card">
                    <h4><i class="fa-solid fa-file-code"></i> Export data.js (Publish Live)</h4>
                    <p>Because your portfolio is hosted as a static site, browser edits stay on this device until published. Export <code>data.js</code>, replace the file in your repo, and push to GitHub Pages so every visitor sees your updates.</p>
                    <div class="admin-btn-row">
                        <button type="button" class="btn btn-primary btn-sm" id="exportDataJsBtn"><i class="fa-solid fa-download"></i> Download data.js</button>
                        <button type="button" class="btn btn-ghost btn-sm" id="copyDataJsBtn"><i class="fa-regular fa-copy"></i> Copy Code</button>
                    </div>
                </div>

                <div class="sync-card">
                    <h4><i class="fa-solid fa-database"></i> Backup &amp; Restore JSON</h4>
                    <p>Download a JSON snapshot of your entire portfolio or import a previous backup anytime. Current browser storage used: <strong>${kb} KB</strong>.</p>
                    <div class="admin-btn-row">
                        <button type="button" class="btn btn-secondary btn-sm" id="exportJsonBtn"><i class="fa-solid fa-file-export"></i> Export JSON</button>
                        <label class="btn btn-ghost btn-sm file-input-label">
                            <i class="fa-solid fa-file-import"></i> Import JSON
                            <input type="file" id="importJsonInput" accept="application/json,.json" hidden>
                        </label>
                    </div>
                </div>

                <div class="sync-card">
                    <h4><i class="fa-solid fa-rotate-left"></i> Reset Local Changes</h4>
                    <p>Clears all edits stored in this browser and restores the default content currently saved inside <code>data.js</code>.</p>
                    <div class="admin-btn-row">
                        <button type="button" class="btn btn-danger btn-sm" id="resetDataBtn"><i class="fa-solid fa-trash-arrow-up"></i> Reset to Defaults</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById("exportDataJsBtn")?.addEventListener("click", () => {
            downloadTextFile("data.js", buildDataJsSource(), "application/javascript");
            showToast("data.js downloaded — commit to publish!");
        });

        document.getElementById("copyDataJsBtn")?.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(buildDataJsSource());
                showToast("data.js code copied to clipboard!");
            } catch {
                showToast("Clipboard copy blocked — use Download instead", "error");
            }
        });

        document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
            downloadTextFile("portfolio-backup.json", JSON.stringify(state, null, 2), "application/json");
            showToast("JSON backup exported!");
        });

        document.getElementById("importJsonInput")?.addEventListener("change", e => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                try {
                    const parsed = JSON.parse(String(ev.target.result));
                    if (!parsed || typeof parsed !== "object") throw new Error("Invalid format");
                    state = {
                        meta: { ...state.meta, ...(parsed.meta || {}) },
                        skills: Array.isArray(parsed.skills) ? parsed.skills : state.skills,
                        internships: Array.isArray(parsed.internships) ? parsed.internships : state.internships,
                        projects: Array.isArray(parsed.projects) ? parsed.projects : state.projects,
                        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : state.certifications
                    };
                    saveState();
                    renderSyncAdmin(body);
                    showToast("Backup imported successfully!");
                } catch {
                    showToast("Invalid JSON backup file.", "error");
                }
            };
            reader.readAsText(file);
        });

        document.getElementById("resetDataBtn")?.addEventListener("click", () => {
            if (!confirm("Reset all local Admin edits back to the default data.js values?")) return;
            safeStorageRemove(STORAGE_KEY);
            state = loadState();
            renderAll();
            renderSyncAdmin(body);
            showToast("Restored default portfolio data");
        });
    }

    /* ------------------------------------------------------------
       NAVIGATION, REVEALS & SCROLL SPY
       ------------------------------------------------------------ */

    function initNavigation() {
        const nav = document.getElementById("navbar");
        const toggle = document.getElementById("navToggle");
        const links = document.getElementById("navLinks");

        window.addEventListener("scroll", () => {
            nav?.classList.toggle("scrolled", window.scrollY > 40);
        }, { passive: true });

        toggle?.addEventListener("click", () => {
            const isOpen = links.classList.toggle("open");
            toggle.classList.toggle("open", isOpen);
            toggle.setAttribute("aria-expanded", String(isOpen));
        });

        links?.querySelectorAll("a").forEach(a => {
            a.addEventListener("click", () => {
                links.classList.remove("open");
                toggle.classList.remove("open");
                toggle.setAttribute("aria-expanded", "false");
            });
        });

        if ("IntersectionObserver" in window) {
            const revealObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });

            document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

            const spyObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        document.querySelectorAll(".nav-links a[data-section]").forEach(a => {
                            a.classList.toggle("active", a.dataset.section === id);
                        });
                    }
                });
            }, { rootMargin: "-40% 0px -50% 0px" });

            document.querySelectorAll("main section[id]").forEach(sec => spyObserver.observe(sec));
        } else {
            document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
        }

        // Lightbox close hooks
        document.getElementById("lightboxClose")?.addEventListener("click", closeLightbox);
        document.getElementById("lightboxModal")?.addEventListener("click", e => {
            if (e.target.id === "lightboxModal") closeLightbox();
        });
    }

    /* ------------------------------------------------------------
       SUBTLE ANTIQUE GOLD & DARK CLOAK-GREEN EMBER PARTICLES
       (Zero light green / milk green)
       ------------------------------------------------------------ */

    function initEmberCanvas() {
        const canvas = document.getElementById("emberCanvas");
        if (!canvas || !canvas.getContext) return;
        const ctx = canvas.getContext("2d");
        const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;

        let width = 0;
        let height = 0;
        const palette = [
            "201, 162, 75",   // Antique gold
            "166, 129, 48",   // Burnished brass
            "120, 91, 30",    // Deep bronze torchlight
            "23, 69, 44"      // Deep cloak emerald dust
        ];

        function resize() {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        }
        resize();
        window.addEventListener("resize", resize);

        const count = Math.min(54, Math.max(24, Math.floor(window.innerWidth / 28)));
        const particles = Array.from({ length: count }, () => createParticle(true));

        function createParticle(randomY = false) {
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : height + 10,
                r: Math.random() * 1.9 + 0.5,
                vx: (Math.random() - 0.5) * 0.22,
                vy: -(Math.random() * 0.36 + 0.1),
                alpha: Math.random() * 0.45 + 0.15,
                twinkleSpeed: Math.random() * 0.025 + 0.01,
                phase: Math.random() * Math.PI * 2,
                color: palette[Math.floor(Math.random() * palette.length)]
            };
        }

        function tick() {
            ctx.clearRect(0, 0, width, height);
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.phase += p.twinkleSpeed;
                p.x += p.vx + Math.sin(p.phase * 0.6) * 0.1;
                p.y += p.vy;

                if (p.y < -14 || p.x < -20 || p.x > width + 20) {
                    particles[i] = createParticle(false);
                    continue;
                }

                const twinkle = 0.5 + Math.sin(p.phase) * 0.5;
                const a = p.alpha * twinkle;

                const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
                grad.addColorStop(0, `rgba(${p.color}, ${a})`);
                grad.addColorStop(1, `rgba(${p.color}, 0)`);

                ctx.beginPath();
                ctx.fillStyle = grad;
                ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
                ctx.fill();
            }
            requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
    }

    /* ------------------------------------------------------------
       BOOTSTRAP
       ------------------------------------------------------------ */

    function bootstrap() {
        renderAll();
        initNavigation();
        initContactForm();
        initAdmin();
        initEmberCanvas();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootstrap);
    } else {
        bootstrap();
    }
})();
