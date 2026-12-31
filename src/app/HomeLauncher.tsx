import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Caption1,
  Input,
  Subtitle1,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@ui';
import {
  Dismiss16Regular,
  Search20Regular,
  Star16Filled,
  Star16Regular,
  Wrench24Filled,
} from '@ui';
import { useHref } from 'react-router-dom';
import { prefetchTool } from '../tools/registry';
import { useI18n } from '../i18n';
import { localiseManifest } from '../i18n/manifest';
import { tools } from '../tools/registry';
import { useUsage } from '../tools/usage';
import { ASSIGNABLE_CATEGORIES, type ToolCategory } from '../tools/categories';
import type { RegisteredTool } from '../tools/types';

const useStyles = makeStyles({
  cardText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  searchRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  search: {
    flex: '1 1 260px',
    maxWidth: '420px',
    minWidth: '220px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    padding: '48px 24px',
    textAlign: 'center',
    color: tokens.colorNeutralForeground3,
  },
  star: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    zIndex: 1,
  },
  starOn: {
    color: tokens.colorPaletteMarigoldForeground1,
  },
});

/**
 * One launcher card.
 *
 * The card is a container rather than a `<button>` because it holds two
 * independent affordances (open the tool, toggle favourite) and interactive
 * elements must not be nested. Keeping the whole surface clickable is handled
 * by making the link fill the card.
 */
function ToolCard({ tool }: { tool: RegisteredTool }) {
  const styles = useStyles();
  const { isFavorite, toggleFavorite } = useUsage();
  const { t, locale } = useI18n();
  const localised = localiseManifest(tool, locale);
  const href = useHref(`/tools/${tool.id}`);
  const Icon = tool.icon;
  const favorite = isFavorite(tool.id);

  return (
    <div className="wt-tool-card" data-category={tool.category}>
      <Button
        className={styles.star}
        appearance="subtle"
        size="small"
        icon={
          favorite ? (
            <Star16Filled className={styles.starOn} />
          ) : (
            <Star16Regular />
          )
        }
        onClick={() => toggleFavorite(tool.id)}
        aria-pressed={favorite}
        aria-label={
          favorite
            ? `${t('launcher.removeFavorite')} ${localised.name}`
            : `${t('launcher.addFavorite')} ${localised.name}`
        }
        title={favorite ? t('launcher.removeFavorite') : t('launcher.addFavorite')}
      />

      <a
        className="wt-tool-card__link"
        href={href}
        // Start fetching the tool's chunk as soon as the pointer or keyboard
        // focus arrives, so opening it usually needs no loading state.
        onMouseEnter={() => prefetchTool(tool.id)}
        onFocus={() => prefetchTool(tool.id)}
      >
        <div className="wt-tool-card__top">
          <span className="wt-tool-card__icon" aria-hidden>
            {Icon ? <Icon /> : <Wrench24Filled />}
          </span>
          <span className="wt-tool-card__meta">
            {t(`categories.${tool.category}` as never)}
          </span>
        </div>
        <div className={styles.cardText}>
          <Subtitle1>{localised.name}</Subtitle1>
          <Text className="wt-tool-card__desc" size={200}>{localised.description}</Text>
        </div>
        {localised.tags.length > 0 && (
          <div className={`${styles.tags} wt-tool-card__tags`}>
            {localised.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="wt-tag">
                {tag}
              </span>
            ))}
          </div>
        )}
      </a>
    </div>
  );
}

export function HomeLauncher() {
  const styles = useStyles();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ToolCategory | 'all'>('all');
  const searchRef = useRef<HTMLInputElement>(null);
  const { t } = useI18n();

  // `/` focuses the search box, matching the shortcut users expect on sites with
  // a single search field. Ignored while typing somewhere else so a slash in an
  // input is never swallowed.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const inCategory = (tool: (typeof tools)[number]) =>
      category === 'all' || tool.resolvedCategory === category;
    if (!needle) return tools.filter(inCategory);
    return tools.filter((tool) => inCategory(tool) &&
      // Search both languages' metadata: someone may type an English word
      // while the interface is Chinese, or the reverse.
      [
        tool.name,
        tool.description,
        tool.id,
        ...(tool.tags ?? []),
        ...(tool.translations?.['en-US']
          ? [
              tool.translations['en-US'].name ?? '',
              tool.translations['en-US'].description ?? '',
              ...(tool.translations['en-US'].tags ?? []),
            ]
          : []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [query, category]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tool of tools) {
      counts.set(tool.resolvedCategory, (counts.get(tool.resolvedCategory) ?? 0) + 1);
    }
    return counts;
  }, []);

  return (
    <div className="wt-page">
      <header className="wt-hero wt-hero--home">
        <Title2 as="h1">{t('launcher.title')}</Title2>
        <Text>{t('launcher.subtitle', { count: tools.length })}</Text>
      </header>

      <div className={styles.searchRow}>
        <div className={`${styles.search} wt-search-field`}>
          <Input
            ref={searchRef}
            value={query}
            onChange={(_, data) => setQuery(data.value)}
            placeholder={t('launcher.searchPlaceholder')}
            aria-label={t('launcher.searchLabel')}
            aria-keyshortcuts="/"
            contentBefore={<Search20Regular />}
            contentAfter={
              query !== '' ? (
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Dismiss16Regular />}
                  aria-label={t('launcher.clearSearch')}
                  title={t('launcher.clearSearch')}
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                />
              ) : undefined
            }
            type="search"
          />
        </div>
        <Caption1 aria-live="polite">
          {t('launcher.countOf', { shown: filtered.length, total: tools.length })}
        </Caption1>
      </div>

      <div className="wt-category-chips" role="group" aria-label={t('launcher.allCategories')}>
        <button
          type="button"
          className={`wt-chip${category === 'all' ? ' wt-chip--on' : ''}`}
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          {t('launcher.allCategories')} <i>{tools.length}</i>
        </button>
        {ASSIGNABLE_CATEGORIES.filter((item) => (categoryCounts.get(item.id) ?? 0) > 0).map((item) => (
          <button
            key={item.id}
            type="button"
            className={`wt-chip${category === item.id ? ' wt-chip--on' : ''}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {t(`categories.${item.id}` as never)} <i>{categoryCounts.get(item.id) ?? 0}</i>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <Wrench24Filled />
          <Subtitle1 as="h2">{t('launcher.noMatch')}</Subtitle1>
          <Text>{t('launcher.noMatchHint')}</Text>
          <Button appearance="secondary" onClick={() => setQuery('')} disabled={query === ''}>
            {t('launcher.clearSearch')}
          </Button>
          {category !== 'all' && (
            <Button appearance="secondary" onClick={() => setCategory('all')}>
              {t('launcher.allCategories')}
            </Button>
          )}
        </div>
      ) : (
        <div className="wt-tool-grid">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}

    </div>
  );
}
