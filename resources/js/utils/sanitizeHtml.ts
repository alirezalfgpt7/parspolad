import DOMPurify from 'dompurify';

const allowedTags = [
  'a', 'blockquote', 'br', 'caption', 'code', 'dd', 'div', 'dl', 'dt', 'em',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'img', 'li', 'ol', 'p', 'pre',
  'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'th', 'thead',
  'tr', 'u', 'ul',
];

const allowedAttributes = [
  'alt', 'class', 'colspan', 'height', 'href', 'loading', 'rel', 'rowspan',
  'src', 'style', 'target', 'title', 'width',
];

const allowedStyleProperties = new Set([
  'background',
  'background-color',
  'border',
  'border-block',
  'border-block-color',
  'border-block-style',
  'border-block-width',
  'border-color',
  'border-radius',
  'border-style',
  'border-width',
  'color',
  'display',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'height',
  'letter-spacing',
  'line-height',
  'list-style',
  'list-style-type',
  'margin',
  'margin-block',
  'margin-inline',
  'max-height',
  'max-width',
  'min-width',
  'opacity',
  'padding',
  'padding-block',
  'padding-inline',
  'text-align',
  'text-decoration',
  'text-indent',
  'text-transform',
  'vertical-align',
  'white-space',
  'width',
  'word-break',
]);

const unsafeCssValue = /url\s*\(|expression\s*\(|javascript\s*:|data\s*:|var\s*\(|@import|\\|\/\*|!important/i;
const allowedClassName = 'cms-[a-zA-Z0-9_-]+';
const allowedClass = new RegExp(`^${allowedClassName}$`);
const allowedSelectorToken = new RegExp(
  `^(?:${allowedTags.join('|')})(?:\\.${allowedClassName})?$|^\\.${allowedClassName}$`,
  'i',
);

const sanitizeCssDeclarations = (css: string): string => css
  .split(';')
  .flatMap((declaration) => {
    const separator = declaration.indexOf(':');
    if (separator < 1) return [];

    const property = declaration.slice(0, separator).trim().toLowerCase();
    const value = declaration.slice(separator + 1).trim();
    if (
      !allowedStyleProperties.has(property)
      || !value
      || unsafeCssValue.test(value)
      || !/^[#a-z0-9\s.,%()+/'"-]+$/i.test(value)
    ) {
      return [];
    }

    return [`${property}: ${value}`];
  })
  .join('; ');

const sanitizeStyleSheet = (css: string): string => {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
  const rules: string[] = [];
  let match: RegExpExecArray | null;
  let previousIndex = 0;

  while ((match = rulePattern.exec(source)) !== null) {
    if (source.slice(previousIndex, match.index).trim()) return '';
    previousIndex = rulePattern.lastIndex;

    const selectors = match[1].split(',').map((selector) => selector.trim());
    if (!selectors.length || selectors.some((selector) =>
      selector.split(/\s+/).some((token) => !allowedSelectorToken.test(token))
    )) {
      continue;
    }

    const declarations = sanitizeCssDeclarations(match[2]);
    if (!declarations) continue;

    rules.push(`${selectors.map((selector) => `.cms-rich-content ${selector}`).join(', ')} { ${declarations}; }`);
  }

  return source.slice(previousIndex).trim() ? '' : rules.join('\n');
};

export const sanitizeHtml = (html: string): string => {
  const styleSheets: string[] = [];
  const htmlWithoutStyleTags = html.replace(
    /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi,
    (_match, css: string) => {
      const safeCss = sanitizeStyleSheet(css);
      if (safeCss) styleSheets.push(safeCss);
      return '';
    },
  );
  const safeHtml = DOMPurify.sanitize(htmlWithoutStyleTags, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttributes,
    ALLOW_DATA_ATTR: false,
  });
  const template = document.createElement('template');
  template.innerHTML = safeHtml;

  template.content.querySelectorAll<HTMLElement>('*').forEach((element) => {
    const classNames = (element.getAttribute('class') ?? '')
      .split(/\s+/)
      .filter((className) => allowedClass.test(className));
    if (classNames.length) element.setAttribute('class', classNames.join(' '));
    else element.removeAttribute('class');

    const style = element.getAttribute('style');
    if (style !== null) {
      const safeStyle = sanitizeCssDeclarations(style);
      if (safeStyle) element.setAttribute('style', safeStyle);
      else element.removeAttribute('style');
    }
  });

  const styleMarkup = styleSheets.map((css) => `<style>${css}</style>`).join('');
  return `${styleMarkup}${template.innerHTML}`;
};
