import {
  Bold,
  Check,
  Columns2,
  Eye,
  FilePlus2,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PenLine,
  Quote,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { formatFrenchDate } from '../../i18n/locale';
import { apiPost } from '../../lib/api';
import {
  applyEditorFormatting,
  countArticleMetrics,
  insertImageMarkdown,
  type EditorInsertAction,
} from '../../shared/markdown';
import type {
  Article,
  ArticleStatus,
  Author,
  CategoryItem,
  EditorialCategory,
  MediaAsset,
  UserRole,
} from '../../shared/types';
import {
  calculateReadingTime,
  canPublishContent,
  extractTableOfContents,
  sanitizeSlug,
} from '../../shared/validation';
import { MarkdownArticleBody } from '../MarkdownArticleBody';

interface ArticleEditorProps {
  article: Partial<Article>;
  onChange: (next: Partial<Article>) => void;
  onSubmit: (e: React.FormEvent, overrideStatus?: ArticleStatus) => Promise<void>;
  onCancel: () => void;
  role: UserRole;
  categories: CategoryItem[];
  authors: Author[];
  media: MediaAsset[];
  onMediaAdded: (asset: MediaAsset) => void;
  notify: (msg: string, isError?: boolean) => void;
}

type EditorViewMode = 'edit' | 'split' | 'preview';

const QUICK_TAGS = [
  'Maroc–France',
  'Diplomatie citoyenne',
  'Culture',
  'Jeunesse',
  'Entrepreneuriat',
  'Sport',
  'Solidarité',
  'Almanach',
];

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function ArticleEditor({
  article,
  onChange,
  onSubmit,
  onCancel,
  role,
  categories,
  authors,
  media,
  onMediaAdded,
  notify,
}: ArticleEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const inlineFileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<EditorViewMode>('edit');
  const [slugTouched, setSlugTouched] = useState(Boolean(article.id || article.slug));
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Media modals (for cover photo gallery or inserting photo into article content)
  const [mediaModalTarget, setMediaModalTarget] = useState<'cover' | 'inline' | null>(
    null
  );
  const [inlineImgUrl, setInlineImgUrl] = useState('');
  const [inlineImgAlt, setInlineImgAlt] = useState('');
  const [inlineImgCaption, setInlineImgCaption] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [selectionSnap, setSelectionSnap] = useState<{ start: number; end: number }>({
    start: (article.content || '').length,
    end: (article.content || '').length,
  });

  const content = article.content || '';
  const metrics = countArticleMetrics(content);
  const readingMinutes = calculateReadingTime(content);
  const toc = extractTableOfContents(content);
  const canPublish = canPublishContent(role);
  const currentAuthor =
    authors.find((a) => a.id === article.authorId) || authors[0];

  const categoryList: Article['category'][] =
    categories.length > 0
      ? categories.map((c) => c.name)
      : [
          'Actualité',
          'Communiqué',
          'Tribune',
          'Édito',
          'Portrait',
          'Revue de presse',
        ];

  const saveSelectionSnapshot = () => {
    const el = textareaRef.current;
    if (!el) return;
    setSelectionSnap({
      start: el.selectionStart ?? content.length,
      end: el.selectionEnd ?? content.length,
    });
  };

  const runToolbarAction = (action: EditorInsertAction) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : selectionSnap.start;
    const end = el ? el.selectionEnd : selectionSnap.end;
    const res = applyEditorFormatting(content, start, end, action);
    onChange({ ...article, content: res.nextValue });
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(
          res.nextSelectionStart,
          res.nextSelectionEnd
        );
      }
    });
  };

  const insertPhotoIntoContent = (url: string, alt: string, caption?: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const res = insertImageMarkdown(
      content,
      selectionSnap.start,
      selectionSnap.end,
      {
        url: cleanUrl,
        alt: alt.trim() || 'Illustration éditoriale',
        caption: caption?.trim() || undefined,
      }
    );
    onChange({ ...article, content: res.nextValue });
    setMediaModalTarget(null);
    setInlineImgUrl('');
    setInlineImgAlt('');
    setInlineImgCaption('');
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(
          res.nextSelectionStart,
          res.nextSelectionEnd
        );
      }
    });
  };

  const uploadImageFile = async (
    file: File,
    purpose: 'cover' | 'inline',
    customAlt?: string,
    customCaption?: string
  ) => {
    if (file.size > 3 * 1024 * 1024) {
      notify('L’image dépasse la limite de 3 Mo.', true);
      return;
    }
    setUploadingMedia(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
        reader.readAsDataURL(file);
      });

      const baseTitle = file.name.replace(/\.[^.]+$/, '') || 'photo-alliage';
      const altText = customAlt?.trim() || article.title?.trim() || baseTitle;
      const res = await apiPost<{ media: MediaAsset }>('/api/admin/media', {
        title: baseTitle,
        alt: altText,
        dataUrl,
      });
      onMediaAdded(res.media);
      if (purpose === 'cover') {
        onChange({
          ...article,
          imageUrl: res.media.url,
          imageAlt: article.imageAlt || res.media.alt,
        });
        notify('Photo de couverture importée et sélectionnée.');
      } else {
        insertPhotoIntoContent(res.media.url, altText, customCaption);
        notify('Photo importée et insérée dans l’article.');
      }
    } catch (err: unknown) {
      const msg =
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : 'Impossible d’importer l’image.';
      notify(msg, true);
    } finally {
      setUploadingMedia(false);
    }
  };

  const addTag = (raw: string) => {
    const clean = raw.trim().replace(/^#/, '');
    if (!clean) return;
    const current = article.tags || [];
    if (!current.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      onChange({ ...article, tags: [...current, clean] });
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    onChange({
      ...article,
      tags: (article.tags || []).filter((t) => t !== tag),
    });
  };

  const applyEditorialTemplate = () => {
    const sample = [
      '# Grand titre de l’analyse',
      '',
      'Présentez ici les enjeux principaux de la publication. Vous pouvez mettre en valeur des passages en **gras**, ajouter des *nuances en italique* ou insérer des liens utiles vers [ALLIAGE](https://alliage.net).',
      '',
      '## 1. Constats et contexte franco-marocain',
      '',
      '- Premier élément factuel observé sur le terrain',
      '- Deuxième axe de coopération entre Paris et Rabat',
      '',
      '> « Les traités se signent entre États. Les relations durables se tissent entre les personnes. »',
      '',
      '## 2. Propositions et perspectives',
      '',
      ':::encadre À retenir',
      'Synthèse opérationnelle des prochaines étapes ou recommandations du réseau.',
      ':::',
      '',
      '### Prochaines échéances',
      '',
      '1. Mobilisation des acteurs et partenaires',
      '2. Suivi des réalisations et publication des résultats',
    ].join('\n');
    onChange({ ...article, content: sample });
  };

  const handleFormSubmit = async (
    e: React.FormEvent,
    overrideStatus?: ArticleStatus
  ) => {
    e.preventDefault();
    const targetStatus = overrideStatus || article.status || 'draft';
    if (targetStatus === 'scheduled' && !article.scheduledAt) {
      notify(
        'Veuillez définir une date et heure de mise en ligne programmée.',
        true
      );
      document.getElementById('art-scheduled-at')?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSubmit(e, overrideStatus);
    } finally {
      setSaving(false);
    }
  };

  const renderLivePreview = () => (
    <div className="border border-slate-200 bg-white p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060] border-b border-slate-100 pb-4">
        <span className="font-semibold text-[#C40406]">
          {article.category || 'Actualité'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {article.publishedAt
            ? formatFrenchDate(article.publishedAt)
            : 'Date à définir'}
        </span>
        {article.location && (
          <>
            <span aria-hidden="true">·</span>
            <span>{article.location}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>{currentAuthor?.name || 'La rédaction ALLIAGE'}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{readingMinutes} min de lecture</span>
      </div>

      <div>
        <h3 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight text-[#090C14]">
          {article.title || 'Titre de votre article'}
        </h3>
        {article.subtitle && (
          <p className="mt-2 font-serif text-lg italic text-[#074FA9]">
            {article.subtitle}
          </p>
        )}
        {article.excerpt && (
          <p className="mt-4 text-base leading-relaxed text-[#4A5060]">
            {article.excerpt}
          </p>
        )}
        {article.tags && article.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {article.tags.map((t) => (
              <span
                key={t}
                className="border border-slate-200 bg-[#F7F8FA] px-2 py-0.5 text-[11px] text-[#4A5060]"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {article.imageUrl && (
        <figure className="overflow-hidden border border-slate-200 bg-[#F7F8FA]">
          <img
            src={article.imageUrl}
            alt={article.imageAlt || article.title || 'Aperçu couverture'}
            className="aspect-[16/9] w-full object-cover"
          />
          {article.imageCaption && (
            <figcaption className="border-t border-slate-200 bg-white px-3.5 py-2 text-xs text-[#4A5060]">
              {article.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {toc.length >= 2 && (
        <div className="border border-slate-200 bg-[#F7F8FA] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#4A5060]">
            Sommaire automatique ({toc.length} entrées)
          </p>
          <ol className="mt-2 space-y-1 text-xs text-[#090C14]">
            {toc.map((t, i) => (
              <li
                key={`${t.id}-${i}`}
                className={
                  t.level === 1 ? 'font-semibold' : t.level === 2 ? 'pl-2' : 'pl-5 text-[#4A5060]'
                }
              >
                {t.title}
              </li>
            ))}
          </ol>
        </div>
      )}

      <MarkdownArticleBody content={content} />

      {article.sources && article.sources.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
            Sources et références
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#4A5060]">
            {article.sources.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const slugPreview =
    article.slug || sanitizeSlug(article.title || 'nouvel-article') || 'article';

  return (
    <form onSubmit={(e) => handleFormSubmit(e)} className="mt-6 space-y-6">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#074FA9]">
            {article.id ? 'Modifier l’article' : 'Studio éditorial · Nouvel article'}
          </span>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#4A5060]">
            <span>{metrics.words} {metrics.words > 1 ? 'mots' : 'mot'}</span>
            <span>·</span>
            <span className="text-[#074FA9]">~{readingMinutes} min</span>
            <span>·</span>
            <span>{metrics.headings} {metrics.headings > 1 ? 'titres' : 'titre'}</span>
            <span>·</span>
            <span>{metrics.images} photo(s) dans le texte</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div
            className="inline-flex border border-slate-300 bg-[#F7F8FA]"
            role="group"
            aria-label="Mode d’affichage de l’éditeur"
          >
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 px-3 sm:px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'edit'
                  ? 'bg-[#074FA9] text-white'
                  : 'text-[#4A5060] hover:text-[#090C14]'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Éditeur</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`hidden xl:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border-x border-slate-300 ${
                viewMode === 'split'
                  ? 'bg-[#074FA9] text-white'
                  : 'text-[#4A5060] hover:text-[#090C14]'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Vue partagée</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 px-3 sm:px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'preview'
                  ? 'bg-[#074FA9] text-white'
                  : 'text-[#4A5060] hover:text-[#090C14]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Aperçu lecteur</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
          >
            Annuler
          </button>
        </div>
      </div>

      {/* Main Studio Body */}
      {viewMode === 'preview' ? (
        <div className="mx-auto max-w-3xl">{renderLivePreview()}</div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            viewMode === 'split' ? 'xl:grid-cols-12' : 'lg:grid-cols-12'
          }`}
        >
          {/* Left / Main Writing Column */}
          <div
            className={`space-y-5 ${
              viewMode === 'split' ? 'xl:col-span-6' : 'lg:col-span-8'
            }`}
          >
            {/* Title + Subtitle + Custom Slug */}
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-5 space-y-4">
              <div>
                <label
                  htmlFor="art-title"
                  className="block text-xs font-semibold text-[#090C14]"
                >
                  Titre de l’article *
                </label>
                <input
                  id="art-title"
                  type="text"
                  required
                  placeholder="Ex. Audience au Palais Royal de Rabat : dix-huit propositions..."
                  value={article.title || ''}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    onChange({
                      ...article,
                      title: nextTitle,
                      slug: slugTouched
                        ? article.slug
                        : sanitizeSlug(nextTitle),
                    });
                  }}
                  className="mt-1.5 w-full border border-slate-300 bg-white px-3.5 py-2.5 font-serif text-lg font-semibold text-[#090C14] focus:border-[#074FA9] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="art-subtitle"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Sous-titre / Accroche éditoriale
                  </label>
                  <input
                    id="art-subtitle"
                    type="text"
                    placeholder="Sous-titre complémentaire affiché sous le H1..."
                    value={article.subtitle || ''}
                    onChange={(e) =>
                      onChange({ ...article, subtitle: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs focus:border-[#074FA9] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="art-slug"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Permalien URL (/actualites/...)
                  </label>
                  <input
                    id="art-slug"
                    type="text"
                    placeholder="mon-article-alliage"
                    value={article.slug || ''}
                    onChange={(e) => {
                      setSlugTouched(true);
                      onChange({
                        ...article,
                        slug: sanitizeSlug(e.target.value),
                      });
                    }}
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-2 font-mono text-base sm:text-xs text-[#074FA9] focus:border-[#074FA9] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="art-excerpt"
                  className="block text-xs font-medium text-[#090C14]"
                >
                  Introduction / Chapô (affiché sur les cartes et en tête d’article)
                </label>
                <textarea
                  id="art-excerpt"
                  rows={2}
                  placeholder="Résumé éditorial concis de 2 à 3 phrases..."
                  value={article.excerpt || ''}
                  onChange={(e) =>
                    onChange({ ...article, excerpt: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:outline-none"
                />
              </div>
            </div>

            {/* Rich Content Editor + Toolbar */}
            <div className="border border-slate-200 bg-white">
              <div className="border-b border-slate-200 bg-[#F7F8FA] px-3 py-2 space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:justify-between md:gap-2">
                <div
                  className="-mx-3 px-3 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1.5 md:mx-0 md:px-0 md:flex-wrap"
                  role="toolbar"
                  aria-label="Outils de mise en forme du contenu"
                >
                  <button
                    type="button"
                    title="Grand titre (H1)"
                    aria-label="Grand titre H1"
                    onClick={() => runToolbarAction('h1')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Heading1 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Titre de section (H2)"
                    aria-label="Titre de section H2"
                    onClick={() => runToolbarAction('h2')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Heading2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Sous-titre (H3)"
                    aria-label="Sous-titre H3"
                    onClick={() => runToolbarAction('h3')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Heading3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Intertitre (H4)"
                    aria-label="Intertitre H4"
                    onClick={() => runToolbarAction('h4')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Heading4 className="h-4 w-4" />
                  </button>

                  <span className="mx-1 h-5 w-px shrink-0 bg-slate-300" aria-hidden="true" />

                  <button
                    type="button"
                    title="Gras (Ctrl+B)"
                    aria-label="Mettre en gras"
                    onClick={() => runToolbarAction('bold')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Italique (Ctrl+I)"
                    aria-label="Mettre en italique"
                    onClick={() => runToolbarAction('italic')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Insérer un lien"
                    aria-label="Insérer un lien"
                    onClick={() => runToolbarAction('link')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>

                  <span className="mx-1 h-5 w-px shrink-0 bg-slate-300" aria-hidden="true" />

                  <button
                    type="button"
                    title="Liste à puces"
                    aria-label="Liste à puces"
                    onClick={() => runToolbarAction('ul')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Liste numérotée"
                    aria-label="Liste numérotée"
                    onClick={() => runToolbarAction('ol')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Citation"
                    aria-label="Insérer une citation"
                    onClick={() => runToolbarAction('quote')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Quote className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Encadré À retenir"
                    aria-label="Insérer un encadré À retenir"
                    onClick={() => runToolbarAction('callout')}
                    className="inline-flex h-10 md:h-8 shrink-0 items-center gap-1 border border-slate-200 bg-white px-2.5 md:px-2 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#074FA9]" />
                    <span>Encadré</span>
                  </button>
                  <button
                    type="button"
                    title="Ligne de séparation"
                    aria-label="Insérer une ligne de séparation"
                    onClick={() => runToolbarAction('divider')}
                    className="inline-flex h-10 w-10 md:h-8 md:w-8 shrink-0 items-center justify-center border border-slate-200 bg-white text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>

                  <span className="mx-1 h-5 w-px shrink-0 bg-slate-300" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      saveSelectionSnapshot();
                      setMediaModalTarget('inline');
                    }}
                    className="inline-flex h-10 md:h-8 shrink-0 items-center gap-1.5 border border-[#074FA9] bg-[#074FA9] px-3 md:px-2.5 text-xs font-medium text-white hover:bg-[#053B80]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Photo dans le texte</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={applyEditorialTemplate}
                  className="inline-flex min-h-[40px] md:min-h-[32px] shrink-0 items-center gap-1 border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-[#4A5060] hover:border-[#074FA9] hover:text-[#074FA9]"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Modèle structuré</span>
                </button>
              </div>

              <label htmlFor="art-content" className="sr-only">
                Corps de l’article
              </label>
              <textarea
                id="art-content"
                ref={textareaRef}
                rows={16}
                required
                value={content}
                onSelect={saveSelectionSnapshot}
                onClick={saveSelectionSnapshot}
                onKeyUp={saveSelectionSnapshot}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
                    e.preventDefault();
                    runToolbarAction('bold');
                  } else if (
                    (e.metaKey || e.ctrlKey) &&
                    e.key.toLowerCase() === 'i'
                  ) {
                    e.preventDefault();
                    runToolbarAction('italic');
                  }
                }}
                onChange={(e) =>
                  onChange({ ...article, content: e.target.value })
                }
                placeholder="Rédigez votre article avec la barre ci-dessus (# H1, ## H2, ### H3, photos, citations, listes, encadrés)..."
                className="w-full px-3 sm:px-4 py-3 font-mono text-base sm:text-xs leading-relaxed text-[#090C14] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F7F8FA] px-3 py-2 text-[11px] text-[#4A5060]">
                <span>
                  Syntaxes supportées : <code># H1</code> · <code>## H2</code> ·{' '}
                  <code>### H3</code> · <code>**gras**</code> ·{' '}
                  <code>*italique*</code> · <code>![alt|légende](url)</code>
                </span>
                <span>
                  Sommaire généré dès 2 titres (# / ## / ###)
                </span>
              </div>
            </div>

            {/* Sources + SEO Preview Card */}
            <div className="border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
              <div>
                <label
                  htmlFor="art-sources"
                  className="block text-xs font-medium text-[#090C14]"
                >
                  Sources &amp; références vérifiées (une par ligne)
                </label>
                <textarea
                  id="art-sources"
                  rows={2}
                  placeholder="Ex. Communiqué officiel ALLIAGE, 20 octobre 2026"
                  value={(article.sources || []).join('\n')}
                  onChange={(e) =>
                    onChange({
                      ...article,
                      sources: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-base sm:text-xs focus:border-[#074FA9] focus:outline-none"
                />
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                  Référencement SEO &amp; aperçu moteur de recherche
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="art-seo-title" className="font-medium">
                        Titre SEO
                      </label>
                      <span className="font-mono text-[10px] text-[#4A5060]">
                        {(article.seoTitle || article.title || '').length}/65
                      </span>
                    </div>
                    <input
                      id="art-seo-title"
                      type="text"
                      placeholder={article.title || 'Titre affiché sur Google'}
                      value={article.seoTitle || ''}
                      onChange={(e) =>
                        onChange({ ...article, seoTitle: e.target.value })
                      }
                      className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="art-seo-desc" className="font-medium">
                        Meta Description SEO
                      </label>
                      <span className="font-mono text-[10px] text-[#4A5060]">
                        {(article.seoDescription || article.excerpt || '').length}/160
                      </span>
                    </div>
                    <input
                      id="art-seo-desc"
                      type="text"
                      placeholder={article.excerpt || 'Description courte pour les résultats'}
                      value={article.seoDescription || ''}
                      onChange={(e) =>
                        onChange({ ...article, seoDescription: e.target.value })
                      }
                      className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="art-seo-canonical" className="font-medium">
                        URL canonique (Canonical URL — optionnel)
                      </label>
                      <span className="text-[10px] text-[#4A5060]">
                        Par défaut : /actualites/{slugPreview}
                      </span>
                    </div>
                    <input
                      id="art-seo-canonical"
                      type="text"
                      placeholder={`https://alliage.net/actualites/${slugPreview}`}
                      value={article.canonicalUrl || ''}
                      onChange={(e) =>
                        onChange({ ...article, canonicalUrl: e.target.value })
                      }
                      className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-3 py-1.5 font-mono text-base sm:text-xs text-[#074FA9]"
                    />
                  </div>
                </div>

                {/* Live SERP Preview */}
                <div className="border border-slate-200 bg-[#F7F8FA] p-3">
                  <p className="font-mono text-[11px] text-[#04762D] truncate">
                    {article.canonicalUrl?.trim()
                      ? article.canonicalUrl.trim()
                      : `https://alliage.net/actualites/${slugPreview}`}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#074FA9] truncate">
                    {article.seoTitle || article.title || 'Titre de la publication — ALLIAGE'}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#4A5060]">
                    {article.seoDescription ||
                      article.excerpt ||
                      'La méta-description apparaît ici dans les résultats de recherche et partages sociaux.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Split Preview OR Editorial Sidebar */}
          {viewMode === 'split' ? (
            <div className="xl:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5060]">
                Prévisualisation en direct
              </p>
              <div className="max-h-[820px] overflow-y-auto border border-slate-200 bg-[#F7F8FA] p-3">
                {renderLivePreview()}
              </div>
            </div>
          ) : (
            <aside className="lg:col-span-4 space-y-5">
              {/* Cover Photo Card */}
              <div className="border border-slate-200 bg-[#F7F8FA] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                    Photo principale (Couverture)
                  </p>
                </div>

                {article.imageUrl ? (
                  <div className="overflow-hidden border border-slate-200 bg-white">
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt || 'Photo de couverture'}
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/9] items-center justify-center border border-dashed border-slate-300 bg-white text-xs text-[#4A5060]">
                    Aucune image sélectionnée
                  </div>
                )}

                <input
                  ref={coverFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadImageFile(file, 'cover');
                    e.target.value = '';
                  }}
                />

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => coverFileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center gap-1.5 border border-[#074FA9] bg-[#074FA9] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#053B80] disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingMedia ? 'Import...' : 'Importer photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaModalTarget('cover')}
                    className="inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#090C14] hover:border-[#074FA9]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Médiathèque ({media.length})</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="art-cover-url"
                    className="block text-[11px] font-medium text-[#4A5060]"
                  >
                    Ou coller une URL d’image
                  </label>
                  <input
                    id="art-cover-url"
                    type="text"
                    placeholder="https://... ou /uploads/..."
                    value={article.imageUrl || ''}
                    onChange={(e) =>
                      onChange({ ...article, imageUrl: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-cover-alt"
                    className="block text-[11px] font-medium text-[#4A5060]"
                  >
                    Texte alternatif (accessibilité &amp; SEO)
                  </label>
                  <input
                    id="art-cover-alt"
                    type="text"
                    placeholder="Description factuelle de l’image..."
                    value={article.imageAlt || ''}
                    onChange={(e) =>
                      onChange({ ...article, imageAlt: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-cover-caption"
                    className="block text-[11px] font-medium text-[#4A5060]"
                  >
                    Légende / Crédit photo (affichée sous la photo)
                  </label>
                  <input
                    id="art-cover-caption"
                    type="text"
                    placeholder="Ex. Rencontre de travail à Rabat — © ALLIAGE"
                    value={article.imageCaption || ''}
                    onChange={(e) =>
                      onChange({ ...article, imageCaption: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>
              </div>

              {/* Classification & Attribution */}
              <div className="border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                  Classification &amp; attribution
                </p>

                <div>
                  <label htmlFor="art-category" className="block text-xs font-medium">
                    Catégorie éditoriale
                  </label>
                  <select
                    id="art-category"
                    value={article.category || 'Actualité'}
                    onChange={(e) =>
                      onChange({
                        ...article,
                        category: e.target.value as EditorialCategory,
                      })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-2 text-base sm:text-xs"
                  >
                    {categoryList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="art-author" className="block text-xs font-medium">
                    Auteur / Signature
                  </label>
                  <select
                    id="art-author"
                    value={article.authorId || authors[0]?.id || 'auth-1'}
                    onChange={(e) =>
                      onChange({ ...article, authorId: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-2 text-base sm:text-xs"
                  >
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="art-location" className="block text-xs font-medium">
                    Lieu / Dateline (optionnel)
                  </label>
                  <input
                    id="art-location"
                    type="text"
                    placeholder="Ex. Rabat — Paris"
                    value={article.location || ''}
                    onChange={(e) =>
                      onChange({ ...article, location: e.target.value })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>

                {/* Tags / Mots-clés */}
                <div>
                  <label htmlFor="art-tag-input" className="block text-xs font-medium">
                    Mots-clés / Étiquettes
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="art-tag-input"
                      type="text"
                      placeholder="Ajouter un mot-clé..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addTag(tagInput);
                        }
                      }}
                      className="min-h-[44px] sm:min-h-[36px] flex-1 min-w-0 border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(tagInput)}
                      className="min-h-[44px] sm:min-h-[36px] shrink-0 border border-slate-300 bg-[#F7F8FA] px-3 sm:px-2.5 py-1.5 text-xs font-medium hover:border-[#074FA9]"
                    >
                      Ajouter
                    </button>
                  </div>
                  {(article.tags || []).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(article.tags || []).map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 border border-[#074FA9]/30 bg-[#F7F8FA] px-2 py-0.5 text-[11px] font-medium text-[#090C14]"
                        >
                          <span>#{t}</span>
                          <button
                            type="button"
                            onClick={() => removeTag(t)}
                            aria-label={`Retirer le mot-clé ${t}`}
                            className="inline-flex h-7 w-7 sm:h-4 sm:w-4 items-center justify-center text-[#4A5060] hover:text-[#C40406]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_TAGS.filter(
                      (qt) => !(article.tags || []).includes(qt)
                    )
                      .slice(0, 5)
                      .map((qt) => (
                        <button
                          key={qt}
                          type="button"
                          onClick={() => addTag(qt)}
                          className="min-h-[36px] sm:min-h-0 border border-slate-200 px-2.5 sm:px-1.5 py-1 sm:py-0.5 text-[11px] sm:text-[10px] text-[#4A5060] hover:border-[#074FA9] hover:text-[#074FA9]"
                        >
                          + {qt}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* Publication Workflow */}
              <div className="border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                  Publication &amp; diffusion
                </p>

                <div>
                  <label htmlFor="art-status" className="block text-xs font-medium">
                    Statut éditorial
                  </label>
                  <select
                    id="art-status"
                    disabled={!canPublish}
                    value={article.status || 'draft'}
                    onChange={(e) =>
                      onChange({
                        ...article,
                        status: e.target.value as ArticleStatus,
                      })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-2 text-base sm:text-xs disabled:bg-slate-100"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="scheduled">Programmé</option>
                    <option value="published">Publié</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="art-published-at" className="block text-xs font-medium">
                    Date de publication
                  </label>
                  <input
                    id="art-published-at"
                    type="datetime-local"
                    value={toDatetimeLocalValue(article.publishedAt)}
                    onChange={(e) =>
                      onChange({
                        ...article,
                        publishedAt: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      })
                    }
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="art-scheduled-at" className="block text-xs font-medium">
                    Mise en ligne programmée{' '}
                    {article.status === 'scheduled' ? (
                      <span className="text-[#C40406]">(requise) *</span>
                    ) : (
                      <span className="text-[#4A5060]">(optionnel)</span>
                    )}
                  </label>
                  <input
                    id="art-scheduled-at"
                    type="datetime-local"
                    required={article.status === 'scheduled'}
                    value={toDatetimeLocalValue(article.scheduledAt)}
                    onChange={(e) =>
                      onChange({
                        ...article,
                        scheduledAt: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      })
                    }
                    className={`mt-1 min-h-[44px] sm:min-h-[36px] w-full border px-2.5 py-1.5 text-base sm:text-xs ${
                      article.status === 'scheduled' && !article.scheduledAt
                        ? 'border-[#C40406]'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <label className="flex min-h-[44px] items-center gap-2.5 pt-1 text-xs font-medium text-[#090C14] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(article.featured)}
                    onChange={(e) =>
                      onChange({ ...article, featured: e.target.checked })
                    }
                    className="h-5 w-5 sm:h-4 sm:w-4 accent-[#074FA9]"
                  />
                  <span>Mettre à la une sur Actualités</span>
                </label>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Bottom Save Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 border-t border-slate-200 pt-4">
        <p className="text-xs text-[#4A5060]">
          {canPublish
            ? 'Vous pouvez enregistrer en brouillon ou publier directement sur le portail.'
            : 'Votre rôle Contributeur enregistre vos articles en brouillon pour relecture.'}
        </p>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleFormSubmit(e, 'draft')}
            className="min-h-[44px] w-full sm:w-auto border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50 disabled:opacity-60"
          >
            Enregistrer en brouillon
          </button>
          {canPublish && article.status !== 'published' && (
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleFormSubmit(e, 'published')}
              className="min-h-[44px] w-full sm:w-auto bg-[#04762D] px-4 py-2 text-xs font-medium text-white hover:bg-[#035E23] disabled:opacity-60"
            >
              Publier maintenant
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] w-full sm:w-auto bg-[#074FA9] px-5 py-2 text-xs font-medium text-white hover:bg-[#053B80] disabled:opacity-60"
          >
            {saving ? 'Enregistrement...' : 'Enregistrer l’article'}
          </button>
        </div>
      </div>

      {/* Media Picker & Photo Insertion Modal */}
      {mediaModalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C14]/50 p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            mediaModalTarget === 'cover'
              ? 'Choisir la photo principale'
              : 'Insérer une photo dans l’article'
          }
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-slate-200 bg-white p-4 sm:p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#074FA9]">
                  Médiathèque &amp; Import photo
                </p>
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#090C14]">
                  {mediaModalTarget === 'cover'
                    ? 'Choisir la photo de couverture'
                    : 'Insérer une image dans le corps de l’article'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMediaModalTarget(null)}
                aria-label="Fermer"
                className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center border border-slate-200 text-[#4A5060] hover:text-[#090C14]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mediaModalTarget === 'inline' && (
              <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-[#F7F8FA] p-3.5 sm:p-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#090C14]">
                    Texte alternatif (Alt)
                  </label>
                  <input
                    type="text"
                    placeholder="Description de la scène..."
                    value={inlineImgAlt}
                    onChange={(e) => setInlineImgAlt(e.target.value)}
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#090C14]">
                    Légende affichée sous la photo (optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex. Conférence inaugurale — © ALLIAGE"
                    value={inlineImgCaption}
                    onChange={(e) => setInlineImgCaption(e.target.value)}
                    className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="URL directe (https://... ou /uploads/...)"
                    value={inlineImgUrl}
                    onChange={(e) => setInlineImgUrl(e.target.value)}
                    className="min-h-[44px] sm:min-h-[36px] w-full sm:flex-1 border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                  <button
                    type="button"
                    disabled={!inlineImgUrl.trim()}
                    onClick={() =>
                      insertPhotoIntoContent(
                        inlineImgUrl,
                        inlineImgAlt,
                        inlineImgCaption
                      )
                    }
                    className="min-h-[44px] sm:min-h-[36px] shrink-0 bg-[#074FA9] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    Insérer cette URL
                  </button>
                </div>
              </div>
            )}

            {/* Direct Device Upload */}
            <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-slate-300 bg-[#F7F8FA] p-4">
              <div>
                <p className="text-xs font-semibold text-[#090C14]">
                  Importer une nouvelle photo depuis votre ordinateur
                </p>
                <p className="text-[11px] text-[#4A5060]">
                  Formats PNG, JPEG, WebP ou SVG jusqu’à 3 Mo. Enregistrée automatiquement dans la médiathèque.
                </p>
              </div>
              <input
                ref={inlineFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    uploadImageFile(
                      file,
                      mediaModalTarget,
                      inlineImgAlt,
                      inlineImgCaption
                    );
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={() => inlineFileInputRef.current?.click()}
                className="inline-flex min-h-[44px] sm:min-h-[36px] w-full sm:w-auto items-center justify-center gap-1.5 bg-[#074FA9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#053B80] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingMedia ? 'Téléversement...' : 'Choisir un fichier'}
                </span>
              </button>
            </div>

            {/* Visual Grid from Media Library */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5060]">
                Médiathèque ALLIAGE ({media.length}) — cliquer pour sélectionner
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {media.map((m) => {
                  const isSelected =
                    mediaModalTarget === 'cover' && article.imageUrl === m.url;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        if (mediaModalTarget === 'cover') {
                          onChange({
                            ...article,
                            imageUrl: m.url,
                            imageAlt: article.imageAlt || m.alt,
                          });
                          setMediaModalTarget(null);
                        } else {
                          insertPhotoIntoContent(
                            m.url,
                            inlineImgAlt || m.alt,
                            inlineImgCaption || m.title
                          );
                        }
                      }}
                      className={`group text-left border p-1.5 transition-colors ${
                        isSelected
                          ? 'border-[#074FA9] bg-[#F7F8FA]'
                          : 'border-slate-200 bg-white hover:border-[#074FA9]'
                      }`}
                    >
                      <div className="relative overflow-hidden bg-slate-100">
                        <img
                          src={m.url}
                          alt={m.alt}
                          className="aspect-[4/3] w-full object-cover"
                        />
                        {isSelected && (
                          <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center bg-[#074FA9] text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-[11px] font-medium text-[#090C14] group-hover:text-[#074FA9]">
                        {m.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
