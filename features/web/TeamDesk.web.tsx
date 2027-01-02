import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';

import { useAppLocale } from '@/hooks/useAppLocale';
import { CompassRings } from './CompassRings.web';
import {
  TEAM_MEMBERS,
  TEAM_PAGE_COPY,
  type TeamMemberRecord,
} from './teamMembers';

import './team.css';

function resolveWebImageUri(source: ImageSourcePropType): string {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object') {
    if ('uri' in source && typeof source.uri === 'string') return source.uri;
    if ('default' in source && typeof (source as { default?: unknown }).default === 'string') {
      return (source as { default: string }).default;
    }
  }
  const resolved = Image.resolveAssetSource?.(source);
  return resolved?.uri ?? '';
}

export function TeamDesk(): React.JSX.Element {
  const locale = useAppLocale();
  const ar = locale.isRTL;
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [spotlightIndex, setSpotlightIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  const allExpanded = TEAM_MEMBERS.every((m) => Boolean(openIds[m.id]));

  const toggleCard = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const m of TEAM_MEMBERS) next[m.id] = true;
      setOpenIds(next);
    }
  };

  const spotlightMember: TeamMemberRecord | null =
    spotlightIndex !== null ? (TEAM_MEMBERS[spotlightIndex] ?? null) : null;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (spotlightMember) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [spotlightMember]);

  return (
    <section
      className="team-desk"
      dir={locale.direction}
      lang={locale.language}
      aria-label={ar ? TEAM_PAGE_COPY.titleAr : TEAM_PAGE_COPY.titleEn}>
      {/* Lovable Design Studio — Executive UAE Heritage Hero */}
      <header className="team-hero">
        <CompassRings className="team-hero-rings" />
        <div className="team-hero-copy">
          <p className="team-kicker">
            <span className="team-kicker-bar" aria-hidden="true" />
            {ar ? 'من يقف خلف «توطين برو»' : 'The people behind TawteenPro'}
          </p>
          <h1>{ar ? TEAM_PAGE_COPY.titleAr : TEAM_PAGE_COPY.titleEn}</h1>
          <p className="team-hero-lead">
            {ar ? TEAM_PAGE_COPY.subtitleAr : TEAM_PAGE_COPY.subtitleEn}
          </p>
        </div>

        <ul className="team-pillars">
          {TEAM_PAGE_COPY.pillars.map((p) => (
            <li key={p.en} className="team-pillar-pill">
              <Ionicons name={p.icon} size={15} color="#EAD2A4" aria-hidden />
              <span>{ar ? p.ar : p.en}</span>
            </li>
          ))}
        </ul>
      </header>

      {/* Editorial Section Toolbar */}
      <div className="team-toolbar">
        <div>
          <h2 className="team-toolbar-title">
            {ar ? 'ستة أشخاص ومسؤولية واحدة' : 'Six people, one responsibility'}
          </h2>
          <p className="team-toolbar-sub">
            {ar
              ? 'افتح النبذة القصيرة، أو الصورة لعرض موسّع.'
              : 'Open a short bio, or a portrait for a closer look.'}
          </p>
        </div>
        <button
          type="button"
          className="team-toggle-all"
          aria-pressed={allExpanded}
          onClick={toggleAll}>
          <Ionicons
            name={allExpanded ? 'contract-outline' : 'expand-outline'}
            size={15}
            color="currentColor"
            aria-hidden
          />
          <span>
            {allExpanded
              ? ar
                ? TEAM_PAGE_COPY.collapseAllAr
                : TEAM_PAGE_COPY.collapseAllEn
              : ar
                ? TEAM_PAGE_COPY.expandAllAr
                : TEAM_PAGE_COPY.expandAllEn}
          </span>
        </button>
      </div>

      {/* 6 Square-Portrait Gallery Cards in Exact Document Order */}
      <div className="team-grid">
        {TEAM_MEMBERS.map((member, index) => {
          const name = ar ? member.nameAr : member.nameEn;
          const role = ar ? member.titleAr : member.titleEn;
          const pillar = ar ? member.pillarAr : member.pillarEn;
          const highlight = ar ? member.highlightAr : member.highlightEn;
          const cardText = ar ? member.cardTextAr : member.cardTextEn;
          const shortBio = ar ? member.shortBioAr : member.shortBioEn;
          const isOpen = Boolean(openIds[member.id]);
          const imgSrc = resolveWebImageUri(member.photo);
          const bioRegionId = `team-bio-${member.id}`;

          return (
            <article
              key={member.id}
              className="team-card"
              data-open={isOpen ? 'true' : 'false'}>
              {/* Square Portrait Stage */}
              <div className="team-portrait-wrap">
                <div
                  className="team-portrait-stage"
                  onClick={() => toggleCard(member.id)}
                  title={name}>
                  <div className="team-portrait-lattice" aria-hidden="true" />
                  <img
                    className="team-portrait-img"
                    src={imgSrc}
                    alt={name}
                    loading="eager"
                  />
                </div>

                <span className="team-index-pill">{member.indexLabel}</span>
                <span className="team-pillar-tag">{pillar}</span>

                <button
                  type="button"
                  className="team-expand-fab"
                  aria-label={
                    ar
                      ? `عرض موسّع: ${member.nameAr}`
                      : `Open spotlight for ${member.nameEn}`
                  }
                  onClick={() => setSpotlightIndex(index)}>
                  <Ionicons name="expand-outline" size={16} color="currentColor" aria-hidden />
                </button>
              </div>

              {/* Editorial Card Copy */}
              <div className="team-card-body">
                <h3 className="team-member-name">{name}</h3>
                <p className="team-member-role">{role}</p>
                <p className="team-card-summary">{cardText}</p>

                <div className="team-highlight-bar">
                  <Ionicons
                    name="sparkles-outline"
                    size={13}
                    color="#9E6E21"
                    aria-hidden
                  />
                  <span title={highlight}>{highlight}</span>
                </div>

                <div className="team-bio-footer">
                  <button
                    type="button"
                    className="team-bio-toggle"
                    aria-expanded={isOpen}
                    aria-controls={bioRegionId}
                    onClick={() => toggleCard(member.id)}>
                    <span>
                      {isOpen
                        ? ar
                          ? TEAM_PAGE_COPY.hideBioAr
                          : TEAM_PAGE_COPY.hideBioEn
                        : ar
                          ? TEAM_PAGE_COPY.readBioAr
                          : TEAM_PAGE_COPY.readBioEn}
                    </span>
                    <span className="team-chevron-circle" data-open={isOpen ? 'true' : 'false'}>
                      <Ionicons
                        name="chevron-down"
                        size={15}
                        color="currentColor"
                        aria-hidden
                      />
                    </span>
                  </button>

                  <div
                    id={bioRegionId}
                    role="region"
                    aria-hidden={!isOpen}
                    aria-label={`${name} — ${
                      ar ? TEAM_PAGE_COPY.readBioAr : TEAM_PAGE_COPY.readBioEn
                    }`}
                    className="team-bio-drawer"
                    data-open={isOpen ? 'true' : 'false'}>
                    <div className="team-bio-drawer-inner">
                      <div className="team-bio-panel">
                        <p className="team-bio-text">{shortBio}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Required Attribution Footer */}
      <p className="team-footer">
        <span className="team-footer-rule" aria-hidden="true" />
        <span>
          {ar
            ? TEAM_PAGE_COPY.portraitsNoteAr
            : TEAM_PAGE_COPY.portraitsNoteEn}
        </span>
        <span className="team-footer-rule" aria-hidden="true" />
      </p>

      {/* 2-Column Editorial Spotlight Dialog */}
      <dialog
        ref={dialogRef}
        className="team-dialog"
        dir={locale.direction}
        lang={locale.language}
        aria-labelledby={dialogTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setSpotlightIndex(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setSpotlightIndex(null);
        }}>
        {spotlightMember ? (
          <div className="team-dialog-grid">
            <div className="team-dialog-portrait">
              <div className="team-portrait-lattice" aria-hidden="true" />
              <img
                src={resolveWebImageUri(spotlightMember.photo)}
                alt={ar ? spotlightMember.nameAr : spotlightMember.nameEn}
              />
            </div>

            <div className="team-dialog-content">
              <div className="team-dialog-toprow">
                <p className="team-dialog-kicker">
                  <span className="team-dialog-idx">{spotlightMember.indexLabel}</span>
                  <span className="team-dialog-rule" aria-hidden="true" />
                  <span>
                    {ar ? spotlightMember.pillarAr : spotlightMember.pillarEn}
                  </span>
                </p>
                <button
                  type="button"
                  className="team-dialog-close"
                  aria-label={ar ? 'إغلاق' : 'Close'}
                  onClick={() => setSpotlightIndex(null)}>
                  ×
                </button>
              </div>

              <h2 id={dialogTitleId} className="team-dialog-name">
                {ar ? spotlightMember.nameAr : spotlightMember.nameEn}
              </h2>
              <p className="team-dialog-role">
                {ar ? spotlightMember.titleAr : spotlightMember.titleEn}
              </p>

              <p className="team-dialog-summary">
                {ar ? spotlightMember.cardTextAr : spotlightMember.cardTextEn}
              </p>

              <div className="team-dialog-bio">
                <p>
                  {ar ? spotlightMember.shortBioAr : spotlightMember.shortBioEn}
                </p>
              </div>

              <div className="team-dialog-nav">
                <button
                  type="button"
                  className="team-nav-pill"
                  disabled={spotlightIndex === 0}
                  onClick={() =>
                    setSpotlightIndex((i) => (i !== null && i > 0 ? i - 1 : i))
                  }>
                  <span>{ar ? '→ السابق' : '← Previous'}</span>
                </button>
                <button
                  type="button"
                  className="team-nav-pill team-nav-pill-primary"
                  onClick={() => setSpotlightIndex(null)}>
                  <span>{ar ? 'إغلاق' : 'Done'}</span>
                </button>
                <button
                  type="button"
                  className="team-nav-pill"
                  disabled={spotlightIndex === TEAM_MEMBERS.length - 1}
                  onClick={() =>
                    setSpotlightIndex((i) =>
                      i !== null && i < TEAM_MEMBERS.length - 1 ? i + 1 : i,
                    )
                  }>
                  <span>{ar ? 'التالي ←' : 'Next →'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
