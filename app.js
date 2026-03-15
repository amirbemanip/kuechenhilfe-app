document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('vocab-grid');
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const emptyState = document.getElementById('empty-state');
    const themeToggle = document.getElementById('theme-toggle');

    let currentFilter = 'all';
    let searchQuery = '';

    // Initialize Theme
    const initTheme = () => {
        const savedTheme = localStorage.getItem('theme');
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
            document.documentElement.setAttribute('data-theme', 'dark');
            updateThemeIcon(true);
        } else {
            document.documentElement.removeAttribute('data-theme');
            updateThemeIcon(false);
        }
    };

    const updateThemeIcon = (isDark) => {
        const icon = themeToggle.querySelector('i');
        if (isDark) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    };

    themeToggle.addEventListener('click', () => {
        const isDark = document.documentElement.hasAttribute('data-theme');
        if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            updateThemeIcon(false);
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            updateThemeIcon(true);
        }
    });

    initTheme();

    // Helper: build an Unsplash image URL from a search query
    const getImageUrl = (item) => {
        // Use the imageQuery field if available, otherwise derive from German word
        const query = item.imageQuery
            || item.german.replace(/^(der|die|das|den|dem)\s+/i, '').split(/[\/,]/)[0].trim();
        const encoded = encodeURIComponent(query);
        return `https://source.unsplash.com/400x300/?${encoded},food`;
    };

    // Render Function
    const renderCards = () => {
        grid.innerHTML = '';

        let filteredData = vocabData.filter(item => {
            const matchesFilter = currentFilter === 'all' || item.category === currentFilter;
            const matchesSearch = item.german.toLowerCase().includes(searchQuery) ||
                item.persian.includes(searchQuery);
            return matchesFilter && matchesSearch;
        });

        if (filteredData.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');

            filteredData.forEach(item => {
                const card = document.createElement('div');
                card.className = 'vocab-card';
                const imgUrl = getImageUrl(item);
                const safeGerman = item.german.replace(/'/g, "\\'");

                card.innerHTML = `
                    <div class="card-image-container" id="img-wrap-${item.id}">
                        <img
                            src="${imgUrl}"
                            alt="${item.german}"
                            loading="lazy"
                            onload="this.classList.add('loaded'); this.parentElement.classList.add('img-loaded');"
                            onerror="this.style.display='none'; this.parentElement.classList.add('img-loaded');"
                        >
                        <span class="emoji-fallback">${item.emoji}</span>
                    </div>
                    <div class="card-text">
                        <div class="german-word">${item.german}</div>
                        <div class="persian-word" dir="rtl">${item.persian}</div>
                        <button class="audio-btn" aria-label="Play pronunciation" onclick="speakText('${safeGerman}')">
                            <i class="fa-solid fa-volume-up"></i>
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            });
        }
    };

    // Filter Logic
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.getAttribute('data-filter');
            renderCards();
        });
    });

    // Search Logic
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderCards();
    });

    // Initial Render
    renderCards();
});

// Text-to-Speech Function
// Global function so it can be called from onclick attributes
window.speakText = (text) => {
    // Check if SpeechSynthesis is supported
    if ('speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        // Remove articles "der, die, das" for cleaner pronunciation if desired, 
        // but here it's better to read exactly what is written so they learn the article.
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'de-DE'; // German
        utterance.rate = 0.9;     // slightly slower for learners
        utterance.pitch = 1.0;

        // Try to find a high quality German voice if available
        const voices = window.speechSynthesis.getVoices();
        const germanVoices = voices.filter(v => v.lang.startsWith('de'));
        if (germanVoices.length > 0) {
            // Find premium Google/Apple voices if available
            const bestVoice = germanVoices.find(v => v.name.includes('Google') || v.name.includes('Premium')) || germanVoices[0];
            utterance.voice = bestVoice;
        }

        window.speechSynthesis.speak(utterance);
    } else {
        alert("متاسفانه مرورگر شما از قابلیت تلفظ صوتی پشتیبانی نمی‌کند.");
    }
};

// Ensure voices are loaded (Chrome idiosyncrasy)
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
    };
}
