import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Caption1,
  Input,
  Subtitle1,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Dismiss16Regular,
  Search20Regular,
  Star16Filled,
  Star16Regular,
  Wrench24Filled,
} from '@fluentui/react-icons';
import { useHref } from 'react-router-dom';
import { prefetchTool } from '../tools/registry';
import { useI18n } from '../i18n';
import { localiseManifest } from '../i18n/manifest';
import { tools } from '../tools/registry';
import { useUsage } from '../tools/usage';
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
    top: '8px',
    right: '8px',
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
    <div className="wt-tool-card">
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
        <span className="wt-tool-card__icon" aria-hidden>
          {Icon ? <Icon /> : <Wrench24Filled />}
        </span>
        <div className={styles.cardText}>
          <Subtitle1>{localised.name}</Subtitle1>
          <Text className="wt-tool-card__desc" size={200}>{localised.description}</Text>
        </div>
        {localised.tags.length > 0 && (
          <div className={`${styles.tags} wt-tool-card__tags`}>
            {localised.tags.map((tag) => (
              <Badge key={tag} appearance="tint" color="brand" size="small">
                {tag}
              </Badge>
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
    if (!needle) return tools;
    return tools.filter((tool) =>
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
  }, [query]);

  return (
    <div className="wt-page">
      <header className="wt-hero">
        <Title2 as="h1">{t('launcher.title')}</Title2>
        <Text>{t('launcher.subtitle', { count: tools.length })}</Text>
      </header>

      <div className={styles.searchRow}>
        <Input
          ref={searchRef}
          className={styles.search}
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
        <Caption1 aria-live="polite">
          {t('launcher.countOf', { shown: filtered.length, total: tools.length })}
        </Caption1>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <Wrench24Filled />
          <Subtitle1 as="h2">{t('launcher.noMatch')}</Subtitle1>
          <Text>{t('launcher.noMatchHint')}</Text>
          <Button appearance="secondary" onClick={() => setQuery('')}>
            {t('launcher.clearSearch')}
          </Button>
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
