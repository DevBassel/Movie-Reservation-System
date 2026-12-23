import fs from 'node:fs';
import path from 'node:path';
import Handlebars from 'handlebars';

Handlebars.registerHelper('formatDateTime', (value: unknown) => {
  if (!value) return 'TBA';

  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString('en-US', {
    timeZone: 'Africa/Cairo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
});

const viewsDir = path.join(__dirname, '..', 'views');
const layoutPath = path.join(__dirname, '..', 'layouts', 'layout.hbs');
const compiledTemplates = new Map<
  string,
  ReturnType<typeof Handlebars.compile>
>();

const compileTemplate = (filePath: string) => {
  const cached = compiledTemplates.get(filePath);
  if (cached) return cached;

  const source = fs.readFileSync(filePath, 'utf8');
  const compiled = Handlebars.compile(source);
  compiledTemplates.set(filePath, compiled);
  return compiled;
};

export const renderEmailTemplate = (
  templateName: string,
  context: Record<string, unknown>,
) => {
  const body = compileTemplate(path.join(viewsDir, `${templateName}.hbs`))(
    context,
  );
  const layout = compileTemplate(layoutPath);

  return layout({
    ...context,
    accent: context.accent ?? '#f43f5e',
    content: body,
  });
};
