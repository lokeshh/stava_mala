/**
 * UI Components & View Renderers for Trika Stava SPA
 * Featuring Siddhanta Font, Pure Anvaya, and Kṣemarāja's Vivṛti Commentary
 */

const UI = {
  /**
   * Format Devanagari text with clean standard spacing and punctuation
   */
  formatDevanagari(text) {
    if (!text) return '';

    let t = text;
    t = t.replace(/[ \t]+/gu, ' ');
    t = t.replace(/[ \t]+([—–-])(\n|$)/gmu, '$1$2');
    t = t.replace(/[ \t]+([,;:?!])/gu, '$1');
    t = t.replace(/([,;:?!])(?![ \t\n]|$)/gu, '$1 ');
    t = t.replace(/([,;:?!])[ \t]+/gu, '$1 ');

    // Remove space before dandas (॥ and ।)
    t = t.replace(/[ \t\u00A0]+(॥|।।|[।])/gu, '$1');

    // Remove spaces inside double dandas ॥ ५३ ॥ -> ॥५३॥
    t = t.replace(/(॥|।।)[ \t\u00A0]*([०-९\d\s()]+?)[ \t\u00A0]*(॥|।।)/gu, (match, d1, inner, d2) => {
      const cleanInner = inner.replace(/[\s\u00A0]+/g, '');
      return `${d1}${cleanInner}${d2}`;
    });

    t = t.replace(/([।])[ \t\u00A0]+/gu, '$1 ');
    t = t.replace(/(॥|।।)[ \t\u00A0]+/gu, '$1 ');

    t = t.replace(/[ \t]+$/gmu, '');
    t = t.replace(/^[ \t]+/gmu, '');
    t = t.replace(/ {2,}/g, ' ');
    return t.trim();
  },

  /**
   * Escape HTML utility
   */
  escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Convert Arabic digits (0-9) to Devanagari numerals (०-९)
   */
  toDevanagariDigits(num) {
    if (num === null || num === undefined) return '';
    return String(num).replace(/\d/g, d => '०१२३४५६७८९'[d]);
  },

  /**
   * Syllable-aware Devanagari hyphenator for Sanskrit compounds.
   * Inserts soft hyphens (&shy; / \u00AD) at phonetic akṣara boundaries.
   * When lines wrap, browsers break at these soft hyphens and display a '-' character,
   * while remaining completely invisible when fitting on a single line.
   */
  hyphenateDevanagariWord(word) {
    if (!word || word.length < 12) return word;
    // Match Devanagari syllables: independent vowels, consonants with conjuncts/virama/matras, avagraha, modifiers
    const aksaraRegex = /(?:[\u0904-\u0914\u0960\u0961\u093D]|(?:[\u0915-\u0939\u0958-\u095F]\u093C?\u094D)*[\u0915-\u0939\u0958-\u095F]\u093C?(?:[\u093E-\u094C\u0962\u0963]|\u094D)?)(?:[\u0901-\u0903])?/gu;
    const aksaras = word.match(aksaraRegex);
    if (!aksaras || aksaras.length <= 3) return word;

    let result = '';
    for (let i = 0; i < aksaras.length; i++) {
      result += aksaras[i];
      // 1. Keep at least 2 aksaras before first hyphen
      if (i < 1) continue;
      // 2. Keep at least 2 aksaras after last hyphen
      if (i >= aksaras.length - 2) continue;
      // 3. Do not break before a pure halanta coda (e.g. next aksara is 'म्' or 'त्' ending with virama)
      if (i + 1 < aksaras.length && aksaras[i + 1].endsWith('\u094D')) continue;
      // 4. Do not break before an avagraha 'ऽ'
      if (i + 1 < aksaras.length && aksaras[i + 1] === 'ऽ') continue;
      // 5. Do not break after an avagraha 'ऽ'
      if (aksaras[i] === 'ऽ') continue;

      result += '\u00AD';
    }

    // Safety: ensure any leading or trailing characters not captured by aksaraRegex (e.g. danda, digits, punctuation) are preserved
    const firstAksara = aksaras[0];
    const prefixIdx = word.indexOf(firstAksara);
    const prefix = prefixIdx > 0 ? word.slice(0, prefixIdx) : '';
    const matchedLen = prefix.length + aksaras.join('').length;
    const suffix = matchedLen < word.length ? word.slice(matchedLen) : '';

    return prefix + result + suffix;
  },

  /**
   * Add soft hyphens to all long Sanskrit words (length >= 12) in HTML or plain text.
   * Only matches Devanagari word characters (\u0900-\u0963, \u0971-\u097F),
   * explicitly excluding dandas (\u0964, \u0965), digits (\u0966-\u096F), and punctuation.
   */
  addSoftHyphens(str) {
    if (!str) return '';
    return str.replace(/[\u0900-\u0963\u0971-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF]{12,}/gu, (match) => {
      const cleanMatch = match.replace(/\u00AD/gu, '');
      return UI.hyphenateDevanagariWord(cleanMatch);
    });
  },

  /**
   * Format commentary / prose text with clean standard spacing and bold pratīka
   * Words quoted directly from the root verse are highlighted using <strong class="pratika-bold">.
   */
  formatCommentaryHTML(text, verse = null) {
    if (!text) return '';
    // 1. Format clean Devanagari spacing
    let t = UI.formatDevanagari(text);

    // 2. Escape HTML entities
    t = UI.escapeHTML(t);

    // 2.5 Support explicit pratīka markings directly in the text:
    // <pr>word</pr>, <strong>word</strong>, <b>word</b>, or **word** (with optional trailing hyphen)
    const explicitRegex = /(?:\*\*|&lt;pr(?:\s+[^>]*)?&gt;|&lt;strong(?:\s+class="[^"]*")?&gt;|&lt;b&gt;|<pr>|<strong>|<b>)([\s\S]+?)(?:\*\*|&lt;\/pr&gt;|&lt;\/strong&gt;|&lt;\/b&gt;|<\/pr>|<\/strong>|<\/b>)([,;:?!]?)[ \t\r\f\v]*(?:(?<![-—–])[-—–](?![-—–])[ \t\r\f\v]*)?/gu;
    t = t.replace(explicitRegex, (match, word, punct) => {
      const cleanWord = word.trim();
      const after = punct ? `${punct} ` : ' ';
      return `<strong class="pratika-bold">${cleanWord}</strong>${after}`;
    });

    // 2.6 Support explicit "pratikas" array defined on the verse object in JSON (if present)
    if (verse && Array.isArray(verse.pratikas) && verse.pratikas.length > 0) {
      const sorted = [...verse.pratikas].filter(Boolean).map(p => p.trim()).sort((a, b) => b.length - a.length);
      for (const pratika of sorted) {
        if (!pratika) continue;
        const escaped = pratika.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pRegex = new RegExp(`(?<![<\\/\\w])(${escaped})([,;:?!]?)[ \\t\\r\\f\\v]*(?:(?<![-—–])[-—–](?![-—–])[ \\t\\r\\f\\v]*)?`, 'gu');
        t = t.replace(pRegex, (m, word, punct) => {
          const after = punct ? `${punct} ` : ' ';
          return `<strong class="pratika-bold">${word}</strong>${after}`;
        });
      }
    }

    // 2.7 Support <q>...</q> quotation tags for quoted verses/passages
    const quoteRegex = /(?:&lt;|<)q(?:\s+[^>]*)?(?:&gt;|>)([\s\S]*?)(?:&lt;|<)\/q\s*(?:&gt;|>)/gi;
    t = t.replace(quoteRegex, (match, inner) => {
      return `<span class="commentary-quote">${inner.trim()}</span>`;
    });

    // 3. Clean trailing line whitespace and convert newlines to <br>
    t = t.replace(/[ \t]+$/gmu, '');
    t = t.replace(/\n/g, '<br>');
    t = t.replace(/&lt;br\s*\/?&gt;/gi, '<br>');

    t = t.replace(/ {2,}/g, ' ');

    return UI.addSoftHyphens(t.trim());
  },

  /**
   * Format Anvaya (prose word order) text cleanly with standard Devanagari spacing and soft hyphens.
   * Pure prose order without any pratīka highlighting.
   */
  formatAnvayaHTML(text) {
    if (!text) return '';
    // 1. Format clean Devanagari spacing
    let t = UI.formatDevanagari(text);

    // 2. Escape HTML entities
    t = UI.escapeHTML(t);

    // 3. Strip any manual pratika or bold markup if present
    t = t.replace(/<\/?(?:pr|strong|b)(?:\s+[^>]*)?>/gi, '').replace(/\*\*/g, '');

    // 3.5 Support <q>...</q> quotation tags if present
    const quoteRegex = /(?:&lt;|<)q(?:\s+[^>]*)?(?:&gt;|>)([\s\S]*?)(?:&lt;|<)\/q\s*(?:&gt;|>)/gi;
    t = t.replace(quoteRegex, (match, inner) => {
      return `<span class="commentary-quote">${inner.trim()}</span>`;
    });

    // 4. Convert newlines to <br> and restore any escaped <br> tags
    t = t.replace(/\n/g, '<br>');
    t = t.replace(/&lt;br\s*\/?&gt;/gi, '<br>');

    t = t.replace(/[ \t]+$/gmu, '');
    t = t.replace(/ {2,}/g, ' ');

    // 5. Syllable-aware soft hyphenation for clean line breaks
    return UI.addSoftHyphens(t.trim());
  },

  /**
   * Copy text to clipboard with notification
   */
  copyToClipboard(text, message = "प्रतिलिपि कृता (Copied to clipboard!)") {
    const clean = (text || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(?:pr|strong|b|q|span)(?:\s+[^>]*)?>/gi, '')
      .replace(/\*\*/g, '')
      .replace(/\u00AD/gu, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(clean).then(() => {
        UI.showToast(message);
      }).catch(() => {
        UI.fallbackCopy(clean, message);
      });
    } else {
      UI.fallbackCopy(clean, message);
    }
  },

  fallbackCopy(text, message) {
    const clean = (text || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(?:pr|strong|b|q|span)(?:\s+[^>]*)?>/gi, '')
      .replace(/\*\*/g, '')
      .replace(/\u00AD/gu, '');
    const ta = document.createElement("textarea");
    ta.value = clean;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      UI.showToast(message);
    } catch (err) {
      UI.showToast("प्रतिलिपि असमर्था (Failed to copy)");
    }
    document.body.removeChild(ta);
  },

  copyVivriti(event) {
    if (event) {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (typeof event.stopPropagation === 'function') event.stopPropagation();
    }
    const app = window.appState;
    if (!app || !app.textManager) return;
    const verse = app.textManager.getVerse(app.currentVerseOrder);
    if (verse && verse.vivriti) {
      const formatted = UI.formatDevanagari(verse.vivriti);
      UI.copyToClipboard(formatted, "विवृतिः प्रतिलिपि कृता");
    }
  },

  copyAnvaya(event) {
    if (event) {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (typeof event.stopPropagation === 'function') event.stopPropagation();
    }
    const app = window.appState;
    if (!app || !app.textManager) return;
    const verse = app.textManager.getVerse(app.currentVerseOrder);
    if (verse && verse.anvaya) {
      const formatted = UI.formatDevanagari(verse.anvaya);
      UI.copyToClipboard(formatted, "अन्वयः प्रतिलिपि कृतः");
    }
  },

  /**
   * Show toast notification
   */
  showToast(msg) {
    let toast = document.getElementById("app-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "app-toast";
      toast.className = "toast-notice";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  },

  /**
   * Render Minimal Text Header
   */
  renderTextMeta(text) {
    const author = text.author || '';
    const total = UI.toDevanagariDigits(text.total_verses || 121);
    return `
      <div class="text-meta-minimal">
        <h1 class="text-title-minimal sanskrit">${UI.escapeHTML(text.title)}</h1>
        <div class="text-meta-details sanskrit">
          <span>${UI.escapeHTML(author)}</span>
          <span class="meta-sep">•</span>
          <span>${total} श्लोकाः</span>
        </div>
      </div>
    `;
  },

  /**
   * Format a single line of Mūla Sloka for HTML presentation.
   * Renders pāda-ending marks (।, -, and ॥१॥, ॥२॥, etc.)
   * with a different color and twice as short (font-size: 0.5em) without altering spaces.
   */
  formatSlokaLineHTML(line) {
    if (!line) return '';

    // Match trailing pāda punctuation: e.g. '॥१॥', '॥५६॥', '॥', '।', or '-' / '—' / '–'
    const endRegex = /((?:(?:॥|।।)[^॥।।\r\n]*?(?:॥|।।)|[।॥]|[-—–]))$/u;
    const endMatch = line.match(endRegex);

    let textBefore = line;
    let endPuncHTML = '';

    if (endMatch) {
      textBefore = line.substring(0, endMatch.index);
      const punc = endMatch[1];
      const isHyphen = /^[-—–]$/u.test(punc);
      const puncClass = isHyphen ? 'sloka-punc sloka-punc-hyphen' : 'sloka-punc';
      endPuncHTML = `<span class="${puncClass}">${UI.escapeHTML(punc)}</span>`;
    }

    // Mid-line single danda (if two padas are placed on a single line)
    const midDandaRegex = /([।])([ \t\r\f\v\u00A0]+|$)/gu;
    textBefore = textBefore.replace(midDandaRegex, '<span class="sloka-punc">$1</span>$2');

    // Escape HTML and add soft hyphens to text portions without breaking any span tags
    if (textBefore.includes('<span class="sloka-punc">')) {
      const parts = textBefore.split(/(<span class="sloka-punc">.*?<\/span>)/gu);
      textBefore = parts.map(part => {
        if (part.startsWith('<span class="sloka-punc">')) return part;
        return UI.addSoftHyphens(UI.escapeHTML(part));
      }).join('');
    } else {
      textBefore = UI.addSoftHyphens(UI.escapeHTML(textBefore));
    }

    return textBefore + endPuncHTML;
  },

  /**
   * Render Main Sloka Display Card (with optional Avataraṇikā)
   */
  renderSlokaCard(verse, isBookmarked, isCommentaryCollapsed = false, isVishayarthaCollapsed = true, activeTranslation = null) {
    const slokaFormatted = UI.formatDevanagari(verse.sloka);
    const lines = slokaFormatted.split('\n');
    const avataranikaFormatted = verse.avataranika ? UI.formatCommentaryHTML(verse.avataranika, verse) : '';
    const vishayarthaFormatted = verse.vishayartha_sangraha ? UI.formatCommentaryHTML(verse.vishayartha_sangraha, verse) : '';
    const totalVerses = UI.toDevanagariDigits(window.textManager ? window.textManager.getTotalVerses() : 121);
    const activeSec = activeTranslation ? activeTranslation.section : null;

    return `
      <article class="sloka-display-card" id="current-sloka-card">
        <div class="sloka-header-row">
          <div class="sloka-num-badge sanskrit">श्लोकसङ्ख्या ${verse.number} / ${totalVerses}</div>
          <div class="sloka-card-actions">
            <button class="icon-btn ${isBookmarked ? 'active' : ''}" id="btn-toggle-bookmark" title="बुकमार्क करें (Bookmark [B])" aria-label="Bookmark">
              ${isBookmarked ? '★' : '☆'}
            </button>
            <button class="icon-btn" id="btn-copy-sloka" title="श्लोक प्रतिलिपि करें (Copy Shloka)" aria-label="Copy">
              ⎘
            </button>
          </div>
        </div>

        ${vishayarthaFormatted ? `
          <div class="vishayartha-wrap ${isVishayarthaCollapsed ? 'collapsed' : ''}" data-section="vishayartha">
            <div class="vishayartha-header" onclick="UI.toggleCard(this)" title="विषयार्थसंग्रहः विस्तारयतु / सङ्कोचयतु">
              <div class="vishayartha-header-left">
                <span class="vishayartha-tag sanskrit">विषयार्थसंग्रहः</span>
              </div>
              <span class="card-toggle-icon">▼</span>
            </div>
            <div class="vishayartha-text sanskrit translatable-text ${activeSec === 'vishayartha_sangraha' ? 'active-source-text' : ''}" data-trans-section="vishayartha_sangraha" tabindex="0" title="Click for English translation">${vishayarthaFormatted}</div>
          </div>
        ` : ''}

        ${avataranikaFormatted ? `
          <div class="avataranika-wrap ${isCommentaryCollapsed ? 'collapsed' : ''}" data-section="vivriti">
            <div class="avataranika-header" onclick="UI.toggleCard(this)" title="विस्तारयतु / सङ्कोचयतु">
              <div class="avataranika-header-left">
                <span class="avataranika-tag sanskrit">अवतरणिका</span>
              </div>
              <span class="card-toggle-icon">▼</span>
            </div>
            <div class="avataranika-text sanskrit translatable-text ${activeSec === 'avataranika' ? 'active-source-text' : ''}" data-trans-section="avataranika" tabindex="0" title="Click for English translation">${avataranikaFormatted}</div>
          </div>
        ` : ''}

        <div class="sloka-text-box translatable-text ${activeSec === 'sloka' ? 'active-source-text' : ''}" data-trans-section="sloka" tabindex="0" title="Click for English translation">
          ${lines.map(l => `<div class="sloka-line sanskrit">${UI.formatSlokaLineHTML(l)}</div>`).join('')}
        </div>

        <div class="sloka-nav-arrows">
          <button class="nav-arrow-btn" id="btn-prev-sloka" ${verse.order <= 1 ? 'disabled' : ''}>
            <span>← पूर्व श्लोक</span>
            <span class="key-hint">Left</span>
          </button>
          <button class="nav-arrow-btn" id="btn-next-sloka" ${verse.order >= (window.textManager ? window.textManager.getTotalVerses() : 121) ? 'disabled' : ''}>
            <span>अग्रिम श्लोक →</span>
            <span class="key-hint">Right</span>
          </button>
        </div>
      </article>
    `;
  },

  /**
   * Render Anvaya Card (Always uses standard clean spaces for readability)
   */
  renderAnvayaCard(verse, isCollapsed, activeTranslation = null) {
    const activeSec = activeTranslation ? activeTranslation.section : null;
    return `
      <section class="detail-card anvaya-card ${isCollapsed ? 'collapsed' : ''}" data-section="anvaya">
        <div class="card-header" onclick="UI.toggleCard(this)">
          <div class="card-header-left">
            <span class="card-title anvaya-title sanskrit">🧭 अन्वयः</span>
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <button class="icon-btn" id="btn-copy-anvaya" style="width:28px; height:28px; font-size:0.8rem;" onclick="UI.copyAnvaya(event)" title="अन्वय कॉपी करें">
              ⎘
            </button>
            <span class="card-toggle-icon">▼</span>
          </div>
        </div>
        <div class="card-body">
          <div class="anvaya-content sanskrit translatable-text ${activeSec === 'anvaya' ? 'active-source-text' : ''}" data-trans-section="anvaya" tabindex="0" title="Click for English translation">
            ${UI.formatCommentaryHTML(verse.anvaya, verse)}
          </div>
        </div>
      </section>
    `;
  },

  /**
   * Render Kṣemarāja's Vivṛti Commentary Card with small clickable 1–2 sentence chunks
   */
  renderVivritiCard(verse, isCollapsed, activeTranslation = null) {
    if (!verse.vivriti) return '';
    const activeSec = activeTranslation ? activeTranslation.section : null;
    const activeIdx = activeTranslation ? activeTranslation.paraIndex : -1;

    let bodyHTML = '';
    if (Array.isArray(verse.vivriti_chunks) && verse.vivriti_chunks.length > 0) {
      // Group chunks by their original paragraph index so prose flow is preserved
      const groups = [];
      verse.vivriti_chunks.forEach((ch, idx) => {
        const pIdx = ch.para || 0;
        let g = groups.find(x => x.para === pIdx);
        if (!g) {
          g = { para: pIdx, items: [] };
          groups.push(g);
        }
        g.items.push({ ...ch, idx });
      });

      bodyHTML = groups.map(g => {
        if (g.items.length === 1) {
          const item = g.items[0];
          const isActive = activeSec === 'vivriti' && activeIdx === item.idx;
          return `<p class="vivriti-para sanskrit translatable-text ${isActive ? 'active-source-text' : ''}" data-trans-section="vivriti" data-para-index="${item.idx}" tabindex="0" title="Click for English translation">${UI.formatCommentaryHTML(item.sa, verse)}</p>`;
        }
        return `<p class="vivriti-para sanskrit">${g.items.map(item => {
          const isActive = activeSec === 'vivriti' && activeIdx === item.idx;
          return `<span class="vivriti-chunk translatable-text ${isActive ? 'active-source-text' : ''}" data-trans-section="vivriti" data-para-index="${item.idx}" tabindex="0" title="Click for English translation">${UI.formatCommentaryHTML(item.sa, verse)}</span>`;
        }).join(' ')}</p>`;
      }).join('');
    } else {
      const paragraphs = verse.vivriti.split('\n\n').filter(p => p.trim());
      bodyHTML = paragraphs.map((p, idx) => `
        <p class="vivriti-para sanskrit translatable-text ${activeSec === 'vivriti' && activeIdx === idx ? 'active-source-text' : ''}" data-trans-section="vivriti" data-para-index="${idx}" tabindex="0" title="Click for English translation">${UI.formatCommentaryHTML(p, verse)}</p>
      `).join('');
    }

    return `
      <section class="detail-card vivriti-card ${isCollapsed ? 'collapsed' : ''}" data-section="vivriti">
        <div class="card-header" onclick="UI.toggleCard(this)">
          <div class="card-header-left">
            <span class="card-title vivriti-title sanskrit">📜 विवृतिः</span>
            <span class="card-badge">श्रीक्षेमराजकृता</span>
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <button class="icon-btn" id="btn-copy-vivriti" style="width:28px; height:28px; font-size:0.8rem;" onclick="UI.copyVivriti(event)" title="विवृति कॉपी करें">
              ⎘
            </button>
            <span class="card-toggle-icon">▼</span>
          </div>
        </div>
        <div class="card-body vivriti-body">
          ${bodyHTML}
        </div>
      </section>
    `;
  },

  /**
   * Format English translation with styled parenthetical Devanāgarī Sanskrit words
   */
  formatTranslationHTML(text) {
    if (!text) return '';
    let html = UI.escapeHTML(text);
    // Highlight parenthetical groups that contain Devanagari characters
    html = html.replace(/\(([^()]*[\u0900-\u097F][^()]*)\)/gu, (match, inner) => {
      const formattedInner = inner.replace(
        /([\u0900-\u097F][\u0900-\u097F\s,।॥\-—–]*[\u0900-\u097F।॥]|[\u0900-\u097F])/gu,
        (deva) => `<span class="trans-sa sanskrit">${UI.addSoftHyphens(deva)}</span>`
      );
      return `<span class="trans-paren">(${formattedInner})</span>`;
    });
    html = html.replace(/\n/g, '<br>');
    return html;
  },

  /**
   * Render Mūla Stava (Root Verses Only) View — works generically for all texts
   */
  renderMulaStavaView(text, activeTranslation = null, activeVerseOrder = null) {
    const verses = (text && Array.isArray(text.verses)) ? text.verses : [];
    const totalDev = UI.toDevanagariDigits(verses.length);
    const showActive = Boolean(activeTranslation);

    return `
      <article class="mula-stava-card" id="mula-stava-view">
        <div class="mula-card-header">
          <div class="mula-header-meta">
            <span class="sloka-num-badge sanskrit">मूलस्तवः • ${totalDev} श्लोकाः</span>
          </div>
          <div class="mula-header-actions">
            <button class="icon-btn" id="btn-copy-mula-all" title="सम्पूर्णं मूलस्तवं प्रतिलिपि कुरु (Copy full Mūla Stava)" aria-label="Copy full Mūla Stava">
              ⎘
            </button>
            <button class="mula-exit-btn sanskrit" id="btn-exit-mula" title="अन्वय-विवृतिसहितं पश्यतु (Show full commentary view [M])">
              सटीकम्
            </button>
          </div>
        </div>

        <div class="mula-stava-list">
          ${verses.length === 0 ? `
            <p class="mula-empty">No verses available for this text.</p>
          ` : verses.map(v => {
            const slokaFormatted = UI.formatDevanagari(v.sloka);
            const lines = slokaFormatted.split('\n');
            const isHighlighted = showActive && v.order === activeVerseOrder;
            return `
              <div class="mula-verse-block translatable-text ${isHighlighted ? 'active-source-text' : ''}"
                   id="mula-verse-${v.order}"
                   data-verse-order="${v.order}"
                   data-trans-section="sloka"
                   tabindex="0"
                   title="Click for English translation">
                <div class="mula-verse-lines">
                  ${lines.map(l => `<div class="sloka-line sanskrit">${UI.formatSlokaLineHTML(l)}</div>`).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </article>
    `;
  },

  /**
   * Extract plain text of active translation for clipboard copying
   */
  getTranslationPlainText(verse, section, paraIndex = 0, lang = 'en') {
    const isHi = lang === 'hi';
    if (section === 'vivriti' && verse && Array.isArray(verse.vivriti_chunks) && verse.vivriti_chunks.length > 0) {
      const idx = Math.max(0, Math.min(paraIndex || 0, verse.vivriti_chunks.length - 1));
      const ch = verse.vivriti_chunks[idx];
      return (isHi ? (ch.hi || ch.en) : ch.en) || '';
    }
    const trans = verse && (isHi ? verse.translations_hi : verse.translations_en);
    if (trans && trans[section]) {
      const val = trans[section];
      if (Array.isArray(val)) {
        const idx = Math.max(0, Math.min(paraIndex || 0, val.length - 1));
        return val[idx] || '';
      }
      return String(val);
    }
    if (section === 'sloka' && verse) {
      if (isHi && verse.translation_hi) return String(verse.translation_hi);
      if (!isHi && verse.translation_en) return String(verse.translation_en);
    }
    return '';
  },

  /**
   * Render Translation Popup/Panel in English or Hindi
   */
  renderTranslationPanel(verse, activeTranslation, lang = 'en') {
    if (!verse || !activeTranslation) return '';

    const isHi = lang === 'hi';
    const section = activeTranslation.section || 'sloka';
    const paraIndex = activeTranslation.paraIndex || 0;
    const trans = (isHi ? verse.translations_hi : verse.translations_en) || {};

    const sectionMeta = [
      { key: 'sloka', label: 'Śloka', sa: 'मूलश्लोकः', available: Boolean(verse.sloka) },
      { key: 'anvaya', label: 'Anvaya', sa: 'अन्वयः', available: Boolean(verse.anvaya) },
      { key: 'vivriti', label: 'Vivṛti', sa: 'विवृतिः', available: Boolean(verse.vivriti) },
      { key: 'avataranika', label: 'Avataraṇikā', sa: 'अवतरणिका', available: Boolean(verse.avataranika) },
      { key: 'vishayartha_sangraha', label: 'Purport', sa: 'विषयार्थसंग्रहः', available: Boolean(verse.vishayartha_sangraha) }
    ];

    const currentMeta = sectionMeta.find(m => m.key === section) || sectionMeta[0];
    let headingHTML = isHi
      ? `<span class="sanskrit-sub">${currentMeta.sa}</span>`
      : `<span>${currentMeta.label}</span><span class="sanskrit-sub">(${currentMeta.sa})</span>`;
    let bodyHTML = '';
    const proseClass = isHi ? 'translation-prose translation-prose-hi sanskrit' : 'translation-prose';

    if (section === 'vivriti') {
      const vivList = (Array.isArray(verse.vivriti_chunks) && verse.vivriti_chunks.length > 0)
        ? verse.vivriti_chunks.map(c => (isHi ? c.hi : c.en))
        : (Array.isArray(trans.vivriti)
          ? trans.vivriti
          : (trans.vivriti ? [trans.vivriti] : []));

      if (vivList.length === 0 || !vivList[Math.max(0, Math.min(paraIndex, vivList.length - 1))]) {
        bodyHTML = `<p class="translation-empty">${isHi ? 'इस अंश का हिन्दी अनुवाद अभी उपलब्ध नहीं है।' : 'English translation is not available for this commentary yet.'}</p>`;
      } else {
        const safeIndex = Math.max(0, Math.min(paraIndex, vivList.length - 1));
        if (vivList.length > 1) {
          headingHTML = isHi
            ? `<span class="sanskrit-sub">${currentMeta.sa} · ${UI.toDevanagariDigits(safeIndex + 1)} / ${UI.toDevanagariDigits(vivList.length)}</span>`
            : `<span>${currentMeta.label} · ${safeIndex + 1} / ${vivList.length}</span><span class="sanskrit-sub">(${currentMeta.sa})</span>`;
        }
        bodyHTML = `<div class="${proseClass}">${isHi ? UI.addSoftHyphens(UI.formatTranslationHTML(vivList[safeIndex])) : UI.formatTranslationHTML(vivList[safeIndex])}</div>`;
      }
    } else {
      const text = trans[section] || (section === 'sloka' ? (isHi ? verse.translation_hi : verse.translation_en) : '');
      if (!text) {
        bodyHTML = `<p class="translation-empty">${isHi ? 'इस अंश का हिन्दी अनुवाद अभी उपलब्ध नहीं है।' : 'English translation is not available for this section yet.'}</p>`;
      } else {
        bodyHTML = `<div class="${proseClass}">${isHi ? UI.addSoftHyphens(UI.formatTranslationHTML(text)) : UI.formatTranslationHTML(text)}</div>`;
      }
    }

    return `
      <div class="translation-panel-header">
        <div class="translation-panel-title-wrap">
          <span class="translation-panel-title ${isHi ? 'sanskrit' : ''}">${isHi ? 'अनुवाद' : 'Translation'}</span>
          <span class="translation-verse-badge sanskrit">श्लोक ${UI.escapeHTML(verse.number)}</span>
        </div>
        <div class="translation-panel-actions">
          <div class="trans-lang-toggle" role="group" aria-label="Translation language">
            <button class="trans-lang-option ${!isHi ? 'active' : ''}" type="button" data-trans-lang="en" aria-pressed="${!isHi}" title="Show English translation">EN</button>
            <button class="trans-lang-option sanskrit ${isHi ? 'active' : ''}" type="button" data-trans-lang="hi" aria-pressed="${isHi}" title="हिन्दी अनुवाद दिखाएँ">हिन्दी</button>
          </div>
          <button class="icon-btn" id="btn-copy-translation" title="${isHi ? 'अनुवाद कॉपी करें' : 'Copy English Translation'}" aria-label="Copy Translation" style="width:30px; height:30px; font-size:0.82rem;">
            ⎘
          </button>
          <button class="icon-btn" id="btn-close-translation" title="Close Translation Panel [Esc]" aria-label="Close Translation Panel" style="width:30px; height:30px; font-size:0.85rem;">
            ✕
          </button>
        </div>
      </div>

      <div class="translation-panel-body" id="translation-panel-body">
        <div class="translation-section-heading">
          ${headingHTML}
        </div>
        ${bodyHTML}
      </div>
    `;
  },

  /**
   * Toggle Card Accordion (Synchronizes Avataraṇikā and Vivṛti commentary cards)
   */
  toggleCard(headerEl) {
    const card = headerEl.closest('.detail-card, .avataranika-wrap, .vishayartha-wrap');
    if (!card) return;

    const sectionName = card.dataset.section || (card.classList.contains('avataranika-wrap') ? 'vivriti' : null) || (card.classList.contains('vishayartha-wrap') ? 'vishayartha' : null);

    if (sectionName === 'vivriti' || sectionName === 'avataranika') {
      // Synchronize both Vivriti and Avataranika together
      const vivritiCard = document.querySelector('.vivriti-card');
      const avataranikaCard = document.querySelector('.avataranika-wrap');

      // Invert current state based on clicked card
      const isCurrentlyCollapsed = card.classList.contains('collapsed');
      const shouldCollapse = !isCurrentlyCollapsed;

      if (vivritiCard) {
        vivritiCard.classList.toggle('collapsed', shouldCollapse);
      }
      if (avataranikaCard) {
        avataranikaCard.classList.toggle('collapsed', shouldCollapse);
      }

      if (window.appState) {
        window.appState.collapsedSections['vivriti'] = shouldCollapse;
        window.appState.collapsedSections['avataranika'] = shouldCollapse;
        window.appState.savePreferences();
      }
      return;
    }

    // Default for other cards (e.g. anvaya)
    card.classList.toggle('collapsed');
    if (window.appState && sectionName) {
      window.appState.collapsedSections[sectionName] = card.classList.contains('collapsed');
      window.appState.savePreferences();
    }
  }
};

window.UI = UI;
