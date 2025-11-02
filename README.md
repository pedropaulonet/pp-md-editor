<div align="center">
  <img src="docs/logo.svg" alt="pp-md-editor Logo" width="200">
</div>

# pp-md-editor: A Lightweight Markdown Editor with Live Preview

**Version:** alpha 01

`pp-md-editor` is a simple, dependency-free JavaScript library that provides a clean writing interface with a live HTML preview. Designed for ease of integration, it offers essential Markdown formatting capabilities while maintaining a small footprint.

It is ideal for simple applications such as comment fields, note-taking, and basic content creation.

<div align="center">
  <img src="docs/ppm_editor.png" alt="pp-md-editor Screenshot">
  <p><em>pp-md-editor in action</em></p>
</div>

## **Important: Testing Version - Use with Caution in Production**
This version of `pp-md-editor` is currently in an **alpha** stage and is intended for **testing and evaluation purposes only**. While efforts are made to ensure stability, it may contain bugs, incomplete features, or performance issues. We strongly recommend against using this version in a production environment. Your feedback during this testing phase is highly valuable!

## Features
*   **Live Preview:** Toggle a side-by-side preview of the rendered HTML.
*   **Dependency-Free:** No external libraries required, keeping the footprint small.
*   **Customizable Toolbar:** Configure available formatting options.
*   **Keyboard Shortcuts:** Includes shortcuts for bold (`Ctrl+B`), italic (`Ctrl+I`), and links (`Ctrl+K`).
*   **Safe by Default:** Includes basic URL sanitization to prevent XSS from unsafe protocols in links and images.
*   **Internationalization (i18n):** Load custom language files for toolbar tooltips and prompts.
*   **Broad Formatting Support:**
    *   Headings (H1, H2, H3)
    *   Bold, Italic, Strikethrough
    *   Ordered, Unordered, and Task Lists
    *   Links and Images
    *   Inline Code, Code Blocks, and Tables
    *   Horizontal Rules
*   **Clear Formatting:** A button to remove all Markdown formatting from the selected text.
*   **Copy Content:** Buttons to copy the content as Markdown or HTML to the clipboard.

## Installation
To integrate `pp-md-editor` into your project, include the `pp-md-editor.min.js` as a module and link the `pp-md-editor.min.css` stylesheet.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>pp-md-editor Demo</title>
    <link rel="stylesheet" href="./src/css/pp-md-editor.css">
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f4f4f5;
            color: #333;
            padding: 20px;
            display: grid;
            place-items: center;
            min-height: 90vh;
            margin: 0;
        }
        .container {
            width: 100%;
            max-width: 900px;
        }
        h1 {
            text-align: center;
            margin-bottom: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>pp-md-editor</h1>
        <textarea id="my-editor">### Welcome to pp-md-editor!

This is a **Markdown** editor with a live *preview*.

- Use the toolbar to format your text.
- Or use keyboard shortcuts like Ctrl+B for bold.

[Learn more about Markdown](https://www.markdownguide.org/)
</textarea>
    </div>

    <!-- Carrega o script de inicialização do editor -->
    <script src="./src/js/pp-md-editor.js" type="module"></script>
    <script type="module">
        import PPMdEditor from './src/js/pp-md-editor.js';

        const editor = new PPMdEditor({
            element: '#my-editor',
            lang: 'pt-br'
        });
    </script>
</body>
</html>
```

## Usage
Initialize the editor by creating a new instance of `PPMdEditor` with your desired options.

```javascript
const editor = new PPMdEditor({
    element: '#your-editor-id', // Selector for the container element
    lang: 'en', // Language for toolbar tooltips (e.g., 'en', 'pt-br')
    langDir: './src/lang', // Path to language files
    buttons: [
        'h1', 'h2', 'h3', '|', 'bold', 'italic', 'strikethrough', '|',
        'ul', 'ol', 'checklist', 'hr', '|',
        'link', 'image', 'code', 'codeblock', '|',
        'table', '|',
        'clear', 'copyMarkdown', 'copyHtml', '|', 'preview'
    ], // Customize toolbar buttons
    placeholder: 'Start typing...', // Placeholder text
    autoPreview: true, // Enable auto-preview on load
});

// Get Markdown content
const markdownContent = editor.getMarkdown();
console.log(markdownContent);

// Set Markdown content
editor.setMarkdown('New *content* for the editor.');

// Get HTML content
const htmlContent = editor.getHTML();
console.log(htmlContent);
```

## Button Configuration
You can customize the buttons displayed in the toolbar by passing an array of button keys to the `buttons` option. The available buttons are:

*   `h1`, `h2`, `h3`
*   `bold`, `italic`, `strikethrough`
*   `ol`, `ul`, `checklist`
*   `hr`
*   `link`, `image`
*   `code`, `codeblock`
*   `table`
*   `clear`
*   `copyMarkdown`, `copyHtml`
*   `preview`

Use `|` to add a separator between buttons.

## Contributing
Contributions are welcome! If you find a bug or have a feature request, please open an issue. If you'd like to contribute code, please fork the repository and submit a pull request.

## License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

## Support the Project

If you find this editor useful, please consider supporting its development. Your contribution helps in dedicating more time to new features, improvements, and maintenance.

<a href="https://ko-fi.com/pedropaulo" target="_blank">
    <img src="https://storage.ko-fi.com/cdn/kofi2.png?v=3" alt="Buy Me a Coffee at ko-fi.com" style="height: 45px !important; width: auto !important;">
</a>