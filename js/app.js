/**
 * Main Application Controller for Trika Stava SPA
 * Featuring Siddhanta Font, Pure Anvaya, and Kṣemarāja's Vivṛti Commentary
 */

class AppState {
  constructor() {
    this.textManager = window.textManager;
    let savedTextId = localStorage.getItem('trika_current_text') || 'stava_cintamani';
    const entry = this.textManager?.registry?.texts?.find(t => t.id === savedTextId);
    if (savedTextId === 'laghu_stava' || (entry && entry.status === 'coming_soon')) {
      savedTextId = 'stava_cintamani';
      localStorage.setItem('trika_current_text', 'stava_cintamani');
    }
    this.currentTextId = savedTextId;
    this.currentVerseOrder = parseInt(localStorage.getItem(`trika_last_verse_${this.currentTextId}`) || '1', 10);
    this.bookmarks = new Set(JSON.parse(localStorage.getItem(`trika_bookmarks_${this.currentTextId}`) || '[]'));
    // Default to Mokṣopāya-inspired light 'parchment' (सात्त्विक) theme
    let savedTheme = localStorage.getItem('trika_theme_v3') || localStorage.getItem('trika_theme_v2');
    if (!savedTheme || savedTheme === 'default' || savedTheme === 'vedic_parchment') {
      savedTheme = 'parchment';
    }
    this.theme = savedTheme;
    this.fontScale = parseFloat(localStorage.getItem('trika_font_scale') || '1.0');
    this.collapsedSections = JSON.parse(localStorage.getItem('trika_collapsed_sections') || '{}');
    this.mulaOnly = localStorage.getItem('trika_mula_only') === 'true';
    this.translationLang = localStorage.getItem('trika_trans_lang') === 'hi' ? 'hi' : 'en';
    this.activeTranslation = null;

    this.init();
  }

  async init() {
    // Apply theme
    this.applyTheme(this.theme);
    // Apply font scale
    this.applyFontScale(this.fontScale);

    // Check URL Hash for initial route
    this.readHashRoute();

    // Setup Event Listeners
    this.setupEventListeners();

    // Load current text data (loads .json directly)
    const text = await this.textManager.loadText(this.currentTextId);
    if (text) {
      this.render();
    } else if (this.textManager.corsError) {
      const contentArea = document.getElementById('verse-display-area');
      if (contentArea) {
        contentArea.innerHTML = `
          <div style="text-align:center; padding: 2.5rem 1rem; border: 1px solid var(--border-accent); border-radius: var(--radius-md); background: var(--bg-card); max-width: 600px; margin: 2rem auto;">
            <h3 class="sanskrit" style="color: var(--text-accent); margin-bottom: 0.75rem;">लोकल सर्वर आवश्यकम् (Local Server Required)</h3>
            <p style="font-size: 0.95rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 1rem;">
              ब्राउज़र सुरक्षा-नियमानुरोधेन <code>.json</code> सञ्चिकां पठितुं लोकल सर्वर आवश्यकः अस्ति।<br>
              कृपया टर्मिनल-मध्ये इदं चालयित्वा पृष्ठं पुनरुद्घाटयतु:
            </p>
            <div style="background: var(--bg-primary); padding: 0.6rem 1rem; border-radius: 6px; font-family: monospace; display: inline-block; margin-bottom: 1rem; border: 1px solid var(--border-subtle); color: var(--text-gold);">
              python3 -m http.server 8000
            </div>
            <p style="font-size: 0.88rem; color: var(--text-muted);">
              ततः ब्राउज़र-मध्ये <a href="http://localhost:8000" style="color: var(--text-accent);">http://localhost:8000</a> उद्घाटयतु।
            </p>
          </div>
        `;
      }
    }
  }

  savePreferences() {
    localStorage.setItem('trika_theme', this.theme);
    localStorage.setItem('trika_theme_v2', this.theme);
    localStorage.setItem('trika_theme_v3', this.theme);
    localStorage.setItem('trika_font_scale', this.fontScale.toString());
    localStorage.setItem('trika_current_text', this.currentTextId);
    localStorage.setItem(`trika_last_verse_${this.currentTextId}`, this.currentVerseOrder.toString());
    localStorage.setItem(`trika_bookmarks_${this.currentTextId}`, JSON.stringify(Array.from(this.bookmarks)));
    localStorage.setItem('trika_collapsed_sections', JSON.stringify(this.collapsedSections));
    localStorage.setItem('trika_mula_only', this.mulaOnly.toString());
    localStorage.setItem('trika_trans_lang', this.translationLang);
  }

  applyTheme(theme) {
    this.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const themeSelect = document.getElementById('select-theme');
    if (themeSelect) themeSelect.value = theme;
    this.savePreferences();
  }

  applyFontScale(scale) {
    this.fontScale = Math.max(0.75, Math.min(1.6, scale));
    document.documentElement.style.setProperty('--sloka-font-size', `${(2.1 * this.fontScale).toFixed(2)}rem`);
    document.documentElement.style.setProperty('--anvaya-font-size', `${(1.35 * this.fontScale).toFixed(2)}rem`);
    document.documentElement.style.setProperty('--vishayartha-font-size', `${(1.12 * this.fontScale).toFixed(2)}rem`);
    document.documentElement.style.setProperty('--avataranika-font-size', `${(1.08 * this.fontScale).toFixed(2)}rem`);
    document.documentElement.style.setProperty('--vivriti-font-size', `${(1.18 * this.fontScale).toFixed(2)}rem`);
    document.documentElement.style.setProperty('--translation-font-size', `${(1.02 * this.fontScale).toFixed(2)}rem`);
    this.savePreferences();
  }

  toggleMulaOnly() {
    this.mulaOnly = !this.mulaOnly;
    if (this.mulaOnly && this.activeTranslation && this.activeTranslation.section !== 'sloka') {
      this.activeTranslation = { section: 'sloka', paraIndex: 0 };
    }
    this.savePreferences();
    this.render();
    UI.showToast(this.mulaOnly ? "केवलं मूलस्तवः सक्रियः" : "सटीक-दर्शनं सक्रियम्");
  }

  readHashRoute() {
    const hash = window.location.hash.substring(1);
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const textId = params.get('text');
    const slokaNum = parseInt(params.get('sloka') || '1', 10);

    if (textId) {
      const entry = this.textManager?.registry?.texts?.find(t => t.id === textId);
      if (entry && entry.status === 'coming_soon') {
        UI.showToast(`ग्रन्थ "${entry.title}" शीघ्र ही उपलब्ध होगा!`);
        this.updateHashRoute();
      } else if (this.textManager.setText(textId)) {
        this.currentTextId = textId;
        this.bookmarks = new Set(JSON.parse(localStorage.getItem(`trika_bookmarks_${this.currentTextId}`) || '[]'));
      }
    }
    if (!isNaN(slokaNum) && slokaNum >= 1 && slokaNum <= this.textManager.getTotalVerses()) {
      this.currentVerseOrder = slokaNum;
    }
  }

  updateHashRoute() {
    window.location.hash = `#text=${encodeURIComponent(this.currentTextId)}&sloka=${this.currentVerseOrder}`;
  }

  goToVerse(order) {
    const total = this.textManager.getTotalVerses();
    if (order < 1) order = 1;
    if (order > total) order = total;

    this.currentVerseOrder = order;
    if (this.activeTranslation) {
      this.activeTranslation = { ...this.activeTranslation, paraIndex: 0 };
    }
    this.savePreferences();
    this.updateHashRoute();
    this.render();

    // Scroll smoothly to target verse
    if (this.mulaOnly) {
      const targetBlock = document.getElementById(`mula-verse-${order}`);
      if (targetBlock) {
        targetBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      const card = document.getElementById('current-sloka-card');
      if (card && window.scrollY > 200) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  nextVerse() {
    this.goToVerse(this.currentVerseOrder + 1);
  }

  prevVerse() {
    this.goToVerse(this.currentVerseOrder - 1);
  }

  toggleBookmark(verseOrder = this.currentVerseOrder) {
    if (this.bookmarks.has(verseOrder)) {
      this.bookmarks.delete(verseOrder);
      UI.showToast(`श्लोक ${verseOrder} बुकमार्क से हटाया गया`);
    } else {
      this.bookmarks.add(verseOrder);
      UI.showToast(`श्लोक ${verseOrder} बुकमार्क में जोड़ा गया ★`);
    }
    this.savePreferences();
    this.render();
  }

  async switchText(textId) {
    const entry = this.textManager?.registry?.texts?.find(t => t.id === textId);
    if (entry && entry.status === 'coming_soon') {
      UI.showToast(`ग्रन्थ "${entry.title}" शीघ्र ही उपलब्ध होगा!`);
      const selectorEl = document.getElementById('text-selector');
      if (selectorEl) selectorEl.value = this.currentTextId;
      return;
    }
    const loaded = await this.textManager.loadText(textId);
    if (loaded) {
      this.currentTextId = textId;
      this.currentVerseOrder = parseInt(localStorage.getItem(`trika_last_verse_${this.currentTextId}`) || '1', 10);
      this.bookmarks = new Set(JSON.parse(localStorage.getItem(`trika_bookmarks_${this.currentTextId}`) || '[]'));
      this.savePreferences();
      this.updateHashRoute();
      this.render();
      UI.showToast(`ग्रन्थ परिवर्तित: ${this.textManager.getCurrentText().title}`);
    } else {
      UI.showToast(`ग्रन्थ "${textId}" शीघ्र ही उपलब्ध होगा!`);
      const selectorEl = document.getElementById('text-selector');
      if (selectorEl) selectorEl.value = this.currentTextId;
    }
  }

  render() {
    const text = this.textManager.getCurrentText();
    if (!text) return;

    // Render header title & selector
    const selectorEl = document.getElementById('text-selector');
    if (selectorEl && selectorEl.value !== this.currentTextId) {
      selectorEl.value = this.currentTextId;
    }

    // Update Mūla Stava Only Toggle Button
    const mulaBtn = document.getElementById('btn-toggle-mula');
    if (mulaBtn) {
      mulaBtn.classList.toggle('active', this.mulaOnly);
      mulaBtn.setAttribute('aria-pressed', this.mulaOnly ? 'true' : 'false');
    }

    // Render Text Info Banner
    const metaContainer = document.getElementById('text-meta-container');
    if (metaContainer) {
      metaContainer.innerHTML = UI.renderTextMeta(text);
    }

    // Render Navigation & Progress Bar
    const total = this.textManager.getTotalVerses();
    const percent = total > 0 ? Math.round((this.currentVerseOrder / total) * 100) : 0;

    const jumpInput = document.getElementById('nav-jump-input');
    if (jumpInput) {
      jumpInput.value = this.currentVerseOrder;
      jumpInput.max = total;
    }

    const progressText = document.getElementById('nav-progress-text');
    if (progressText) {
      const currentDev = UI.toDevanagariDigits(this.currentVerseOrder);
      const totalDev = UI.toDevanagariDigits(total);
      progressText.textContent = `श्लोक ${currentDev} / ${totalDev} (${percent}%)`;
    }

    const progressBar = document.getElementById('nav-progress-fill');
    if (progressBar) {
      progressBar.style.width = `${percent}%`;
    }

    const contentArea = document.getElementById('verse-display-area');
    if (!contentArea) return;

    if (this.mulaOnly) {
      contentArea.innerHTML = UI.renderMulaStavaView(text, this.activeTranslation, this.currentVerseOrder);
      this.renderTranslationPanel();

      const btnCopyAll = document.getElementById('btn-copy-mula-all');
      if (btnCopyAll) {
        btnCopyAll.onclick = () => {
          const allText = (text.verses || [])
            .map(v => UI.formatDevanagari(v.sloka))
            .join('\n\n');
          UI.copyToClipboard(allText, "सम्पूर्णः मूलस्तवः प्रतिलिपि कृतः");
        };
      }

      const btnExitMula = document.getElementById('btn-exit-mula');
      if (btnExitMula) {
        btnExitMula.onclick = () => this.toggleMulaOnly();
      }
      return;
    }

    // Render Current Verse: Shloka + ONLY Anvaya and Vivriti
    const verse = this.textManager.getVerse(this.currentVerseOrder);
    if (!verse) return;

    const isBookmarked = this.bookmarks.has(verse.order);

    const isCommentaryCollapsed = Boolean(
      this.collapsedSections['vivriti'] !== undefined 
        ? this.collapsedSections['vivriti'] 
        : this.collapsedSections['avataranika']
    );

    const isVishayarthaCollapsed = this.collapsedSections['vishayartha'] !== undefined 
      ? Boolean(this.collapsedSections['vishayartha']) 
      : true;

    contentArea.innerHTML = `
      ${UI.renderSlokaCard(verse, isBookmarked, isCommentaryCollapsed, isVishayarthaCollapsed, this.activeTranslation)}
      ${UI.renderAnvayaCard(verse, this.collapsedSections['anvaya'], this.activeTranslation)}
      ${UI.renderVivritiCard(verse, isCommentaryCollapsed, this.activeTranslation)}
    `;

    this.renderTranslationPanel();

    // Reattach inner card button events
    const btnBookmark = document.getElementById('btn-toggle-bookmark');
    if (btnBookmark) {
      btnBookmark.onclick = () => this.toggleBookmark();
    }

    const btnCopy = document.getElementById('btn-copy-sloka');
    if (btnCopy) {
      btnCopy.onclick = () => UI.copyToClipboard(UI.formatDevanagari(verse.sloka), "श्लोकः प्रतिलिपि कृतः (Shloka copied)");
    }

    const btnCopyAnvaya = document.getElementById('btn-copy-anvaya');
    if (btnCopyAnvaya) {
      btnCopyAnvaya.onclick = (e) => UI.copyAnvaya(e);
    }

    const btnCopyVivriti = document.getElementById('btn-copy-vivriti');
    if (btnCopyVivriti) {
      btnCopyVivriti.onclick = (e) => UI.copyVivriti(e);
    }

    const btnPrev = document.getElementById('btn-prev-sloka');
    if (btnPrev) {
      btnPrev.onclick = () => this.prevVerse();
    }

    const btnNext = document.getElementById('btn-next-sloka');
    if (btnNext) {
      btnNext.onclick = () => this.nextVerse();
    }
  }

  openTranslation(section, paraIndex = 0) {
    const verse = this.textManager.getVerse(this.currentVerseOrder);
    if (!verse) return;

    const resolvedSection = verse[section] ? section : 'sloka';
    this.activeTranslation = { section: resolvedSection, paraIndex };
    this.updateSourceHighlights();
    this.renderTranslationPanel();
  }

  setTranslationLang(lang) {
    const next = lang === 'hi' ? 'hi' : 'en';
    if (this.translationLang === next) return;
    this.translationLang = next;
    this.savePreferences();
    this.renderTranslationPanel();
  }

  toggleTranslationLang() {
    this.setTranslationLang(this.translationLang === 'hi' ? 'en' : 'hi');
  }

  closeTranslation() {
    this.activeTranslation = null;
    this.updateSourceHighlights();
    this.renderTranslationPanel();
  }

  updateSourceHighlights() {
    document.querySelectorAll('.translatable-text.active-source-text').forEach(el => {
      el.classList.remove('active-source-text');
    });
    if (!this.activeTranslation) return;
    if (this.mulaOnly) {
      const el = document.getElementById(`mula-verse-${this.currentVerseOrder}`);
      if (el) el.classList.add('active-source-text');
      return;
    }
    const { section, paraIndex } = this.activeTranslation;
    if (section === 'vivriti') {
      const el = document.querySelector(`.translatable-text[data-trans-section="vivriti"][data-para-index="${paraIndex}"]`);
      if (el) el.classList.add('active-source-text');
    } else {
      const el = document.querySelector(`.translatable-text[data-trans-section="${section}"]`);
      if (el) el.classList.add('active-source-text');
    }
  }

  renderTranslationPanel() {
    const mainEl = document.getElementById('main-content');
    const panelEl = document.getElementById('translation-panel');
    const backdropEl = document.getElementById('translation-backdrop');
    if (!mainEl || !panelEl) return;

    const verse = this.textManager.getVerse(this.currentVerseOrder);
    if (!this.activeTranslation || !verse) {
      mainEl.classList.remove('translation-open');
      panelEl.setAttribute('aria-hidden', 'true');
      panelEl.innerHTML = '';
      if (backdropEl) backdropEl.classList.remove('open');
      return;
    }

    // Fallback to sloka if active section is empty on this verse (e.g. missing avataranika)
    if (!verse[this.activeTranslation.section]) {
      this.activeTranslation = { section: 'sloka', paraIndex: 0 };
      this.updateSourceHighlights();
    }

    mainEl.classList.add('translation-open');
    panelEl.setAttribute('aria-hidden', 'false');
    panelEl.innerHTML = UI.renderTranslationPanel(verse, this.activeTranslation, this.translationLang);
    if (backdropEl) backdropEl.classList.add('open');

    const panelBody = panelEl.querySelector('#translation-panel-body');
    if (panelBody) {
      panelBody.scrollTop = 0;
    }
  }

  setupEventListeners() {
    // Text Selector
    const textSelect = document.getElementById('text-selector');
    if (textSelect) {
      textSelect.onchange = (e) => this.switchText(e.target.value);
    }

    // Jump Input Enter Key
    const jumpInput = document.getElementById('nav-jump-input');
    if (jumpInput) {
      jumpInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          const val = parseInt(jumpInput.value, 10);
          if (!isNaN(val)) this.goToVerse(val);
        }
      };
    }

    const jumpBtn = document.getElementById('nav-jump-btn');
    if (jumpBtn) {
      jumpBtn.onclick = () => {
        const val = parseInt(jumpInput.value, 10);
        if (!isNaN(val)) this.goToVerse(val);
      };
    }

    // Mūla Stava Only Toggle
    const btnToggleMula = document.getElementById('btn-toggle-mula');
    if (btnToggleMula) {
      btnToggleMula.onclick = () => this.toggleMulaOnly();
    }

    // Font Controls
    const btnFontMinus = document.getElementById('btn-font-minus');
    if (btnFontMinus) {
      btnFontMinus.onclick = () => this.applyFontScale(this.fontScale - 0.1);
    }
    const btnFontPlus = document.getElementById('btn-font-plus');
    if (btnFontPlus) {
      btnFontPlus.onclick = () => this.applyFontScale(this.fontScale + 0.1);
    }

    // Theme Selector
    const themeSelect = document.getElementById('select-theme');
    if (themeSelect) {
      themeSelect.onchange = (e) => this.applyTheme(e.target.value);
    }

    // Table of Contents Modal
    const btnToc = document.getElementById('btn-open-toc');
    if (btnToc) {
      btnToc.onclick = () => this.openTocModal();
    }

    // Bookmarks Modal
    const btnBookmarksList = document.getElementById('btn-open-bookmarks');
    if (btnBookmarksList) {
      btnBookmarksList.onclick = () => this.openBookmarksModal();
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
        case 'j':
        case 'J':
          this.prevVerse();
          break;
        case 'ArrowRight':
        case 'k':
        case 'K':
          this.nextVerse();
          break;
        case 'Home':
          this.goToVerse(1);
          break;
        case 'End':
          this.goToVerse(this.textManager.getTotalVerses());
          break;
        case 'm':
        case 'M':
          this.toggleMulaOnly();
          break;
        case 'b':
        case 'B':
          this.toggleBookmark();
          break;
        case 't':
        case 'T':
          this.openTocModal();
          break;
        case 'Escape': {
          const openModal = document.querySelector('.modal-overlay.open');
          if (openModal) {
            this.closeAllModals();
          } else if (this.activeTranslation) {
            this.closeTranslation();
          }
          break;
        }
      }
    });

    // Click any Sanskrit text section to open/update right-hand English translation panel
    const verseArea = document.getElementById('verse-display-area');
    if (verseArea) {
      const handleActivateText = (target) => {
        const section = target.dataset.transSection;
        if (!section) return;
        const verseOrderAttr = target.dataset.verseOrder;
        if (verseOrderAttr) {
          const parsedOrder = parseInt(verseOrderAttr, 10);
          if (!isNaN(parsedOrder) && parsedOrder !== this.currentVerseOrder) {
            this.currentVerseOrder = parsedOrder;
            this.savePreferences();
            this.updateHashRoute();
          }
        }
        const paraIndex = parseInt(target.dataset.paraIndex || '0', 10);
        this.openTranslation(section, isNaN(paraIndex) ? 0 : paraIndex);
      };

      verseArea.addEventListener('click', (e) => {
        if (e.target.closest('button, a')) return;
        const sel = window.getSelection();
        if (sel && sel.toString().trim().length > 0) return;
        const target = e.target.closest('.translatable-text');
        if (target) handleActivateText(target);
      });

      verseArea.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const target = e.target.closest('.translatable-text');
        if (!target) return;
        e.preventDefault();
        handleActivateText(target);
      });
    }

    // Right translation panel interactions
    const panelEl = document.getElementById('translation-panel');
    if (panelEl) {
      panelEl.addEventListener('click', (e) => {
        if (e.target.closest('#btn-close-translation')) {
          this.closeTranslation();
          return;
        }
        const langBtn = e.target.closest('[data-trans-lang]');
        if (langBtn) {
          this.setTranslationLang(langBtn.dataset.transLang);
          return;
        }
        if (e.target.closest('#btn-copy-translation')) {
          const verse = this.textManager.getVerse(this.currentVerseOrder);
          const sec = this.activeTranslation ? this.activeTranslation.section : 'sloka';
          const paraIdx = this.activeTranslation ? (this.activeTranslation.paraIndex || 0) : 0;
          const text = UI.getTranslationPlainText(verse, sec, paraIdx, this.translationLang);
          if (text) {
            UI.copyToClipboard(text, this.translationLang === 'hi' ? 'हिन्दी अनुवाद कॉपी किया गया' : 'English translation copied');
          } else {
            UI.showToast(this.translationLang === 'hi' ? 'कॉपी करने हेतु अनुवाद उपलब्ध नहीं है' : 'No translation available to copy');
          }
          return;
        }
      });
    }

    const backdropEl = document.getElementById('translation-backdrop');
    if (backdropEl) {
      backdropEl.addEventListener('click', () => this.closeTranslation());
    }

    // Hash change event (Back/Forward browser buttons)
    window.addEventListener('hashchange', () => {
      this.readHashRoute();
      this.render();
    });
  }

  openTocModal(filterQuery = '') {
    const modal = document.getElementById('toc-modal');
    if (!modal) return;

    const listContainer = document.getElementById('toc-grid-container');

    const renderGrid = (query) => {
      const verses = this.textManager.searchVerses(query);
      if (verses.length === 0) {
        listContainer.innerHTML = '<div style="text-align:center; padding:2rem; color:var(--text-muted);">कोऽपि श्लोकः न प्राप्तः (No verses found)</div>';
        return;
      }

      listContainer.innerHTML = verses.map(v => {
        const isActive = v.order === this.currentVerseOrder;
        const isBookmarked = this.bookmarks.has(v.order);
        const firstLine = v.first_line || v.sloka.split('\n')[0];
        return `
          <button class="grid-sloka-item ${isActive ? 'active' : ''} ${isBookmarked ? 'bookmarked' : ''}" 
                  onclick="appState.goToVerse(${v.order}); appState.closeAllModals();"
                  title="श्लोक ${v.number} : ${UI.escapeHTML(firstLine)}">
            ${v.number}
          </button>
        `;
      }).join('');
    };

    renderGrid(filterQuery);

    const searchInput = document.getElementById('toc-search-input');
    if (searchInput) {
      searchInput.value = filterQuery;
      searchInput.oninput = (e) => renderGrid(e.target.value);
    }

    modal.classList.add('open');
  }

  openBookmarksModal() {
    const modal = document.getElementById('bookmarks-modal');
    if (!modal) return;

    const listContainer = document.getElementById('bookmarks-list-container');
    const bookmarkArray = Array.from(this.bookmarks).sort((a, b) => a - b);

    if (bookmarkArray.length === 0) {
      listContainer.innerHTML = `
        <div style="text-align:center; padding:2rem; color:var(--text-muted);">
          अद्यापि कोऽपि श्लोकः न बुकमार्कितः।<br>
          (No bookmarked verses yet. Click the ☆ icon on any sloka to save it.)
        </div>
      `;
    } else {
      listContainer.innerHTML = bookmarkArray.map(order => {
        const verse = this.textManager.getVerse(order);
        if (!verse) return '';
        const firstLine = verse.first_line || verse.sloka.split('\n')[0];
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.75rem 1rem; border-bottom:1px solid var(--border-subtle); background:var(--bg-secondary); border-radius:var(--radius-sm); margin-bottom:0.5rem;">
            <div>
              <strong class="sanskrit" style="color:var(--text-gold); font-size:1.1rem;">श्लोक ${verse.number}</strong>
              <div class="sanskrit" style="font-size:0.95rem; color:var(--text-primary); margin-top:0.2rem;">
                ${UI.escapeHTML(firstLine)}
              </div>
            </div>
            <div style="display:flex; gap:0.4rem;">
              <button class="icon-btn" onclick="appState.goToVerse(${order}); appState.closeAllModals();" title="श्लोक देखें">
                ➜
              </button>
              <button class="icon-btn" onclick="appState.toggleBookmark(${order}); appState.openBookmarksModal();" title="हटाएँ">
                ✕
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    modal.classList.add('open');
  }

  closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
  }
}

// Export and instantiate on DOM load
window.AppState = AppState;
document.addEventListener('DOMContentLoaded', () => {
  window.appState = new AppState();
});
