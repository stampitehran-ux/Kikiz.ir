# Project Case Study Template

## Purpose
All KIKIZ project detail pages use one reusable, editorial case-study template. Each project has its own slug and content record; the layout is not duplicated per project.

## Current implementation
- The public archive links each of the 13 selected project names to a stable route under `/projects/{slug}`.
- All 13 routes resolve to the same responsive detail template.
- Project detail content is intentionally empty at this stage. Only the project name and slug are pre-seeded so the routes can be designed and reviewed.
- No sample metrics, invented project narrative, placeholder photographs, or assumed outcomes are published.
- The empty state explicitly indicates that the case file has not yet been populated.
- The project archive also avoids publishing project scope details before they are entered and approved through the future dashboard.

## Future dashboard content model
Each project record should support:
- Identity: internal ID, unique slug, project name, category, location, year/period, sort order.
- Publishing: draft, published, archived; publish/unpublish controls; optional scheduled publication.
- Intro: short summary and full overview.
- Story: business context, challenge, KIKIZ approach, scope of work, decisions, implementation, and outcomes.
- Services: many-to-many links to the KIKIZ service taxonomy, with optional project-specific labels.
- Media: hero image/video, ordered gallery, captions, alt text, focal point/crop, and optional video embed; multiple uploads with safe file validation.
- People/quotes: approved testimonial, attribution, role, and consent record.
- Related work: manually selected related projects.
- Localization: Persian, English, Arabic, and Chinese fields with per-locale publish readiness.
- SEO: per-locale title, description, canonical slug, social image, and index/noindex controls.

## Editorial and publishing rules
- Draft content must never appear on public routes.
- An empty or incomplete project record remains unpublished by default.
- Publish requires an explicit editor action and a content-readiness check.
- No metrics, client quotes, dates, locations, or project scope may be inferred or fabricated.
- Every uploaded asset must have alt text before publication; client images and testimonials require permission.
- Project ordering and archive visibility are dashboard-controlled.
- Deleting or changing a published slug should create a redirect to preserve SEO and inbound links.

## Boundary of this phase
This phase implements the public reusable page template and stable project routes only. It does **not** implement the admin dashboard, database, upload pipeline, authentication, permissions, or CRUD APIs. Those are a later backend/dashboard phase; the template must be wired to that CMS rather than populated with hard-coded case-study copy.
