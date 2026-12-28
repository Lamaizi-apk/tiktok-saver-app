const app = {
    lang: 'ar',
    proxyUrl: '',
    history: [],

    init: function() {
        this.loadSettings();
        this.loadHistory();
        this.bindEvents();
    },

    showTab: function(tabId, btn) {
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    },

    bindEvents: function() {
        document.getElementById('extract-btn').addEventListener('click', () => this.extractVideo());
        document.getElementById('paste-btn').addEventListener('click', () => {
            navigator.clipboard.readText().then(text => {
                document.getElementById('tiktok-url').value = text;
            });
        });
        document.getElementById('lang-toggle').addEventListener('click', () => this.toggleLang());
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());
        document.getElementById('export-btn').addEventListener('click', () => this.exportHistory());
        document.getElementById('import-btn').addEventListener('click', () => document.getElementById('import-file').click());
        document.getElementById('import-file').addEventListener('change', (e) => this.importHistory(e));
    },

    extractVideo: async function() {
        const url = document.getElementById('tiktok-url').value;
        const loading = document.getElementById('loading');
        const result = document.getElementById('result');

        loading.classList.remove('hidden');
        result.innerHTML = '';

        try {
            const apiUrl = this.proxyUrl || 'https://www.tikwm.com/api/?url=';
            const response = await fetch(`${apiUrl}${encodeURIComponent(url)}`);
            const data = await response.json();

            if (data.code !== 0) throw new Error('Failed to fetch');

            const video = data.data;
            this.saveToHistory(video);

            result.innerHTML = `
                <div class="video-card">
                    <img src="${video.cover}" width="100">
                    <p>${video.title}</p>
                    <a href="${video.play}" download>تحميل بدون علامة مائية</a>
                </div>
            `;
        } catch (e) {
            result.innerHTML = 'خطأ في التحميل';
        } finally {
            loading.classList.add('hidden');
        }
    },

    loadSettings: function() {
        this.proxyUrl = localStorage.getItem('proxyUrl') || '';
        document.getElementById('proxy-url').value = this.proxyUrl;
    },

    saveToHistory: function(video) {
        this.history.unshift({ ...video, date: new Date().toISOString() });
        localStorage.setItem('history', JSON.stringify(this.history));
        this.renderHistory();
    },

    loadHistory: function() {
        this.history = JSON.parse(localStorage.getItem('history') || '[]');
        this.renderHistory();
    },

    renderHistory: function() {
        const list = document.getElementById('history-list');
        list.innerHTML = this.history.map(v => `
            <div class="video-card">
                <p>${v.title}</p>
                <button onclick="window.open('${v.play}')">تحميل</button>
            </div>
        `).join('');
    },

    clearHistory: function() {
        localStorage.removeItem('history');
        this.history = [];
        this.renderHistory();
    },

    exportHistory: function() {
        const data = JSON.stringify(this.history);
        const blob = new Blob([data], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tiksave_backup.json';
        a.click();
    },

    importHistory: function(e) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            this.history = JSON.parse(e.target.result);
            localStorage.setItem('history', JSON.stringify(this.history));
            this.renderHistory();
        };
        reader.readAsText(file);
    },

    toggleLang: function() {
        this.lang = this.lang === 'ar' ? 'en' : 'ar';
        document.documentElement.lang = this.lang;
        document.documentElement.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
    }
};

app.init();
