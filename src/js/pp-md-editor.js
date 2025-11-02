/**
 * ============================================================================ 
 * pp-md-editor - Markdown Editor with Preview
 * ============================================================================ 
 *
 * @version     0.1.0-alpha
 * @license     MIT
 * @author      Pedro Paulo
 * @description A simple Markdown editor with syntax insertion and HTML preview.
 *              EXPERIMENTAL VERSION - Use with caution in production.
 *
 * @warning     - Basic Markdown parser (does not cover 100% of the spec)
 *              - Tested in modern browsers (Chrome, Firefox, Edge)
 *
*
 * ============================================================================ 
 */

class PPMdEditor {
    // === Private Class Fields ===
    #config = {};
    #translations = {};
    #editorContainer;
    #toolbar;
    #markdownEditor;
    #previewArea;
    #notificationContainer;
    #originalTextarea = null;
    #debounceTimer = null;
    #isPreviewVisible = false;

    // === Safe URL Protocols Whitelist ===
    #safeProtocols = ['http:', 'https:', 'mailto:', 'tel:', 'ftp:', 'ftps:'];
    
    // === Dangerous Protocols Blacklist ===
    #dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:', 'about:'];

    // === Default Settings ===
    #defaults = {
        element: '',
        lang: 'en',
        langDir: './assets/lang',
        buttons: [
            'h1', 'h2', 'h3', '|', 'bold', 'italic', 'strikethrough', '|',
            'ol', 'ul', 'checklist', 'hr', '|',
            'link', 'image', 'code', 'codeblock', '|',
            'table', '|',
            'clear', 'copyMarkdown', 'copyHtml', '|', 'preview'
        ],
        placeholder: '', // Will be loaded via translation
        autoPreview: true,
        debounceDelay: 300,
    };

    /**
     * Initializes the editor.
     * @param {Object} options - Editor settings.
     */
    constructor(options) {
        this.#config = { ...this.#defaults, ...options };
        this.#init();
    }

    // === Public API ===

    getMarkdown = () => this.#markdownEditor.value;

    setMarkdown = (markdown) => {
        this.#markdownEditor.value = markdown || '';
        this.#syncWithOriginal();
        if (this.#isPreviewVisible) this.#updatePreview();
    };

    getHTML = () => this.#parseMarkdown(this.#markdownEditor.value);

    togglePreview = () => {
        this.#isPreviewVisible = !this.#isPreviewVisible;
        const previewBtn = this.#toolbar.querySelector('[data-action="preview"]');

        if (this.#isPreviewVisible) {
            this.#updatePreview();
            this.#editorContainer.classList.add('preview-active');
            if (previewBtn) {
                previewBtn.classList.add('active');
                previewBtn.setAttribute('aria-pressed', 'true');
            }
        } else {
            this.#editorContainer.classList.remove('preview-active');
            if (previewBtn) {
                previewBtn.classList.remove('active');
                previewBtn.setAttribute('aria-pressed', 'false');
            }
        }
    };

    destroy = () => {
        if (this.#editorContainer) {
            this.#editorContainer.innerHTML = '';
            this.#editorContainer.classList.remove('pp-md-container', 'preview-active');
            if (this.#originalTextarea) {
                this.#originalTextarea.style.display = '';
            }
        }
        console.info('pp-md-editor: Editor destroyed');
    };

    // === Private Methods - Initialization ===

    async #init() {
        await this.#loadTranslations();
        if (!this.#setupEditorDOM()) return;
        this.#buildToolbar();
        this.#setupEditorListeners();
        this.#setupKeyboardShortcuts();
        if (this.#config.autoPreview) {
            this.togglePreview();
        }

    }

    async #loadTranslations() {
        const langFile = `${this.#config.langDir}/${this.#config.lang}.json`;
        const defaultTranslations = {            
            h1: 'Header 1', h2: 'Header 2', h3: 'Header 3', 
            bold: 'Bold (Ctrl+B)', italic: 'Italic (Ctrl+I)', strikethrough: 'Strikethrough',
            ol: 'Ordered List', ul: 'Unordered List', checklist: 'Task List', hr: 'Horizontal Rule',
            link: 'Insert Link (Ctrl+K)', image: 'Insert Image', 
            code: 'Inline Code', codeblock: 'Code Block',
            table: 'Insert Table',
            preview: 'Toggle Preview', clear: 'Clear Formatting',
            copyMarkdown: 'Copy as Markdown', copyHtml: 'Copy as HTML',
            linkUrl: 'Enter link URL:', linkText: 'Enter link text:', defaultLinkText: 'link text',
            imageUrl: 'Enter image URL:', imageAlt: 'Enter alt text:', defaultImageAlt: 'alt text',
            defaultWrapText: 'text',
            placeholder: 'Type your Markdown here...',
            emptyPreview: 'Empty preview',
            invalidUrl: 'Invalid URL format',
            unsafeUrl: 'Unsafe URL protocol detected',
            copied: 'Copied to clipboard!',
            copyFailed: 'Failed to copy to clipboard',
            translationsNotLoaded: 'Could not load translations, using defaults'
        };
        try {
            this.#translations = { ...defaultTranslations };
            const response = await fetch(langFile);
            if (!response.ok) throw new Error('Language file not found');
            const langTranslations = await response.json();
            this.#translations = { ...this.#translations, ...langTranslations };
        } catch (error) {
            console.warn('pp-md-editor: Using default translations.', error);
            this.#translations = defaultTranslations;
            this.#showNotification('warning', this.#translations.translationsNotLoaded);
        }
    }

    #setupEditorDOM() {
        const element = document.querySelector(this.#config.element);
        if (!element) {
            console.error(`pp-md-editor: Element not found: ${this.#config.element}`);
            return false;
        }

        if (element.tagName === 'TEXTAREA') {
            this.#originalTextarea = element;
            this.#editorContainer = document.createElement('div');
            this.#originalTextarea.parentNode.insertBefore(this.#editorContainer, this.#originalTextarea);
            this.#originalTextarea.style.display = 'none';
        } else {
            this.#editorContainer = element;
        }

        this.#editorContainer.classList.add('pp-md-container');
        this.#editorContainer.innerHTML = `
            <div class="pp-md-notifications" role="alert" aria-live="polite"></div>
            <div class="pp-md-toolbar" role="toolbar" aria-label="Markdown formatting toolbar"></div>
            <div class="pp-md-wrapper">
                <textarea class="pp-md-editor" 
                          aria-label="Markdown Editor" 
                          spellcheck="true"></textarea>
                <div class="pp-md-preview" 
                     aria-label="Content preview" 
                     role="region"></div>
            </div>
        `;

        this.#notificationContainer = this.#editorContainer.querySelector('.pp-md-notifications');
        this.#toolbar = this.#editorContainer.querySelector('.pp-md-toolbar');
        this.#markdownEditor = this.#editorContainer.querySelector('.pp-md-editor');
        this.#previewArea = this.#editorContainer.querySelector('.pp-md-preview');

        this.#markdownEditor.placeholder = this.#config.placeholder || this.#translations.placeholder;
        if (this.#originalTextarea) {
            this.#markdownEditor.value = this.#originalTextarea.value;
        }
        
        this.#updatePreview();

        return true;
    }

    #buildToolbar() {
        const buttonFaces = {
            h1: 'H1', h2: 'H2', h3: 'H3', 
            bold: '<strong>B</strong>', 
            italic: '<em>I</em>', 
            strikethrough: '<s>S</s>',
            ol: '1.', ul: '•', checklist: '☑',
            hr: '—', 
            link: '🔗', 
            image: '🖼️', 
            code: '&lt;/&gt;',
            codeblock: '{ }',
            table: '⊞',
            preview: '👁️', 
            clear: '✗',
            copyMarkdown: '📋',
            copyHtml: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>'
        };

        this.#config.buttons.forEach(key => {
            if (key === '|') {
                const sep = document.createElement('div');
                sep.className = 'pp-md-separator';
                sep.setAttribute('role', 'separator');
                this.#toolbar.appendChild(sep);
            } else {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'pp-md-button';
                button.dataset.action = key;
                button.title = this.#translations[key] || key;
                button.setAttribute('aria-label', this.#translations[key] || key);
                if (key === 'preview') {
                    button.setAttribute('aria-pressed', 'false');
                }
                button.innerHTML = buttonFaces[key] || key;
                button.addEventListener('click', () => this.#handleButtonAction(key));
                this.#toolbar.appendChild(button);
            }
        });
    }

    // === Private Methods - Editor Actions ===

    #handleButtonAction(action) {
        if (action === 'preview') {
            this.togglePreview();
            return;
        }
        this.#markdownEditor.focus();
        const actions = {
            bold: () => this.#wrapSelection('**', '**'),
            italic: () => this.#wrapSelection('*', '*'),
            strikethrough: () => this.#wrapSelection('~~', '~~'),
            h1: () => this.#prefixLine('# '),
            h2: () => this.#prefixLine('## '),
            h3: () => this.#prefixLine('### '),
            ol: () => this.#insertList('1. '),
            ul: () => this.#insertList('- '),
            checklist: () => this.#insertList('- [ ] '),
            hr: () => this.#insertLine('\n---\n'),
            link: () => this.#insertLink(),
            image: () => this.#insertImage(),
            code: () => this.#wrapSelection('`', '`'),
            codeblock: () => this.#insertCodeBlock(),
            table: () => this.#insertTable(),
            clear: () => this.#clearFormatting(),            
            copyMarkdown: () => this.#copyContent('markdown'),
            copyHtml: () => this.#copyContent('html')
        };
        if (actions[action]) {
            actions[action]();
        }
        this.#syncWithOriginal();
    }

    #wrapSelection(before, after) {
        const start = this.#markdownEditor.selectionStart;
        const end = this.#markdownEditor.selectionEnd;
        const selection = this.#markdownEditor.value.substring(start, end);
        const text = before + (selection || this.#translations.defaultWrapText) + after;
        
        document.execCommand('insertText', false, text);

        if (selection) {
            this.#markdownEditor.selectionStart = start + text.length;
            this.#markdownEditor.selectionEnd = start + text.length;
        } else {
            this.#markdownEditor.selectionStart = start + before.length;
            this.#markdownEditor.selectionEnd = end + before.length;
        }
    }

    #prefixLine(prefix) {
        const start = this.#markdownEditor.selectionStart;
        let lineStart = this.#markdownEditor.value.lastIndexOf('\n', start - 1) + 1;
        this.#markdownEditor.selectionStart = lineStart;
        document.execCommand('insertText', false, prefix);
        this.#markdownEditor.selectionStart = start + prefix.length;
        this.#markdownEditor.selectionEnd = start + prefix.length;
    }

    #insertList(marker) {
        const start = this.#markdownEditor.selectionStart;
        const end = this.#markdownEditor.selectionEnd;
        const selection = this.#markdownEditor.value.substring(start, end);
        const lines = selection.split('\n');
        const newText = lines.map(line => marker + line).join('\n');
        
        document.execCommand('insertText', false, newText);
        this.#markdownEditor.selectionStart = start + newText.length;
        this.#markdownEditor.selectionEnd = start + newText.length;
    }

    #insertLine(text) {
        document.execCommand('insertText', false, text);
    }

    #insertLink() {
        const selection = this.#markdownEditor.value.substring(
            this.#markdownEditor.selectionStart, 
            this.#markdownEditor.selectionEnd
        );
        const url = prompt(this.#translations.linkUrl, 'https://');
        if (!url) return;
        
        // Validate and sanitize URL
        if (!this.#isValidUrl(url)) {
            this.#showNotification('error', this.#translations.invalidUrl);
            return;
        }
        
        const sanitizedUrl = this.#sanitizeUrl(url);
        if (!sanitizedUrl) {
            this.#showNotification('error', this.#translations.unsafeUrl);
            return;
        }
        
        const text = selection || prompt(this.#translations.linkText, this.#translations.defaultLinkText);
        if (!text) return;
        document.execCommand('insertText', false, `[${text}](${sanitizedUrl})`);
    }

    #insertImage() {
        const alt = prompt(this.#translations.imageAlt, this.#translations.defaultImageAlt);
        if (alt === null) return;
        const url = prompt(this.#translations.imageUrl, 'https://');
        if (!url) return;
        
        // Validate and sanitize URL
        if (!this.#isValidUrl(url)) {
            this.#showNotification('error', this.#translations.invalidUrl);
            return;
        }
        
        const sanitizedUrl = this.#sanitizeUrl(url);
        if (!sanitizedUrl) {
            this.#showNotification('error', this.#translations.unsafeUrl);
            return;
        }
        
        document.execCommand('insertText', false, `![${alt}](${sanitizedUrl})`);
    }

    #insertCodeBlock() {
        const start = this.#markdownEditor.selectionStart;
        const selection = this.#markdownEditor.value.substring(
            this.#markdownEditor.selectionStart, 
            this.#markdownEditor.selectionEnd
        );
        const code = selection || 'code';
        const text = `\n\`\`\`\n${code}\n\`\`\`\n`;
        document.execCommand('insertText', false, text);
        
        if (!selection) {
            // Position cursor inside code block
            this.#markdownEditor.selectionStart = start + 5;
            this.#markdownEditor.selectionEnd = start + 9;
        }
    }

    #insertTable() {
        const tableTemplate = '\n| Header 1 | Header 2 | Header 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n| Cell 4   | Cell 5   | Cell 6   |\n';
        document.execCommand('insertText', false, tableTemplate);
    }

    #clearFormatting() {
        const start = this.#markdownEditor.selectionStart;
        const end = this.#markdownEditor.selectionEnd;
    
        if (start === end) {
            // No selection, clear the current line
            let lineStart = this.#markdownEditor.value.lastIndexOf('\n', start - 1) + 1;
            let lineEnd = this.#markdownEditor.value.indexOf('\n', start);
            if (lineEnd === -1) {
                lineEnd = this.#markdownEditor.value.length;
            }
            const line = this.#markdownEditor.value.substring(lineStart, lineEnd);
            const clearedLine = this.#removeMarkdown(line);
    
            this.#markdownEditor.selectionStart = lineStart;
            this.#markdownEditor.selectionEnd = lineEnd;
            document.execCommand('insertText', false, clearedLine);
        } else {
            // Selection exists, clear formatting from the selection
            const selection = this.#markdownEditor.value.substring(start, end);
            const clearedText = this.#removeMarkdown(selection);
            document.execCommand('insertText', false, clearedText);
        }
    }

    #removeMarkdown(markdown) {
        if (!markdown) return '';
        return markdown
            .replace(/^(### |## |# )/gim, '') // Headers
            .replace(/^> /gim, '') // Blockquotes
            .replace(/~~(.*?)~~/gim, '$1') // Strikethrough
            .replace(/\*\*(.*?)\*\*/gim, '$1') // Bold
            .replace(/\*(.*?)\*/gim, '$1') // Italic
            .replace(/`([^`]+)`/gim, '$1') // Inline code
            .replace(/!\[(.*?)\]\((.*?)\)/gim, '$1') // Images
            .replace(/\[(.*?)\]\((.*?)\)/gim, '$1') // Links
            .replace(/^---/gim, '') // HR
            .replace(/^(\* |- |\d+\. |- \[ \] |- \[x\] )/gim, ''); // Lists
    }

    #copyContent(type = 'markdown') {
        const content = type === 'html' ? this.getHTML() : this.getMarkdown();
        navigator.clipboard.writeText(content).then(() => {
            this.#showNotification('success', this.#translations.copied);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            this.#showNotification('error', this.#translations.copyFailed);
        });
    }

    // === Private Methods - URL Sanitization ===

    /**
     * Validates if a string is a valid URL format
     * @param {string} url - URL to validate
     * @returns {boolean}
     */
    #isValidUrl(url) {
        try {
            new URL(url);
            return true;
        } catch (e) {
            // Try with a base URL for relative paths
            try {
                new URL(url, window.location.origin);
                return true;
            } catch (e2) {
                return false;
            }
        }
    }

    /**
     * Sanitizes URL to prevent XSS attacks
     * @param {string} url - URL to sanitize
     * @returns {string|null} - Sanitized URL or null if unsafe
     */
    #sanitizeUrl(url) {
        if (!url) return null;
        
        // Remove whitespace and control characters
        url = url.trim().replace(/[\x00-\x1F\x7F]/g, '');
        
        try {
            const parsed = new URL(url);
            const protocol = parsed.protocol.toLowerCase();
            
            // Check against dangerous protocols
            if (this.#dangerousProtocols.includes(protocol)) {
                console.warn('pp-md-editor: Blocked dangerous protocol:', protocol);
                return null;
            }
            
            // Check against safe protocols whitelist
            if (!this.#safeProtocols.includes(protocol)) {
                console.warn('pp-md-editor: Unknown protocol:', protocol);
                // Allow unknown protocols but log warning
                // Change to return null for stricter security
            }
            
            return parsed.href;
        } catch (e) {
            // Try relative URL
            try {
                const parsed = new URL(url, window.location.origin);
                return parsed.href;
            } catch (e2) {
                console.error('pp-md-editor: Invalid URL:', url);
                return null;
            }
        }
    }

    /**
     * Escapes HTML entities to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string}
     */
    #escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // === Private Methods - Notifications ===

    /**
     * Shows a notification message to the user
     * @param {string} type - Type of notification (success, error, warning, info)
     * @param {string} message - Message to display
     * @param {number} duration - Duration in milliseconds (default: 3000)
     */
    #showNotification(type = 'info', message = '', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `pp-md-notification pp-md-notification-${type}`;
        notification.textContent = message;
        
        this.#notificationContainer.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Remove after duration
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, duration);
    }

    // === Private Methods - Sync and Preview ===

    #setupEditorListeners() {
        this.#markdownEditor.addEventListener('input', () => {
            this.#syncWithOriginal();
            if (this.#config.autoPreview && this.#isPreviewVisible) {
                if (this.#debounceTimer) clearTimeout(this.#debounceTimer);
                this.#debounceTimer = setTimeout(() => this.#updatePreview(), this.#config.debounceDelay);
            }
        });
    }

    #setupKeyboardShortcuts() {
        this.#markdownEditor.addEventListener('keydown', (e) => {
            // Formatting shortcuts
            if (e.ctrlKey || e.metaKey) {
                const shortcuts = { 
                    'b': 'bold', 
                    'i': 'italic', 
                    'k': 'link' 
                };
                if (shortcuts[e.key]) {
                    e.preventDefault();
                    this.#handleButtonAction(shortcuts[e.key]);
                }
            }
            
            // Tab key
            if (e.key === 'Tab') {
                e.preventDefault();
                document.execCommand('insertText', false, '  ');
            }
            
            // Enter key - continue lists
            if (e.key === 'Enter') {
                const start = this.#markdownEditor.selectionStart;
                const lineStart = this.#markdownEditor.value.lastIndexOf('\n', start - 1) + 1;
                const currentLine = this.#markdownEditor.value.substring(lineStart, start);
                
                // Match various list patterns
                const listMatch = currentLine.match(/^(\s*)([-*]|\d+\.)\s+(\[[ x]\]\s+)?/);

                if (listMatch) {
                    e.preventDefault();
                    const indent = listMatch[1];
                    const marker = listMatch[2];
                    const checkbox = listMatch[3] || '';
                    
                    // Check if line is empty (only has marker)
                    if (currentLine.trim().length <= (marker + checkbox).trim().length + 1) {
                        // Remove the empty list item
                        this.#markdownEditor.value = 
                            this.#markdownEditor.value.substring(0, lineStart) + 
                            this.#markdownEditor.value.substring(start);
                        this.#markdownEditor.selectionStart = lineStart;
                        this.#markdownEditor.selectionEnd = lineStart;
                    } else {
                        // Continue the list
                        let nextMarkerContent;
                        if (marker === '-' || marker === '*') {
                            nextMarkerContent = `\n${indent}${marker} ${checkbox}`;
                        } else {
                            const num = parseInt(marker, 10) + 1;
                            nextMarkerContent = `\n${indent}${num}. ${checkbox}`;
                        }
                        document.execCommand('insertText', false, nextMarkerContent);
                    }
                }
            }
        });
    }

    #syncWithOriginal = () => {
        if (this.#originalTextarea) {
            this.#originalTextarea.value = this.#markdownEditor.value;
        }
    };

    #updatePreview = () => {
        const html = this.#parseMarkdown(this.#markdownEditor.value);
        this.#previewArea.innerHTML = html || `<p class="pp-md-empty">${this.#translations.emptyPreview}</p>`;
    };

    /**
     * Parses Markdown text to HTML
     * @param {string} markdown - Markdown text
     * @returns {string} - HTML output
     */
    #parseMarkdown(markdown) {
        if (!markdown) return '';
        
        // Store code blocks temporarily to avoid processing them
        const codeBlocks = [];
        let codeBlockIndex = 0;
        
        // Extract fenced code blocks
        markdown = markdown.replace(/``````/gim, (match, lang, code) => {
            const placeholder = `___CODE_BLOCK_${codeBlockIndex}___`;
            codeBlocks.push({ lang: lang || '', code: this.#escapeHtml(code) });
            codeBlockIndex++;
            return placeholder;
        });
        
        // Store inline code temporarily
        const inlineCodes = [];
        let inlineCodeIndex = 0;
        markdown = markdown.replace(/`([^`]+)`/g, (match, code) => {
            const placeholder = `___INLINE_CODE_${inlineCodeIndex}___`;
            inlineCodes.push(this.#escapeHtml(code));
            inlineCodeIndex++;
            return placeholder;
        });
        
        // Escape HTML
        let html = this.#escapeHtml(markdown);
        
        // Process escaped characters (must be before other processing)
        html = html.replace(/\\([\\`*_{}\[\]()#+\-.!|])/g, '&#92;$1');
        
        // Headers (must be processed before other inline formatting)
        html = html
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>');
        
        // Blockquotes
        html = html.replace(/^&gt; (.*$)/gim, '<blockquote>$1</blockquote>');
        
        // Horizontal rules
        html = html.replace(/^---$/gim, '<hr>');
        
        // Tables (GitHub Flavored Markdown)
        html = html.replace(
            /^\|(.+)\|[ \t]*\n\|([ \t:|-]+)\|[ \t]*\n((?:\|.*\|[ \t]*\n?)*)/gim,
            (match, header, separator, rows) => {
                const headers = header.split('|').map(h => h.trim()).filter(h => h);
                const rowsArray = rows.trim().split('\n').map(row => 
                    row.split('|').map(cell => cell.trim()).filter(cell => cell)
                );
                
                let table = '<table>\n<thead>\n<tr>\n';
                headers.forEach(h => table += `<th>${h}</th>\n`);
                table += '</tr>\n</thead>\n<tbody>\n';
                rowsArray.forEach(row => {
                    table += '<tr>\n';
                    row.forEach(cell => table += `<td>${cell}</td>\n`);
                    table += '</tr>\n';
                });
                table += '</tbody>\n</table>';
                return table;
            }
        );
        
        // Task lists (must be before regular lists)
        html = html
            .replace(/^- \[x\] (.*$)/gim, '<ul><li class="task-list-item"><input type="checkbox" checked disabled> $1</li></ul>')
            .replace(/^- \[ \] (.*$)/gim, '<ul><li class="task-list-item"><input type="checkbox" disabled> $1</li></ul>');
        
        // Process entire list blocks (unordered and ordered)
        const processList = (listType, regex) => {
            return html.replace(regex, (match) => {
                const items = match.trim().split('\n').map(item => {
                    const content = item.replace(/^(\d+\.|[\*-])\s+/, '');
                    return `<li>${content}</li>`;
                }).join('');
                return `<${listType}>${items}</${listType}>`;
            });
        };

        // Regex to match a whole block of list items
        html = processList('ul', /(?:^[\*-] .*(?:\n|$))+/gm);
        html = processList('ol', /(?:^\d+\. .*(?:\n|$))+/gm);
        
        // Bold and italic (nested support)
        html = html
            .replace(/\*\*\*(.*?)\*\*\*/gim, '<strong><em>$1</em></strong>') // Bold + Italic
            .replace(/\*\*([^\*]+)\*\*/gim, '<strong>$1</strong>') // Bold
            .replace(/\*([^\*]+)\*/gim, '<em>$1</em>'); // Italic
        
        // Strikethrough
        html = html.replace(/~~(.*?)~~/gim, '<del>$1</del>');
        
        // Images (must be processed before links)
        html = html.replace(/!\[(.*?)\]\((.*?)\)/gim, (match, alt, url) => {
            const sanitizedUrl = this.#sanitizeUrl(url);
            if (!sanitizedUrl) {
                return `[Image: ${alt}]`; // Fallback for unsafe URLs
            }
            return `<img alt="${this.#escapeHtml(alt)}" src="${sanitizedUrl}" loading="lazy" />`;
        });
        
        // Links (must be processed after images)
        html = html.replace(/\[(.*?)\]\((.*?)\)/gim, (match, text, url) => {
            const sanitizedUrl = this.#sanitizeUrl(url);
            if (!sanitizedUrl) {
                return text; // Fallback for unsafe URLs
            }
            return `<a href="${sanitizedUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`;
        });
        
        // Restore inline code
        inlineCodes.forEach((code, index) => {
            html = html.replace(`___INLINE_CODE_${index}___`, `<code>${code}</code>`);
        });
        
        // Restore code blocks
        codeBlocks.forEach((block, index) => {
            const langClass = block.lang ? ` class="language-${block.lang}"` : '';
            html = html.replace(
                `___CODE_BLOCK_${index}___`,
                `<pre><code${langClass}>${block.code}</code></pre>`
            );
        });
        
        // Paragraphs (split by double newlines)
        html = html
            .split('\n\n')
            .map(block => {
                // Don't wrap already-wrapped elements
                if (block.match(/^<(h[1-6]|ul|ol|blockquote|pre|table|hr)/)) {
                    return block;
                }
                return block.trim() ? `<p>${block.replace(/\n/g, '<br>')}</p>` : '';
            })
            .join('\n');
        
        return html;
    }
}

export default PPMdEditor;
