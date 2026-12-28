const app = {
    lang: 'ar',
    proxyUrl: '',
    history: [],

    init: function() {
        this.loadSettings();
        this.loadHistory();
        this.bindEvents();
        document.getElementById('tiktok-url').placeholder = 'الصق رابط فيديو TikTok / Facebook / Instagram / YouTube';
    },

    showTab: function(tabId, btn) {
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    },

    bindEvents: function() {
        document.getElementById('extract-btn').addEventListener('click', () => this.extractVideo());
        document.getElementById('paste-btn').addEventListener('click', async () => {
            const text = await navigator.clipboard.readText();
            document.getElementById('tiktok-url').value = text;
        });
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());
        // ... (other events)
    },

    detectPlatform: function(url) {
        if (url.includes('tiktok.com') || url.includes('vm.tiktok.com')) return 'TikTok';
        if (url.includes('facebook.com') || url.includes('fb.watch')) return 'Facebook';
        if (url.includes('instagram.com')) return 'Instagram';
        if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube';
        return 'Unknown';
    },

    extractVideo: async function() {
        const url = document.getElementById('tiktok-url').value;
        const platform = this.detectPlatform(url);
        const loading = document.getElementById('loading');
        const result = document.getElementById('result');

        loading.classList.remove('hidden');
        result.innerHTML = '';

        try {
            let data;
            if (platform === 'TikTok') {
                const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`);
                const json = await res.json();
                if (json.code !== 0) throw new Error('Failed');
                data = { title: json.data.title, play: json.data.play, cover: json.data.cover };
            } else {
                const apiUrl = this.proxyUrl || 'https://api.cobalt.tools/';
                const res = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url, videoQuality: "720" })
                });
                data = await res.json();
                if (data.status === 'error') throw new Error(data.text || 'Failed');
                data = { title: data.picker?.[0]?.name || 'Video', play: data.url || data.picker?.[0]?.url, cover: '', platform };
            }

            this.saveToHistory({ ...data, platform });
            result.innerHTML = `<div class="video-card"><p>${data.title}</p><button onclick="window.open('${data.play}')">تحميل</button></div>`;
        } catch (e) {
            result.innerHTML = `
                <div class="video-card">
                    <p>خطأ: ${e.message || 'فشل التحميل'}</p>
                    <button onclick="window.open('https://cobalt.tools/')">تحميل عبر المتصفح</button>
                </div>
            `;
        } finally {
            loading.classList.add('hidden');
        }
    },

    saveToHistory: function(video) {
        this.history.unshift({ ...video, date: new Date().toISOString() });
        localStorage.setItem('history', JSON.stringify(this.history));
        this.renderHistory();
    },

    renderHistory: function() {
        const list = document.getElementById('history-list');
        list.innerHTML = this.history.map((v, index) => `
            <div class="video-card">
                <div class="card-info">
                    <span class="platform-badge">${v.platform}</span>
                    <p>${v.title}</p>
                </div>
                <div class="card-actions">
                    <button onclick="window.open('${v.play}')">تحميل</button>
                    <button style="background: #333;" onclick="app.deleteHistoryItem(${index})">🗑️</button>
                </div>
            </div>
        `).join('');
    },

    deleteHistoryItem: function(index) {
        this.history.splice(index, 1);
        localStorage.setItem('history', JSON.stringify(this.history));
        this.renderHistory();
    },

    clearHistory: function() {
        if (confirm('هل أنت متأكد من مسح الكل؟')) {
            localStorage.removeItem('history');
            this.history = [];
            this.renderHistory();
        }
    },

    loadSettings: function() {
        this.proxyUrl = localStorage.getItem('proxyUrl') || '';
    },

    loadHistory: function() {
        this.history = JSON.parse(localStorage.getItem('history') || '[]');
        this.renderHistory();
    }
};

app.init();
